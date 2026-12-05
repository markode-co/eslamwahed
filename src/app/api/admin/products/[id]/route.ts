import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const imageSchema = z.object({ url: z.string().url(), path: z.string().max(500).optional(), bucket: z.enum(['products', 'categories', 'banners']).optional() });
const patchSchema = z.object({ name_ar:z.string().trim().min(2).max(200).optional(), slug:z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(220).optional(), sku:z.string().trim().max(80).nullable().optional(), category_id:z.string().uuid().nullable().optional(), brand_id:z.string().uuid().nullable().optional(), price:z.coerce.number().nonnegative().optional(), image_url:z.string().url().nullable().optional(), images:z.array(imageSchema).max(10).optional(), short_description:z.string().max(500).nullable().optional(), description_ar:z.string().max(10000).nullable().optional(), status:z.enum(['draft','active','archived']).optional(), is_new:z.boolean().optional(), is_featured:z.boolean().optional() });

async function authorized() {
  const db = await createClient(); if (!db) return { db: null, status: 503 as const };
  const { data: { user } } = await db.auth.getUser(); if (!user) return { db, status: 401 as const };
  const { data: allowed } = await db.rpc('has_role', { allowed: ['owner', 'admin', 'manager', 'inventory'] });
  return { db, status: allowed ? 200 as const : 403 as const, user };
}

async function imageStillReferenced(db: NonNullable<Awaited<ReturnType<typeof createClient>>>, image: z.infer<typeof imageSchema>) {
  const [productUrl, productPath, category, bannerDesktop, bannerMobile] = await Promise.all([
    db.from('products').select('id', { count: 'exact', head: true }).eq('image_url', image.url),
    image.path ? db.from('products').select('id', { count: 'exact', head: true }).contains('images', [{ path: image.path, bucket: image.bucket ?? 'products' }]) : Promise.resolve({ count: 0, error: null }),
    db.from('categories').select('id', { count: 'exact', head: true }).eq('image_url', image.url),
    db.from('banners').select('id', { count: 'exact', head: true }).eq('image_desktop', image.url),
    db.from('banners').select('id', { count: 'exact', head: true }).eq('image_mobile', image.url),
  ]);
  const results = [productUrl, productPath, category, bannerDesktop, bannerMobile];
  return results.some((result) => result.error || (result.count ?? 0) > 0);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const auth = await authorized();
  if (!auth.db || auth.status !== 200) return NextResponse.json({ error: auth.status === 503 ? 'Supabase غير مضبوط.' : 'غير مصرح.' }, { status: auth.status });
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return NextResponse.json({ error: 'بيانات التعديل غير صالحة.' }, { status: 400 });
  const { data: oldProduct } = await auth.db.from('products').select('image_url,images').eq('id', id).maybeSingle();
  if (!oldProduct) return NextResponse.json({ error: 'المنتج غير موجود.' }, { status: 404 });
  const values = { ...parsed.data, ...(parsed.data.images ? { image_url: parsed.data.images[0]?.url ?? null } : {}), updated_at: new Date().toISOString() };
  const { error } = await auth.db.from('products').update(values).eq('id', id);
  if (error) return NextResponse.json({ error: error.code === '23505' ? 'الرابط أو SKU مستخدم بالفعل.' : 'تعذر تحديث المنتج.' }, { status: 400 });
  await auth.db.from('admin_activity_logs').insert({ user_id: auth.user!.id, action: 'product.update', entity: 'products', entity_id: id, details: { ...parsed.data, images: undefined, image_count: parsed.data.images?.length } });
  if (parsed.data.images) {
    const nextKeys = new Set(parsed.data.images.map((image) => `${image.bucket ?? ''}:${image.path ?? image.url}`));
    const previous = Array.isArray(oldProduct.images) ? oldProduct.images as z.infer<typeof imageSchema>[] : [];
    const removed = previous.filter((image) => image && typeof image.url === 'string' && image.path && image.bucket && !nextKeys.has(`${image.bucket}:${image.path}`));
    for (const image of removed) {
      if (!(await imageStillReferenced(auth.db, image))) await auth.db.storage.from(image.bucket!).remove([image.path!]);
    }
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const auth = await authorized();
  if (!auth.db || auth.status !== 200) return NextResponse.json({ error: auth.status === 503 ? 'Supabase غير مضبوط.' : 'غير مصرح.' }, { status: auth.status });
  const { error } = await auth.db.from('products').update({ status: 'archived', updated_at: new Date().toISOString() }).eq('id', id);
  if (error) return NextResponse.json({ error: 'تعذر أرشفة المنتج.' }, { status: 400 });
  await auth.db.from('admin_activity_logs').insert({ user_id: auth.user!.id, action: 'product.archive', entity: 'products', entity_id: id });
  return NextResponse.json({ ok: true });
}
