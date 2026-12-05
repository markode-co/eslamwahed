'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/store/cart';

type PaymentMethod='cod'|'instapay'|'vodafone_cash';

export function CheckoutForm(){
  const items=useCart(s=>s.items);
  const clear=useCart(s=>s.clear);
  const router=useRouter();
  const key=useRef<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [paymentMethod,setPaymentMethod]=useState<PaymentMethod>('cod');

  async function submit(form:FormData){
    setBusy(true);setError('');
    try{
      key.current??=crypto.randomUUID();
      const proof=form.get('proof');
      if(paymentMethod!=='cod'&&(!(proof instanceof File)||proof.size===0)) throw new Error('يرجى رفع صورة إيصال الدفع.');
      const body=new FormData();
      body.set('name',String(form.get('name')??''));
      body.set('phone',String(form.get('phone')??''));
      body.set('governorate',String(form.get('governorate')??''));
      body.set('address',String(form.get('address')??''));
      body.set('notes',String(form.get('notes')??''));
      body.set('paymentMethod',paymentMethod);
      body.set('items',JSON.stringify(items.map(i=>({productId:i.id,quantity:i.quantity}))));
      body.set('idempotencyKey',key.current);
      if(proof instanceof File&&proof.size>0) body.set('proof',proof);
      const response=await fetch('/api/orders',{method:'POST',body});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??'تعذر إنشاء الطلب.');
      clear();
      router.push(`/checkout/success?order=${encodeURIComponent(data.orderReference)}`);
    }catch(e){setError(e instanceof Error?e.message:'حدث خطأ.');setBusy(false);}
  }

  return <form action={submit} className="mt-8 grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:p-7">
    <label className="grid gap-2 text-sm">الاسم بالكامل<input name="name" required minLength={2} maxLength={120} className="rounded-lg border border-black/10 px-3 py-3"/></label>
    <label className="grid gap-2 text-sm">رقم الهاتف<input name="phone" required inputMode="tel" minLength={10} maxLength={18} className="rounded-lg border border-black/10 px-3 py-3"/></label>
    <label className="grid gap-2 text-sm">المحافظة<select name="governorate" required className="rounded-lg border border-black/10 px-3 py-3"><option value="">اختر المحافظة</option>{['القاهرة','الجيزة','الإسكندرية','القليوبية','الشرقية','الدقهلية','الغربية','المنوفية','البحيرة','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء','الفيوم','بني سويف','المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان','مطروح','الوادي الجديد','البحر الأحمر'].map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="grid gap-2 text-sm">العنوان بالتفصيل<textarea name="address" required minLength={5} maxLength={500} rows={3} className="rounded-lg border border-black/10 px-3 py-3"/></label>
    <label className="grid gap-2 text-sm">ملاحظات (اختياري)<textarea name="notes" maxLength={500} rows={2} className="rounded-lg border border-black/10 px-3 py-3"/></label>
    <fieldset className="grid gap-2 text-sm">
      <legend className="mb-2 font-semibold">طريقة الدفع</legend>
      <label className="flex gap-2"><input type="radio" name="paymentMethod" value="cod" checked={paymentMethod==='cod'} onChange={()=>setPaymentMethod('cod')}/> الدفع عند الاستلام</label>
      <label className="flex gap-2"><input type="radio" name="paymentMethod" value="instapay" checked={paymentMethod==='instapay'} onChange={()=>setPaymentMethod('instapay')}/> إنستا باي</label>
      <label className="flex gap-2"><input type="radio" name="paymentMethod" value="vodafone_cash" checked={paymentMethod==='vodafone_cash'} onChange={()=>setPaymentMethod('vodafone_cash')}/> فودافون كاش</label>
    </fieldset>
    {paymentMethod==='instapay'&&<div className="rounded-xl border border-[#dfe7e1] bg-[#f7faf8] p-4 text-sm"><b>الدفع عبر إنستا باي</b><p className="mt-1 text-[#68746d]">نفذ التحويل، ثم ارفع صورة إيصال التحويل بوضوح من هاتفك.</p></div>}
    {paymentMethod==='vodafone_cash'&&<div className="rounded-xl border border-[#dfe7e1] bg-[#f7faf8] p-4 text-sm"><b>الدفع عبر فودافون كاش</b><p className="mt-1 text-[#68746d]">نفذ التحويل، ثم ارفع صورة إيصال التحويل بوضوح من هاتفك.</p></div>}
    {paymentMethod!=='cod'&&<label className="grid gap-2 text-sm font-medium">صورة إيصال الدفع *<input name="proof" type="file" required accept="image/jpeg,image/png,image/webp" className="rounded-lg border border-black/10 bg-white px-3 py-3"/></label>}
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
    <button disabled={busy||items.length===0} className="mt-2 rounded-xl bg-[#174c3c] px-5 py-4 font-bold text-white disabled:opacity-50">{busy?'جارٍ إرسال الطلب…':'تأكيد الطلب'}</button>
    {items.length===0&&<p className="text-sm text-red-700">أضف منتجات إلى السلة أولًا.</p>}
  </form>
}
