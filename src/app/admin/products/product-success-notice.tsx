'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

export function ProductSuccessNotice() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    const flash = sessionStorage.getItem('admin-product-success');
    if (flash) { sessionStorage.removeItem('admin-product-success'); setMessage(flash); }
  }, []);
  if (!message) return null;
  return <div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-900"><CheckCircle2 size={19} className="mt-0.5 shrink-0"/><p className="flex-1 font-medium">{message}</p><button onClick={()=>setMessage('')} aria-label="إغلاق الرسالة"><X size={17}/></button></div>;
}
