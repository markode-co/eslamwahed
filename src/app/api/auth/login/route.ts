import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const schema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128) });

export async function POST(request: Request) {
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: 'أدخل بريدًا إلكترونيًا صالحًا وكلمة المرور.' }, { status: 400 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'إعداد تسجيل الدخول غير مكتمل على الخادم.' }, { status: 503 });

  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) {
    const message = error.message.toLowerCase();
    const friendly = message.includes('not confirmed')
      ? 'يجب تأكيد البريد الإلكتروني من رسالة التفعيل قبل تسجيل الدخول.'
      : message.includes('too many')
        ? 'محاولات كثيرة خلال وقت قصير. انتظر قليلًا ثم حاول مجددًا.'
        : 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    return NextResponse.json({ error: friendly }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
