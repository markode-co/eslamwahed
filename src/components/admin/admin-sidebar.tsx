'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { BarChart3, Boxes, ChevronRight, CreditCard, FileText, FolderTree, Gauge, LayoutDashboard, LogOut, Megaphone, Menu, Package, PanelRightClose, PanelRightOpen, Settings2, ShoppingBag, Store, Truck, Users, X, Scissors } from 'lucide-react';
import type { StaffRole } from '@/lib/auth/roles';

const nav = [
  { title: 'الرئيسية', links: [{ href: '/admin', label: 'نظرة عامة', icon: Gauge, roles: ['owner','admin','manager'] }] },
  { title: 'إدارة المتجر', links: [
    { href: '/admin/products', label: 'المنتجات', icon: Package, roles: ['owner','admin','manager','inventory'] },
    { href: '/admin/categories', label: 'التصنيفات', icon: FolderTree, roles: ['owner','admin','manager'] },
    { href: '/admin/orders', label: 'الطلبات', icon: ShoppingBag, roles: ['owner','admin','manager','support'] },
    { href: '/admin/banners', label: 'البنرات والإعلانات', icon: Megaphone, roles: ['owner','admin','manager','marketing'] },
    { href: '/admin/coupons', label: 'الكوبونات', icon: CreditCard, roles: ['owner','admin','manager','marketing'] },
    { href: '/admin/customers', label: 'العملاء', icon: Users, roles: ['owner','admin','manager','support'] },
    { href: '/admin/inventory', label: 'المخزون', icon: Boxes, roles: ['owner','admin','manager','inventory'] },
  ] },
  { title: 'إعدادات وتقارير', links: [
    { href: '/admin/payments', label: 'طرق الدفع', icon: CreditCard, roles: ['owner','admin'] },
    { href: '/admin/shipping', label: 'الشحن والتوصيل', icon: Truck, roles: ['owner','admin','manager'] },
    { href: '/admin/settings', label: 'إعدادات المتجر', icon: Settings2, roles: ['owner','admin'] },
    { href: '/admin/homepage', label: 'أقسام الصفحة الرئيسية', icon: FileText, roles: ['owner','admin','manager','marketing'] },
    { href: '/admin/users', label: 'المستخدمون والصلاحيات', icon: Users, roles: ['owner'] },
    { href: '/admin/reports', label: 'التقارير والإحصائيات', icon: BarChart3, roles: ['owner','admin','manager'] },
  ] },
];

export function AdminSidebar({ role, email }: { role: StaffRole; email: string }) {
  const pathname = usePathname(); const router = useRouter();
  const [collapsed, setCollapsed] = useState(false); const [mobileOpen, setMobileOpen] = useState(false);
  const roleNames: Record<StaffRole,string> = { owner:'مالك المتجر', admin:'مدير', manager:'مشرف', inventory:'مسؤول المخزون', support:'خدمة العملاء', marketing:'التسويق', customer:'عميل' };
  const activeLabel = nav.flatMap(section=>section.links).find(link=>pathname===link.href||link.href!='/admin'&&pathname.startsWith(`${link.href}/`))?.label ?? 'لوحة التحكم';
  async function logout(){await fetch('/auth/logout',{method:'POST'});router.replace('/auth/login');router.refresh()}
  const sidebar = <aside className={`flex h-full w-full flex-col bg-[#102d24] text-white transition-[width] duration-200 ${collapsed?'lg:w-[88px]':'lg:w-[276px]'}`}>
    <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5"><Link href="/admin" className="flex items-center gap-3 overflow-hidden"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#d6b875] text-[#173b30]"><Scissors size={21}/></span>{!collapsed&&<span className="min-w-0"><b className="block whitespace-nowrap">إسلام وحيد</b><small className="text-[10px] tracking-[.18em] text-white/50">لوحة الإدارة</small></span>}</Link><button onClick={()=>setMobileOpen(false)} className="rounded-lg p-2 text-white/70 hover:bg-white/10 lg:hidden" aria-label="إغلاق القائمة"><X size={19}/></button></div>
    <div className="flex-1 overflow-y-auto px-3 py-5">{nav.map(section=><div key={section.title} className="mb-6"><p className={`mb-2 px-3 text-[10px] font-bold tracking-wider text-white/40 ${collapsed?'lg:hidden':''}`}>{section.title}</p><div className="grid gap-1">{section.links.filter(link=>link.roles.includes(role)).map(({href,label,icon:Icon})=>{const active=href==='/admin'?pathname==='/admin':pathname===href||pathname.startsWith(`${href}/`);return <Link key={href} href={href} onClick={()=>setMobileOpen(false)} title={collapsed?label:undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition ${active?'bg-[#d6b875] font-bold text-[#173b30] shadow-sm':'text-white/75 hover:bg-white/[.07] hover:text-white'} ${collapsed?'lg:justify-center':''}`}><Icon size={18} className="shrink-0"/><span className={collapsed?'lg:hidden':''}>{label}</span>{active&&<ChevronRight size={15} className={`mr-auto rotate-180 ${collapsed?'lg:hidden':''}`}/>}</Link>})}</div></div>)}</div>
    <div className="border-t border-white/10 p-3"><Link href="/" onClick={()=>setMobileOpen(false)} title={collapsed?'العودة إلى المتجر':undefined} className={`mb-2 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#e7d39d] transition hover:bg-white/[.08] hover:text-white ${collapsed?'lg:justify-center':''}`}><Store size={17} className="shrink-0"/><span className={collapsed?'lg:hidden':''}>العودة إلى المتجر</span></Link><div className={`mb-2 flex items-center gap-3 rounded-xl bg-white/[.06] p-3 ${collapsed?'lg:justify-center':''}`}><span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold">{email.slice(0,1).toUpperCase()}</span>{!collapsed&&<span className="min-w-0 flex-1"><b className="block truncate text-xs" dir="ltr">{email}</b><small className="text-[10px] text-[#d6b875]">{roleNames[role]}</small></span>}</div><button onClick={logout} className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-white/70 hover:bg-red-400/10 hover:text-red-200 ${collapsed?'lg:justify-center':''}`}><LogOut size={17}/><span className={collapsed?'lg:hidden':''}>تسجيل الخروج</span></button><button onClick={()=>setCollapsed(!collapsed)} className="mt-1 hidden min-h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-white/55 hover:bg-white/[.06] hover:text-white lg:flex"><span className="grid size-[17px] place-items-center">{collapsed?<PanelRightOpen size={17}/>:<PanelRightClose size={17}/>}</span>{!collapsed&&<span>تصغير القائمة</span>}</button></div>
  </aside>;
  return <><div className="fixed inset-y-0 right-0 z-50 hidden lg:block">{sidebar}</div><div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-white/10 bg-[#102d24] px-4 text-white lg:hidden"><button onClick={()=>setMobileOpen(true)} className="rounded-lg p-2 hover:bg-white/10" aria-label="فتح القائمة"><Menu size={21}/></button><div className="text-sm font-bold">{activeLabel}</div><Link href="/" aria-label="المتجر" className="rounded-lg p-2 hover:bg-white/10"><LayoutDashboard size={18}/></Link></div>{mobileOpen&&<div className="fixed inset-0 z-[60] lg:hidden"><button className="absolute inset-0 bg-black/50" onClick={()=>setMobileOpen(false)} aria-label="إغلاق القائمة"/><div className="absolute inset-y-0 right-0 w-[min(86vw,310px)] shadow-2xl">{sidebar}</div></div>}</>;
}
