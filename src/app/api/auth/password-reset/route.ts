import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const schema = z.object({ email: z.string().trim().email().max(254) });
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'أدخل بريدًا إلكترونيًا صالحًا.' }, { status: 400 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'إعداد تسجيل الدخول غير مكتمل.' }, { status: 503 });
  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${new URL(request.url).origin}/auth/reset-password` });
  // Keep the response generic so the form does not reveal whether an account exists.
  return NextResponse.json({ ok: true });
}
