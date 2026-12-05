'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, LoaderCircle, Mail } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/auth/password-reset', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error ?? 'تعذر إرسال الطلب.');
      setMessage('إذا كان البريد مسجلًا، ستصلك رسالة تحتوي على رابط آمن لتعيين كلمة مرور جديدة.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'تعذر إرسال الطلب. حاول مرة أخرى.'); }
    finally { setBusy(false); }
  }
  return <main dir="rtl" className="grid min-h-[65vh] place-items-center bg-[#f7f8f5] px-4 py-10"><form onSubmit={submit} className="w-full max-w-md space-y-5 rounded-3xl bg-white p-8 shadow-sm"><Link href="/auth/login" className="inline-flex items-center gap-2 text-sm text-[#68746d]"><ArrowRight size={17}/>العودة لتسجيل الدخول</Link><div><Mail className="mb-4 text-[#174c3c]"/><h1 className="text-2xl font-bold">استعادة كلمة المرور</h1><p className="mt-2 text-sm text-[#748078]">أدخل بريدك وسنرسل رابطًا آمنًا لإعادة تعيينها.</p></div><label className="grid gap-2 text-sm">البريد الإلكتروني<input required type="email" autoComplete="email" dir="ltr" value={email} onChange={event=>setEmail(event.target.value)} className="rounded-xl border p-3 text-left"/></label>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}{message&&<p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}<button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#174c3c] p-3 font-semibold text-white disabled:opacity-50">{busy&&<LoaderCircle className="animate-spin" size={18}/>}إرسال رابط الاستعادة</button></form></main>;
}
