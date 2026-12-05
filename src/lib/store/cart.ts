'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CartLine = { id: string; name: string; slug: string; price: number; image: string | null; quantity: number };
type Cart = { items: CartLine[]; add: (product: Omit<CartLine,'quantity'>) => void; remove: (id:string)=>void; setQuantity:(id:string,quantity:number)=>void; clear:()=>void };
export const useCart = create<Cart>()(persist((set)=>({
  items:[],
  add:(p)=>set((s)=>({items:s.items.some(i=>i.id===p.id)?s.items.map(i=>i.id===p.id?{...i,quantity:i.quantity+1}:i):[...s.items,{...p,quantity:1}]})),
  remove:(id)=>set((s)=>({items:s.items.filter(i=>i.id!==id)})),
  setQuantity:(id,quantity)=>set((s)=>({items:quantity<1?s.items.filter(i=>i.id!==id):s.items.map(i=>i.id===id?{...i,quantity:Math.min(quantity,20)}:i)})), clear:()=>set({items:[]}),
}),{name:'eslam-wahed-cart',skipHydration:true}));
