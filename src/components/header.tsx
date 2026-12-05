import Link from 'next/link';
import { Search, UserRound, Scissors } from 'lucide-react';
import { CartLink } from '@/components/cart-link';
import { createClient } from '@/lib/supabase/server';
import { canAccessDashboard } from '@/lib/auth/roles';

export async function Header() {
  const db = await createClient();
  // The header only needs account state for navigation; getSession reads the
  // signed cookie without an extra auth network round trip. Protected pages
  // still verify the user on the server with getUser().
  const { data: { session } } = db ? await db.auth.getSession() : { data: { session: null } };
  const user = session?.user ?? null;
  let showDashboard = false;
  if (db && user) {
    const { data } = await db.from('user_roles').select('role').eq('user_id', user.id).maybeSingle();
    showDashboard = canAccessDashboard(data?.role);
  }
  return <>
    <div className="bg-[#173f34] px-4 py-2 text-center text-xs text-white sm:text-sm">أناقة الحلاقة تبدأ من أدواتها — توصيل لجميع محافظات مصر</div>
    <header className="sticky top-0 z-40 border-b border-black/5 bg-[#fbfbf8]/95 backdrop-blur">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-3 px-4 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="إسلام وحيد، الصفحة الرئيسية">
          <span className="grid size-10 place-items-center rounded-xl bg-[#174c3c] text-[#e2c27e]"><Scissors size={22}/></span>
          <span className="leading-tight"><b className="block text-base">إسلام وحيد</b><small className="text-[10px] tracking-[.15em] text-[#68746d]">ESLAM WAHED</small></span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#46554d] md:flex"><Link href="/products">كل المنتجات</Link><Link href="/products?category=machines">ماكينات الحلاقة</Link><Link href="/products?category=care">العناية الشخصية</Link><Link href="/products?category=salon">تجهيزات الصالونات</Link></nav>
        <div className="flex items-center gap-1 sm:gap-2"><Link className="grid size-10 place-items-center rounded-full hover:bg-black/5" href="/products" aria-label="البحث"><Search size={19}/></Link><Link className="hidden size-10 place-items-center rounded-full hover:bg-black/5 sm:grid" href="/account" aria-label="حسابي"><UserRound size={19}/></Link>{showDashboard&&<Link href="/admin" className="hidden rounded-lg border border-[#174c3c] px-3 py-2 text-sm font-semibold text-[#174c3c] sm:block">لوحة التحكم</Link>}<CartLink/><Link href="/products" className="hidden rounded-lg bg-[#174c3c] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#10382b] sm:block">تسوق الآن</Link><details className="relative md:hidden"><summary className="grid size-10 cursor-pointer list-none place-items-center rounded-lg text-xl">☰</summary><nav className="absolute left-0 top-12 grid min-w-52 gap-4 rounded-xl border bg-white p-4 text-sm shadow-xl"><Link href="/products">كل المنتجات</Link><Link href="/products?category=machines">ماكينات الحلاقة</Link><Link href="/products?category=care">العناية الشخصية</Link><Link href="/products?category=salon">تجهيزات الصالونات</Link><Link href="/account">حسابي</Link>{showDashboard&&<Link href="/admin">لوحة التحكم</Link>}</nav></details></div>
      </div>
    </header>
  </>;
}
