import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Heart } from 'lucide-react';
import type { Product } from '@/lib/types';
import { egp } from '@/lib/utils';

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const gallery=Array.isArray(product.images)?product.images:[];
  const storedImage=gallery.find((item)=>item&&typeof item==='object'&&'url'in item&&typeof item.url==='string');
  const imageUrl=storedImage&&typeof storedImage==='object'&&'url'in storedImage&&typeof storedImage.url==='string'?storedImage.url:product.image_url;
  return <article className="group overflow-hidden rounded-2xl border border-black/[.06] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#173f34]/[.08]">
    <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-[#f0f1ed]">
      {imageUrl ? <Image fill priority={priority} quality={78} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.04]" src={imageUrl} alt={product.name_ar}/> : <div className="grid h-full place-items-center text-sm text-[#929b94]">صورة المنتج قريبًا</div>}
      {product.is_new && <span className="absolute right-3 top-3 rounded-full bg-[#174c3c] px-3 py-1 text-[11px] font-semibold text-white">جديد</span>}
      <button className="absolute left-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 text-[#5b665f]" aria-label="أضف إلى المفضلة"><Heart size={17}/></button>
    </Link>
    <div className="p-4"><div className="mb-2 flex items-center justify-between text-[11px] text-[#7c877f]"><span>{product.brand?.name ?? product.category?.name_ar ?? 'أدوات الحلاقة'}</span><span>متوفر: {product.stock}</span></div><Link href={`/products/${product.slug}`} className="line-clamp-2 min-h-12 font-semibold leading-6">{product.name_ar}</Link><div className="mt-4 flex items-center justify-between"><span className="font-bold text-[#174c3c]">{egp(product.price)}</span><Link aria-label="تفاصيل المنتج" className="grid size-9 place-items-center rounded-full bg-[#f2f4f0] text-[#174c3c] transition group-hover:bg-[#174c3c] group-hover:text-white" href={`/products/${product.slug}`}><ArrowLeft size={17}/></Link></div></div>
  </article>;
}
