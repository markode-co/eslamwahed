import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const schema=z.object({
  name:z.string().trim().min(2).max(120),
  phone:z.string().trim().min(10).max(18),
  governorate:z.string().trim().min(2).max(100),
  address:z.string().trim().min(5).max(500),
  notes:z.string().max(500).optional(),
  paymentMethod:z.enum(['cod','bank_transfer','instapay','vodafone_cash']),
  items:z.array(z.object({productId:z.string().uuid(),quantity:z.number().int().min(1).max(20)})).min(1).max(30),
  idempotencyKey:z.string().uuid()
});

export async function POST(request:Request){
  const contentType=request.headers.get('content-type')??'';
  let raw:Record<string,unknown>;
  let proof:File|null=null;
  if(contentType.includes('multipart/form-data')){
    const form=await request.formData().catch(()=>null);
    if(!form)return NextResponse.json({error:'بيانات الطلب غير صالحة.'},{status:400});
    let items:unknown;
    try{items=JSON.parse(String(form.get('items')??'[]'));}catch{items=[];}
    raw={
      name:form.get('name'),phone:form.get('phone'),governorate:form.get('governorate'),
      address:form.get('address'),notes:String(form.get('notes')??''),
      paymentMethod:form.get('paymentMethod'),items,idempotencyKey:form.get('idempotencyKey')
    };
    const uploaded=form.get('proof');
    if(uploaded instanceof File)proof=uploaded;
  }else{
    raw=await request.json().catch(()=>({}));
  }

  const parsed=schema.safeParse(raw);
  if(!parsed.success)return NextResponse.json({error:'راجع بيانات الطلب وأعد المحاولة.'},{status:400});

  if(parsed.data.paymentMethod==='instapay'||parsed.data.paymentMethod==='vodafone_cash'){
    if(!proof||proof.size===0)return NextResponse.json({error:'يرجى رفع صورة إيصال الدفع.'},{status:400});
    if(proof.size>5*1024*1024)return NextResponse.json({error:'حجم صورة الإيصال يجب ألا يتجاوز 5 ميجابايت.'},{status:413});
    if(!['image/jpeg','image/png','image/webp'].includes(proof.type))return NextResponse.json({error:'صيغة الإيصال المدعومة: JPG أو PNG أو WebP.'},{status:415});
  }

  const supabase=await createClient();
  if(!supabase)return NextResponse.json({error:'إعداد قاعدة البيانات غير مكتمل.'},{status:503});
  const {data,error}=await supabase.rpc('place_order',{
    p_name:parsed.data.name,p_phone:parsed.data.phone,p_address:parsed.data.address,
    p_governorate:parsed.data.governorate,p_notes:parsed.data.notes??null,
    p_method:parsed.data.paymentMethod,
    p_items:parsed.data.items.map(i=>({product_id:i.productId,quantity:i.quantity})),
    p_key:parsed.data.idempotencyKey
  });
  if(error){
    console.error('Order creation failed',error.message);
    return NextResponse.json({error:error.message.includes('منتج')?'أحد المنتجات غير متوفر بالكمية المطلوبة.':error.message.includes('عميل')?'بيانات العميل غير مكتملة.':error.message.includes('دفع')?'طريقة الدفع غير متاحة حاليًا.':'تعذر إنشاء الطلب.'},{status:409});
  }
  const orderId=String(data);

  if(proof&&(parsed.data.paymentMethod==='instapay'||parsed.data.paymentMethod==='vodafone_cash')){
    const bytes=Buffer.from(await proof.arrayBuffer());
    const valid=proof.type==='image/jpeg'
      ?bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff
      :proof.type==='image/png'
        ?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
        :bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
    if(!valid)return NextResponse.json({error:'محتوى الملف لا يطابق نوع صورة الإيصال.'},{status:415});

    const admin=createAdminClient();
    if(!admin)return NextResponse.json({error:'خدمة رفع الإيصالات غير مضبوطة.'},{status:503});
    const extension=proof.type==='image/jpeg'?'jpg':proof.type==='image/png'?'png':'webp';
    const path=`${orderId}/${randomUUID()}.${extension}`;
    const {error:uploadError}=await admin.storage.from('payment-proofs').upload(path,bytes,{
      contentType:proof.type,upsert:false,cacheControl:'3600'
    });
    if(uploadError){
      console.error('Payment proof upload failed',uploadError.message);
      return NextResponse.json({error:'تم إنشاء الطلب لكن تعذر رفع الإيصال. حاول مجددًا برقم الطلب المحفوظ.'},{status:500});
    }
    const {data:existing}=await admin.from('payment_proofs').select('id').eq('order_id',orderId).maybeSingle();
    if(!existing){
      const {error:proofError}=await admin.from('payment_proofs').insert({order_id:orderId,storage_path:path,status:'pending'});
      if(proofError){
        console.error('Payment proof record failed',proofError.message);
        return NextResponse.json({error:'تم رفع الإيصال لكن تعذر ربطه بالطلب.'},{status:500});
      }
    }
    const {error:updateError}=await admin.from('orders').update({payment_status:'proof_submitted',updated_at:new Date().toISOString()}).eq('id',orderId);
    if(updateError){
      console.error('Payment status update failed',updateError.message);
      return NextResponse.json({error:'تم رفع الإيصال لكن تعذر تحديث حالة الدفع.'},{status:500});
    }
  }

  return NextResponse.json({orderReference:orderId},{status:201});
}
