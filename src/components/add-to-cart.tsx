'use client';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/lib/store/cart';
export function AddToCart({product}:{product:{id:string;name:string;slug:string;price:number;image:string|null;disabled?:boolean}}){const add=useCart(s=>s.add);return <button disabled={product.disabled} onClick={()=>add(product)} className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174c3c] px-6 py-4 font-bold text-white transition hover:bg-[#10382b] disabled:opacity-50"><ShoppingBag size={18}/> أضف إلى السلة</button>}
