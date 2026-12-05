'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageUploader, type UploadedImage } from '@/components/admin/image-uploader';

export function ProductCreateForm({ categories }: { categories: { id: string; name_ar: string }[] }) {
  const router = useRouter(); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const [images, setImages] = useState<UploadedImage[]>([]);
  async function submit(form: FormData) {
    setBusy(true); setMessage('');
    const body = { name_ar: String(form.get('name_ar') ?? ''), sku: String(form.get('sku') ?? ''), category_id: String(form.get('category_id') ?? ''), price: Number(form.get('price')), stock: Number(form.get('stock')), short_description: String(form.get('short_description') ?? ''), status: form.get('status') === 'on' ? 'active' : 'draft', images: images.map((item) => ({ url: item.url, path: item.path, bucket: item.bucket })) };
    try {
      const response = await fetch('/api/admin/products', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setMessage(result.error ?? 'تعذر حفظ المنتج. راجع البيانات وحاول مرة أخرى.'); return; }
      sessionStorage.setItem('admin-product-success', 'تمت إضافة المنتج بنجاح، وستجده الآن في قائمة المنتجات.');
      router.push('/admin/products'); router.refresh();
    } catch {
      setMessage('تعذر الاتصال بالخادم. لم يتم تأكيد حفظ المنتج؛ حاول مرة أخرى.');
    } finally { setBusy(false); }
  }
  return <form id="product-form" action={submit} className="mt-8 grid gap-5 rounded-2xl border border-[#e8ece8] bg-white p-6 sm:grid-cols-2">
    <Field name="name_ar" label="اسم المنتج بالعربية" required/><Field name="sku" label="رمز المنتج (SKU)"/>
    <label className="grid gap-2 text-sm">القسم<select name="category_id" className="rounded-xl border border-[#dce2dc] bg-[#fcfdfb] p-3"><option value="">اختر القسم</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name_ar}</option>)}</select></label>
    <Field name="price" label="السعر بالجنيه" required type="number"/><Field name="stock" label="الكمية بالمخزون" required type="number"/>
    <div className="sm:col-span-2"><span className="mb-2 block text-sm font-semibold">صور المنتج</span><ImageUploader bucket="products" multiple onChange={setImages}/></div>
    <label className="grid gap-2 text-sm sm:col-span-2">وصف مختصر<textarea name="short_description" rows={3} className="rounded-xl border border-[#dce2dc] p-3"/></label>
    <label className="flex items-center gap-2 text-sm"><input name="status" type="checkbox" className="accent-[#174c3c]"/>نشر المنتج مباشرة</label>
    {message&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{message}</p>}
    <button disabled={busy} className="rounded-xl bg-[#174c3c] p-3 font-bold text-white disabled:opacity-60 sm:col-span-2">{busy?'جارٍ حفظ المنتج…':'حفظ المنتج'}</button>
  </form>;
}

function Field({ name, label, required, type = 'text' }: { name: string; label: string; required?: boolean; type?: string }) {
  return <label className="grid gap-2 text-sm">{label}<input name={name} required={required} type={type} min={type==='number'?0:undefined} step={type==='number'?'0.01':undefined} className="rounded-xl border border-[#dce2dc] bg-[#fcfdfb] p-3"/></label>;
}
