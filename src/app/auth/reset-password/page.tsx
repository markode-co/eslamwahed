'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/browser';
import { LoaderCircle, LockKeyhole } from 'lucide-react';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(''); setMessage('');
    if (password.length < 10) { setError('استخدم كلمة مرور من 10 أحرف على الأقل.'); return; }
    if (password !== confirm) { setError('كلمتا المرور غير متطابقتين.'); return; }
    setBusy(true);
    try { const { error: updateError } = await createClient().auth.updateUser({ password }); if (updateError) throw updateError; setMessage('تم تحديث كلمة المرور. يمكنك تسجيل الدخول الآن.'); }
    catch { setError('تعذر تحديث كلمة المرور. افتح رابطًا صالحًا من رسالة الاستعادة.'); }
    finally { setBusy(false); }
  }
  return <main dir="rtl" className="grid min-h-[70vh] place-items-center bg-[#f7f8f5] px-4"><form onSubmit={submit} className="w-full max-w-md space-y-5 rounded-3xl bg-white p-8 shadow-sm"><div><LockKeyhole className="mb-4 text-[#174c3c]"/><h1 className="text-2xl font-bold">تعيين كلمة مرور جديدة</h1><p className="mt-2 text-sm text-[#748078]">أدخل كلمة مرور جديدة لحسابك.</p></div><label className="grid gap-2 text-sm">كلمة المرور الجديدة<input required minLength={10} autoComplete="new-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} className="rounded-xl border p-3"/></label><label className="grid gap-2 text-sm">تأكيد كلمة المرور<input required minLength={10} autoComplete="new-password" type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="rounded-xl border p-3"/></label>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{message&&<p role="status" className="text-sm text-green-800">{message} <a href="/auth/login" className="underline">تسجيل الدخول</a></p>}<button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#174c3c] p-3 font-semibold text-white disabled:opacity-50">{busy&&<LoaderCircle className="animate-spin" size={18}/>}حفظ كلمة المرور</button></form></main>;
}
