import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const roles = ['admin', 'manager', 'inventory', 'support', 'marketing', 'customer'] as const;
const createSchema = z.object({ fullName: z.string().trim().min(2).max(160), email: z.string().trim().email().max(254), phone: z.string().trim().max(30).optional().default(''), password: z.string().min(10).max(128), role: z.enum(roles) });

async function authorize() {
  const db = await createClient();
  if (!db) return { error: NextResponse.json({ error: 'إعداد Supabase غير مكتمل.' }, { status: 503 }) };
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: 'يلزم تسجيل الدخول.' }, { status: 401 }) };
  const { data } = await db.from('user_roles').select('role').eq('user_id', user.id).maybeSingle();
  if (data?.role !== 'owner') return { error: NextResponse.json({ error: 'إدارة المستخدمين متاحة لمالك المتجر فقط.' }, { status: 403 }) };
  const admin = createAdminClient();
  if (!admin) return { error: NextResponse.json({ error: 'إعداد مفتاح Supabase الخادمي غير مكتمل.' }, { status: 503 }) };
  return { db, user, admin };
}

export async function GET() {
  const auth = await authorize(); if ('error' in auth) return auth.error;
  const { data: roleRows, error: roleError } = await auth.admin.from('user_roles').select('user_id,role');
  if (roleError) return NextResponse.json({ error: 'تعذر قراءة الأدوار.' }, { status: 500 });
  const { data: profiles } = await auth.admin.from('profiles').select('id,full_name,phone,created_at');
  const users = new Map<string, { id: string; email: string; created_at: string; last_sign_in_at: string | null; banned_until: string | null; phone: string | null; role: string; full_name: string | null; profile_created_at: string | null }>();
  for (let page = 1; page < 100; page++) {
    const { data, error } = await auth.admin.auth.admin.listUsers({ page, perPage: 100 });
    if (error) return NextResponse.json({ error: 'تعذر قراءة حسابات المستخدمين.' }, { status: 500 });
    for (const user of data.users) {
      const profile = profiles?.find((item) => item.id === user.id);
      users.set(user.id, { id: user.id, email: user.email ?? '', created_at: user.created_at, last_sign_in_at: user.last_sign_in_at ?? null, banned_until: user.banned_until ?? null, phone: profile?.phone ?? user.phone ?? null, full_name: profile?.full_name ?? user.user_metadata?.full_name ?? null, profile_created_at: profile?.created_at ?? null, role: roleRows?.find((item) => item.user_id === user.id)?.role ?? 'customer' });
    }
    if (data.users.length < 100) break;
  }
  return NextResponse.json({ users: [...users.values()] });
}

export async function POST(request: Request) {
  const auth = await authorize(); if ('error' in auth) return auth.error;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'تحقق من الاسم والبريد وكلمة المرور والدور.' }, { status: 400 });
  const value = parsed.data;
  const { data, error } = await auth.admin.auth.admin.createUser({ email: value.email, password: value.password, email_confirm: true, phone: value.phone || undefined, user_metadata: { full_name: value.fullName } });
  if (error || !data.user) return NextResponse.json({ error: error?.message.includes('already') ? 'هذا البريد مسجل بالفعل.' : 'تعذر إنشاء الحساب. تحقق من إعداد البريد وسياسة كلمة المرور.' }, { status: 400 });
  const [{ error: profileError }, { error: roleError }] = await Promise.all([
    auth.admin.from('profiles').upsert({ id: data.user.id, full_name: value.fullName, phone: value.phone || null }),
    auth.admin.from('user_roles').upsert({ user_id: data.user.id, role: value.role }),
  ]);
  if (profileError || roleError) {
    await auth.admin.auth.admin.deleteUser(data.user.id);
    return NextResponse.json({ error: 'تعذر حفظ بيانات المستخدم ودوره.' }, { status: 500 });
  }
  await auth.admin.from('admin_activity_logs').insert({ user_id: auth.user.id, action: 'user.create', entity: 'auth.users', entity_id: data.user.id, details: { role: value.role, email: value.email } });
  return NextResponse.json({ id: data.user.id }, { status: 201 });
}
