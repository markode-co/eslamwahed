'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.64 5.93c4.46-4.13 7.13-10.2 7.13-17.58z"/><path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.2a23.9 23.9 0 0 0 0 21.58l7.98-6.2z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.87l-7.65-5.93c-2.13 1.43-4.86 2.27-8.25 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.2C6.51 42.62 14.62 48 24 48z"/></svg>;
}

export function LoginForm({ next }: { next: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const searchParams = useSearchParams();
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/account';
  const oauthError = searchParams.get('error');
  const oauthMessage = oauthError === 'oauth_config'
    ? 'إعدادات Supabase العامة غير مكتملة على الخادم.'
    : oauthError === 'oauth_provider'
      ? 'تسجيل Google غير مفعّل في Supabase. فعّل Google وأضف بيانات OAuth الخاصة به.'
      : oauthError === 'oauth_redirect'
        ? 'عنوان العودة غير مسموح. أضف عنوان /auth/callback إلى قائمة Redirect URLs في Supabase.'
        : oauthError === 'oauth_exchange'
          ? 'عاد Google لكن تعذر تثبيت الجلسة. تحقق من عنوان الموقع المسموح ثم أعد المحاولة.'
          : oauthError
            ? 'تعذر إكمال تسجيل الدخول عبر Google. يمكنك المحاولة مرة أخرى.'
            : '';

  async function submit(data: FormData) {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: String(data.get('email')).trim(), password: String(data.get('password')) }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? 'تعذر تسجيل الدخول. تحقق من بياناتك وحاول مرة أخرى.');
      window.location.replace(safeNext);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر تسجيل الدخول. تحقق من بياناتك وحاول مرة أخرى.');
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setGoogleBusy(true); setError('');
    window.location.assign(`/auth/google?next=${encodeURIComponent(safeNext)}`);
  }

  return <div className="rounded-[1.6rem] border border-black/[.06] bg-white p-5 shadow-[0_18px_60px_rgba(24,53,41,.08)] sm:p-7">
    <button type="button" onClick={signInWithGoogle} disabled={googleBusy || busy} className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#dfe4df] bg-white px-4 py-3.5 text-sm font-semibold text-[#28332d] transition hover:border-[#aebbb2] hover:bg-[#fafbf9] disabled:cursor-wait disabled:opacity-60">{googleBusy?<LoaderCircle size={19} className="animate-spin"/>:<GoogleMark/>}{googleBusy?'جارٍ التحويل إلى Google…':'المتابعة باستخدام Google'}</button>
    <div className="my-6 flex items-center gap-4"><span className="h-px flex-1 bg-[#edf0ed]"/><span className="text-xs text-[#98a19b]">أو بالبريد الإلكتروني</span><span className="h-px flex-1 bg-[#edf0ed]"/></div>
    <form action={submit} className="grid gap-5">
      <label className="grid gap-2 text-sm font-semibold text-[#303b35]">البريد الإلكتروني<span className="relative"><Mail size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#99a39c]"/><input name="email" type="email" required autoComplete="email" placeholder="name@example.com" dir="ltr" className="w-full rounded-xl border border-[#dfe4df] bg-[#fcfdfb] py-3.5 pl-4 pr-11 text-left text-sm font-normal outline-none transition placeholder:text-[#aab2ac] focus:border-[#477963] focus:ring-4 focus:ring-[#174c3c]/[.08]"/></span></label>
      <label className="grid gap-2 text-sm font-semibold text-[#303b35]">كلمة المرور<span className="relative"><LockKeyhole size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#99a39c]"/><input name="password" type={showPassword?'text':'password'} required autoComplete="current-password" placeholder="أدخل كلمة المرور" className="w-full rounded-xl border border-[#dfe4df] bg-[#fcfdfb] py-3.5 pl-12 pr-11 text-sm font-normal outline-none transition placeholder:text-[#aab2ac] focus:border-[#477963] focus:ring-4 focus:ring-[#174c3c]/[.08]"/><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?'إخفاء كلمة المرور':'إظهار كلمة المرور'} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#89958d] hover:bg-[#f1f4f1]">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
      <div className="-mt-2 flex justify-start"><a href="/auth/forgot-password" className="text-xs font-medium text-[#527563] hover:underline">هل نسيت كلمة المرور؟</a></div>
      {oauthError&&<p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{oauthMessage}</p>}
      {error&&<p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy||googleBusy} className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174c3c] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#174c3c]/15 transition hover:bg-[#10382b] focus:outline-none focus:ring-4 focus:ring-[#174c3c]/20 disabled:cursor-wait disabled:opacity-60">{busy&&<LoaderCircle size={18} className="animate-spin"/>}{busy?'جارٍ تسجيل الدخول…':'تسجيل الدخول'}</button>
    </form>
  </div>;
}
