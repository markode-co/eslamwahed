'use client';

import { useState } from 'react';
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser';

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.64 5.93c4.46-4.13 7.13-10.2 7.13-17.58z"/><path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.2a23.9 23.9 0 0 0 0 21.58l7.98-6.2z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.87l-7.65-5.93c-2.13 1.43-4.86 2.27-8.25 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.2C6.51 42.62 14.62 48 24 48z"/></svg>;
}

export function SignupForm() {
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(form: FormData) {
    setBusy(true); setMessage(''); setSuccess(false);
    try {
      const db = createClient();
      const { error } = await db.auth.signUp({ email: String(form.get('email')).trim(), password: String(form.get('password')), options: { data: { full_name: String(form.get('name')).trim() }, emailRedirectTo: `${window.location.origin}/auth/callback?next=/account` } });
      if (error) throw error;
      setSuccess(true); setMessage('تم إنشاء طلب الحساب. إذا كان تأكيد البريد مفعّلًا، افتح رسالة التأكيد لإكمال التسجيل.');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'تعذر إنشاء الحساب. تحقق من البيانات وحاول مجددًا.');
    } finally { setBusy(false); }
  }

  async function signInWithGoogle() {
    setGoogleBusy(true); setMessage('');
    try {
      const db = createClient();
      const callback = new URL('/auth/callback', window.location.origin);
      callback.searchParams.set('next', '/account');
      const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback.toString(), queryParams: { prompt: 'select_account' } } });
      if (error) throw error;
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'تعذر بدء التسجيل عبر Google. حاول مرة أخرى.');
      setGoogleBusy(false);
    }
  }

  return <div className="rounded-[1.6rem] border border-black/[.06] bg-white p-5 shadow-[0_18px_60px_rgba(24,53,41,.08)] sm:p-7">
    <button type="button" onClick={signInWithGoogle} disabled={googleBusy||busy} className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#dfe4df] bg-white px-4 py-3.5 text-sm font-semibold text-[#28332d] transition hover:border-[#aebbb2] hover:bg-[#fafbf9] disabled:cursor-wait disabled:opacity-60">{googleBusy?<LoaderCircle size={19} className="animate-spin"/>:<GoogleMark/>}{googleBusy?'جارٍ التحويل إلى Google…':'المتابعة باستخدام Google'}</button>
    <div className="my-6 flex items-center gap-4"><span className="h-px flex-1 bg-[#edf0ed]"/><span className="text-xs text-[#98a19b]">أو بالبريد الإلكتروني</span><span className="h-px flex-1 bg-[#edf0ed]"/></div>
    <form action={submit} className="grid gap-4">
      <label className="grid gap-2 text-sm font-semibold text-[#303b35]">الاسم بالكامل<span className="relative"><UserRound size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#99a39c]"/><input name="name" required minLength={2} maxLength={120} autoComplete="name" placeholder="اكتب اسمك" className="w-full rounded-xl border border-[#dfe4df] bg-[#fcfdfb] px-11 py-3.5 text-sm font-normal outline-none transition placeholder:text-[#aab2ac] focus:border-[#477963] focus:ring-4 focus:ring-[#174c3c]/[.08]"/></span></label>
      <label className="grid gap-2 text-sm font-semibold text-[#303b35]">البريد الإلكتروني<span className="relative"><Mail size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#99a39c]"/><input name="email" type="email" required autoComplete="email" placeholder="name@example.com" dir="ltr" className="w-full rounded-xl border border-[#dfe4df] bg-[#fcfdfb] py-3.5 pl-4 pr-11 text-left text-sm font-normal outline-none transition placeholder:text-[#aab2ac] focus:border-[#477963] focus:ring-4 focus:ring-[#174c3c]/[.08]"/></span></label>
      <label className="grid gap-2 text-sm font-semibold text-[#303b35]">كلمة المرور<span className="relative"><LockKeyhole size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#99a39c]"/><input name="password" type={showPassword?'text':'password'} required minLength={8} autoComplete="new-password" placeholder="8 أحرف على الأقل" className="w-full rounded-xl border border-[#dfe4df] bg-[#fcfdfb] py-3.5 pl-11 pr-11 text-sm font-normal outline-none transition placeholder:text-[#aab2ac] focus:border-[#477963] focus:ring-4 focus:ring-[#174c3c]/[.08]"/><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?'إخفاء كلمة المرور':'إظهار كلمة المرور'} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#89958d] hover:bg-[#f1f4f1]">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
      <p className="-mt-1 text-xs leading-5 text-[#89938d]">استخدم 8 أحرف على الأقل، ويفضل الجمع بين الحروف والأرقام.</p>
      {message&&<p role={success?'status':'alert'} className={`rounded-xl border px-4 py-3 text-sm ${success?'border-emerald-100 bg-emerald-50 text-emerald-800':'border-red-100 bg-red-50 text-red-700'}`}>{message}</p>}
      <button disabled={busy||googleBusy} className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174c3c] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#174c3c]/15 transition hover:bg-[#10382b] focus:outline-none focus:ring-4 focus:ring-[#174c3c]/20 disabled:cursor-wait disabled:opacity-60">{busy&&<LoaderCircle size={18} className="animate-spin"/>}{busy?'جارٍ إنشاء الحساب…':'إنشاء حساب'}</button>
    </form>
  </div>;
}
