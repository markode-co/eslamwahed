import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const roles = ['admin', 'manager', 'inventory', 'support', 'marketing', 'customer'] as const;
const schema = z.object({ fullName: z.string().trim().min(2).max(160), email: z.string().trim().email().max(254), phone: z.string().trim().max(30).nullable(), role: z.enum(roles), active: z.boolean() });

async function authorize() {
  const db = await createClient(); if (!db) return { error: NextResponse.json({ error: 'إعداد Supabase غير مكتمل.' }, { status: 503 }) };
  const { data: { user } } = await db.auth.getUser(); if (!user) return { error: NextResponse.json({ error: 'يلزم تسجيل الدخول.' }, { status: 401 }) };
  const { data } = await db.from('user_roles').select('role').eq('user_id', user.id).maybeSingle(); if (data?.role !== 'owner') return { error: NextResponse.json({ error: 'غير مصرح.' }, { status: 403 }) };
  const admin = createAdminClient(); if (!admin) return { error: NextResponse.json({ error: 'إعداد مفتاح Supabase الخادمي غير مكتمل.' }, { status: 503 }) };
  return { db, admin, user };
}
async function targetFor(admin: NonNullable<ReturnType<typeof createAdminClient>>, id: string) {
  const [{ data: authData }, { data: role }] = await Promise.all([admin.auth.admin.getUserById(id), admin.from('user_roles').select('role').eq('user_id', id).maybeSingle()]);
  return { target: authData.user, role: role?.role };
}
function protectedOwner(email: string | undefined, role: string | undefined) { return role === 'owner' || email?.toLowerCase() === 'ca.markode@gmail.com'; }

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(); if ('error' in auth) return auth.error;
  const { id } = await params; const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'بيانات المستخدم غير صالحة.' }, { status: 400 });
  const { target, role } = await targetFor(auth.admin, id);
  if (!target) return NextResponse.json({ error: 'المستخدم غير موجود.' }, { status: 404 });
  if (protectedOwner(target.email, role)) return NextResponse.json({ error: 'لا يمكن تعديل حساب المالك الأساسي.' }, { status: 403 });
  const value = parsed.data;
  const { error: authError } = await auth.admin.auth.admin.updateUserById(id, { email: value.email, phone: value.phone || undefined, user_metadata: { ...target.user_metadata, full_name: value.fullName }, ban_duration: value.active ? 'none' : '876000h' });
  if (authError) return NextResponse.json({ error: 'تعذر تحديث البريد أو حالة الحساب.' }, { status: 400 });
  const [{ error: profileError }, { error: roleError }] = await Promise.all([
    auth.admin.from('profiles').upsert({ id, full_name: value.fullName, phone: value.phone }),
    auth.admin.from('user_roles').upsert({ user_id: id, role: value.role }),
  ]);
  if (profileError || roleError) return NextResponse.json({ error: 'تغير الحساب لكن تعذر حفظ الملف أو الدور؛ أعد تحميل الصفحة للتحقق.' }, { status: 500 });
  await auth.admin.from('admin_activity_logs').insert({ user_id: auth.user.id, action: 'user.update', entity: 'auth.users', entity_id: id, details: { role: value.role, active: value.active, email: value.email } });
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(); if ('error' in auth) return auth.error;
  const { id } = await params; const { target, role } = await targetFor(auth.admin, id);
  if (!target) return NextResponse.json({ error: 'المستخدم غير موجود.' }, { status: 404 });
  if (protectedOwner(target.email, role)) return NextResponse.json({ error: 'لا يمكن تغيير كلمة مرور المالك من هذه الصفحة.' }, { status: 403 });
  const { error } = await auth.db.auth.resetPasswordForEmail(target.email ?? '', { redirectTo: `${new URL(request.url).origin}/auth/reset-password` });
  if (error) return NextResponse.json({ error: 'تعذر إرسال رسالة إعادة تعيين كلمة المرور.' }, { status: 400 });
  await auth.admin.from('admin_activity_logs').insert({ user_id: auth.user.id, action: 'user.password.reset_requested', entity: 'auth.users', entity_id: id });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(); if ('error' in auth) return auth.error;
  const { id } = await params; const { target, role } = await targetFor(auth.admin, id);
  if (!target) return NextResponse.json({ error: 'المستخدم غير موجود.' }, { status: 404 });
  if (protectedOwner(target.email, role)) return NextResponse.json({ error: 'لا يمكن حذف حساب المالك الأساسي.' }, { status: 403 });
  if (id === auth.user.id) return NextResponse.json({ error: 'لا يمكنك حذف حسابك الحالي.' }, { status: 403 });
  const checks = await Promise.all([
    auth.admin.from('orders').select('id', { count: 'exact', head: true }).eq('user_id', id),
    auth.admin.from('product_reviews').select('id', { count: 'exact', head: true }).eq('user_id', id),
    auth.admin.from('coupon_usages').select('id', { count: 'exact', head: true }).eq('user_id', id),
    auth.admin.from('inventory_movements').select('id', { count: 'exact', head: true }).eq('created_by', id),
  ]);
  if (checks.some((result) => result.error)) return NextResponse.json({ error: 'تعذر التحقق من السجلات المرتبطة؛ لم يُحذف الحساب.' }, { status: 500 });
  if (checks.some((result) => (result.count ?? 0) > 0)) return NextResponse.json({ error: 'للحساب سجلات تاريخية مرتبطة. عطّله بدلًا من حذفه للحفاظ على البيانات.' }, { status: 409 });
  await auth.admin.from('admin_activity_logs').insert({ user_id: auth.user.id, action: 'user.delete', entity: 'auth.users', entity_id: id, details: { email: target.email } });
  const { error } = await auth.admin.auth.admin.deleteUser(id);
  if (error) return NextResponse.json({ error: 'تعذر حذف الحساب.' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
