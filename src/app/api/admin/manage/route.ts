import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { StaffRole } from '@/lib/auth/roles';

type ManagedBucket = 'products' | 'categories' | 'banners';
function storageObject(url: unknown) {
  if (typeof url !== 'string') return null;
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\/storage\/v1\/object\/public\/(products|categories|banners)\/(.+)$/);
    return match ? { bucket: match[1] as ManagedBucket, path: decodeURIComponent(match[2]), url } : null;
  } catch { return null; }
}
async function cleanupIfUnused(db: Awaited<ReturnType<typeof createClient>>, url: string) {
  if (!db) return;
  const object = storageObject(url); if (!object) return;
  const checks = await Promise.all([
    db.from('products').select('id', { count: 'exact', head: true }).eq('image_url', url),
    db.from('products').select('id', { count: 'exact', head: true }).contains('images', [{ url }]),
    db.from('categories').select('id', { count: 'exact', head: true }).eq('image_url', url),
    db.from('banners').select('id', { count: 'exact', head: true }).eq('image_desktop', url),
    db.from('banners').select('id', { count: 'exact', head: true }).eq('image_mobile', url),
  ]);
  if (checks.some((check) => check.error || (check.count ?? 0) > 0)) return;
  await db.storage.from(object.bucket).remove([object.path]);
}

const payloadSchema=z.object({resource:z.enum(['categories','banners','coupons','payment_methods','shipping_zones','store_settings']),action:z.enum(['create','update','delete']),id:z.string().uuid().optional(),data:z.record(z.string(),z.unknown())});
const fields:Record<string,Record<string,z.ZodTypeAny>>={
  categories:{name_ar:z.string().trim().min(2).max(180),name_en:z.string().max(180).nullable().optional(),slug:z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(200),description:z.string().max(2000).nullable().optional(),image_url:z.string().url().nullable().optional(),position:z.coerce.number().int().min(0).max(10000).optional(),active:z.boolean().optional(),parent_id:z.string().uuid().nullable().optional()},
  banners:{title:z.string().trim().min(2).max(160),subtitle:z.string().max(300).nullable().optional(),image_desktop:z.string().url().nullable().optional(),image_mobile:z.string().url().nullable().optional(),href:z.string().max(500).nullable().optional(),position:z.coerce.number().int().min(0).max(10000).optional(),starts_at:z.string().datetime().nullable().optional(),ends_at:z.string().datetime().nullable().optional(),active:z.boolean().optional()},
  coupons:{code:z.string().trim().min(3).max(50).transform(v=>v.toUpperCase()),discount_type:z.enum(['percent','fixed']),discount_value:z.coerce.number().positive().max(1000000),min_order:z.coerce.number().nonnegative().max(10000000).optional(),max_discount:z.coerce.number().positive().nullable().optional(),usage_limit:z.coerce.number().int().positive().nullable().optional(),starts_at:z.string().datetime().nullable().optional(),ends_at:z.string().datetime().nullable().optional(),active:z.boolean().optional()},
  payment_methods:{code:z.string().trim().min(2).max(40),name_ar:z.string().trim().min(2).max(100),instructions:z.string().max(2000).nullable().optional(),active:z.boolean().optional(),position:z.coerce.number().int().min(0).max(10000).optional()},
  shipping_zones:{name:z.string().trim().min(2).max(120),governorates:z.array(z.string().trim().min(2).max(100)).max(40),fee:z.coerce.number().nonnegative().max(100000),active:z.boolean().optional()},
  store_settings:{key:z.string().trim().min(2).max(100),value:z.unknown()},
};
const roleMap:Record<string,readonly StaffRole[]>={categories:['owner','admin','manager'],banners:['owner','admin','manager','marketing'],coupons:['owner','admin','manager','marketing'],payment_methods:['owner','admin'],shipping_zones:['owner','admin','manager'],store_settings:['owner','admin']};

export async function POST(request:Request){
  const parsed=payloadSchema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'البيانات المدخلة غير صالحة.'},{status:400});
  const db=await createClient();if(!db)return NextResponse.json({error:'إعداد المتجر غير مكتمل.'},{status:503});
  const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:'يلزم تسجيل الدخول.'},{status:401});
  const {data:roleData}=await db.from('user_roles').select('role').eq('user_id',user.id).maybeSingle();const role=roleData?.role as StaffRole|undefined;if(!role||!roleMap[parsed.data.resource].includes(role))return NextResponse.json({error:'ليس لديك صلاحية لتنفيذ هذا الإجراء.'},{status:403});
  const {resource,action,id,data}=parsed.data;
  let oldImageUrls: string[] = [];
  if ((resource==='categories'||resource==='banners') && id && action!=='create') {
    if(resource==='categories') { const {data:previous}=await db.from('categories').select('image_url').eq('id',id).maybeSingle(); if(previous) oldImageUrls=[String(previous.image_url??'')]; }
    else { const {data:previous}=await db.from('banners').select('image_desktop,image_mobile').eq('id',id).maybeSingle(); if(previous) oldImageUrls=[String(previous.image_desktop??''),String(previous.image_mobile??'')]; }
  }
  if(resource==='store_settings'){
    if(action==='delete')return NextResponse.json({error:'لا يمكن حذف إعدادات المتجر من هذه الشاشة.'},{status:400});
    const validated=fields[resource].value.safeParse(data.value);if(!validated.success)return NextResponse.json({error:'قيمة الإعداد غير صالحة.'},{status:400});
    const {error}=await db.from(resource).upsert({key:data.key,value:validated.data,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)return NextResponse.json({error:'تعذر حفظ الإعداد.'},{status:400});
  }else if(action==='delete'){
    if(!id)return NextResponse.json({error:'معرّف السجل مطلوب.'},{status:400});const {error}=await db.from(resource).delete().eq('id',id);if(error)return NextResponse.json({error:'تعذر حذف السجل، تحقق من ارتباطاته.'},{status:400});
  }else{
    const validated=z.object(fields[resource]).safeParse(data);if(!validated.success)return NextResponse.json({error:'راجع الحقول المطلوبة والقيم المدخلة.'},{status:400});
    const result=action==='create'?await db.from(resource).insert(validated.data).select('id').single():id?await db.from(resource).update(validated.data).eq('id',id).select('id').single():{data:null,error:{message:'missing id'}};
    if(result.error)return NextResponse.json({error:result.error.message.includes('23505')?'هذه القيمة مستخدمة بالفعل.':'تعذر حفظ التغييرات.'},{status:400});
  }
  if(oldImageUrls.length){const retained=new Set(resource==='categories'?[String(data.image_url??'')]:[String(data.image_desktop??data.image_mobile??''),String(data.image_mobile??data.image_desktop??'')]);for(const oldUrl of oldImageUrls){if(oldUrl&& !retained.has(oldUrl))await cleanupIfUnused(db,oldUrl)}}
  await db.from('admin_activity_logs').insert({user_id:user.id,action:`${resource}.${action}`,entity:resource,entity_id:id??null,details:resource==='store_settings'?{key:data.key}:{keys:Object.keys(data)}});
  return NextResponse.json({ok:true});
}
