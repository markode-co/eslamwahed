import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const imageSchema = z.object({ url: z.string().url(), path: z.string().max(500).optional(), bucket: z.enum(['products', 'categories', 'banners']).optional() });
const schema = z.object({
  name_ar: z.string().trim().min(2, 'اسم المنتج مطلوب (حرفان على الأقل).').max(200),
  sku: z.string().trim().max(80).optional().default(''),
  category_id: z.union([z.string().uuid(), z.literal('')]).optional().default(''),
  price: z.coerce.number().finite().nonnegative('السعر لا يمكن أن يكون سالبًا.'),
  stock: z.coerce.number().int().nonnegative('الكمية يجب أن تكون عددًا صحيحًا غير سالب.'),
  images: z.array(imageSchema).max(10).optional().default([]),
  short_description: z.string().max(500).optional().default(''),
  status: z.enum(['active', 'draft']).optional().default('draft'),
});

export async function POST(request: Request) {
  const db = await createClient();
  if (!db) return NextResponse.json({ error: 'إعداد Supabase غير مكتمل.' }, { status: 503 });
  const { data: { user } } = await db.auth.getUser();
  if (!user) return NextResponse.json({ error: 'يجب تسجيل الدخول.' }, { status: 401 });
  const { data: allowed } = await db.rpc('has_role', { allowed: ['owner', 'admin', 'manager', 'inventory'] });
  if (!allowed) return NextResponse.json({ error: 'ليس لديك صلاحية إضافة المنتجات.' }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const fields: Record<string, string> = { name_ar: 'اسم المنتج', sku: 'رمز المنتج', category_id: 'التصنيف', price: 'السعر', stock: 'الكمية', images: 'الصور', short_description: 'الوصف المختصر' };
    const details = parsed.error.issues.map((issue) => `${fields[String(issue.path[0])] ?? 'البيانات'}: ${issue.message}`);
    return NextResponse.json({ error: details.join(' '), details }, { status: 400 });
  }

  const value = parsed.data;
  const slug = `product-${randomUUID()}`;
  const primaryImage = value.images[0]?.url ?? null;
  const { data: product, error } = await db.from('products').insert({
    name_ar: value.name_ar, slug, sku: value.sku || null, category_id: value.category_id || null,
    brand_id: null, price: value.price, stock: 0, image_url: primaryImage, images: value.images,
    short_description: value.short_description || null, status: value.status,
  }).select('id').single();
  if (error) return NextResponse.json({ error: error.code === '23505' ? 'رمز المنتج مستخدم بالفعل، اختر رمزًا آخر.' : 'تعذر حفظ المنتج في قاعدة البيانات.' }, { status: 400 });

  if (value.stock > 0) {
    const { error: stockError } = await db.rpc('admin_adjust_inventory', { p_product: product.id, p_delta: value.stock, p_reason: 'initial_stock' });
    if (stockError) {
      await db.from('products').delete().eq('id', product.id);
      return NextResponse.json({ error: 'تم إنشاء المنتج لكن تعذر تسجيل كمية المخزون؛ لم يتم اعتماد الإضافة.' }, { status: 400 });
    }
  }
  await db.from('admin_activity_logs').insert({ user_id: user.id, action: 'product.create', entity: 'products', entity_id: product.id, details: { image_count: value.images.length } });
  return NextResponse.json({ id: product.id }, { status: 201 });
}
