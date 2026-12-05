'use client';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/lib/store/cart';
export function CartLink(){const count=useCart(s=>s.items.reduce((n,i)=>n+i.quantity,0));return <Link className="relative grid size-10 place-items-center rounded-full hover:bg-black/5" href="/cart" aria-label={`سلة التسوق، ${count} منتجات`}><ShoppingBag size={20}/>{count>0&&<span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-[#c69a52] px-1 text-[10px] font-bold text-white">{count}</span>}</Link>}
