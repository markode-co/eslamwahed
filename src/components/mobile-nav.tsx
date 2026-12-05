'use client';
import Link from 'next/link';
import { Home, LayoutGrid, Search, ShoppingBag, UserRound } from 'lucide-react';
import { useCart } from '@/lib/store/cart';
const entries=[{href:'/',label:'الرئيسية',icon:Home},{href:'/products',label:'الأقسام',icon:LayoutGrid},{href:'/products',label:'بحث',icon:Search},{href:'/cart',label:'السلة',icon:ShoppingBag},{href:'/account',label:'حسابي',icon:UserRound}];
export function MobileNav(){const count=useCart(s=>s.items.reduce((sum,i)=>sum+i.quantity,0));return <nav aria-label="التنقل السريع" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-black/10 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_20px_rgba(0,0,0,.06)] backdrop-blur md:hidden">{entries.map(({href,label,icon:Icon})=><Link key={label} href={href} className="relative flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] text-[#59665e]"><Icon size={19}/>{label}{label==='السلة'&&count>0&&<span className="absolute right-[calc(50%-18px)] top-1 grid size-4 place-items-center rounded-full bg-[#174c3c] text-[9px] text-white">{count}</span>}</Link>)}</nav>}
