import Link from 'next/link';
import { ArrowLeft, BadgeCheck, PackageCheck, ShieldCheck, Sparkles } from 'lucide-react';
import { LoginForm } from './login-form';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <main className="mx-auto grid min-h-[calc(100svh-76px)] max-w-7xl items-center gap-10 px-4 py-10 sm:px-8 lg:grid-cols-[1fr_.9fr] lg:gap-16 lg:py-16">
    <section className="relative hidden min-h-[610px] overflow-hidden rounded-[2rem] bg-[#123c30] p-10 text-white shadow-2xl shadow-[#123c30]/10 lg:flex lg:flex-col lg:justify-between">
      <div className="absolute -left-28 -top-28 size-96 rounded-full border border-white/10"/><div className="absolute -left-12 -top-12 size-64 rounded-full border border-white/10"/><div className="absolute -bottom-40 -right-24 size-[28rem] rounded-full bg-[#d0ad68]/10 blur-3xl"/>
      <div className="relative flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[#d2b16f] text-xl font-black text-[#15382e]">إ</span><div><b className="block text-lg">إسلام وحيد</b><span className="text-xs tracking-[.2em] text-white/60">ESLAM WAHED</span></div></div>
      <div className="relative max-w-lg"><span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-[#e5d2a8]"><Sparkles size={14}/> تجربة تسوق مصممة للمحترفين</span><h1 className="text-5xl font-bold leading-[1.35]">أدواتك المفضلة،<br/><span className="text-[#d6b875]">في مكان واحد.</span></h1><p className="mt-5 max-w-md text-base leading-8 text-white/70">سجّل دخولك لمتابعة طلباتك، حفظ منتجاتك المفضلة، والاستمتاع بتجربة أسهل في كل زيارة.</p>
        <div className="mt-9 grid gap-4 text-sm text-white/85"><div className="flex items-center gap-3"><PackageCheck className="text-[#d6b875]" size={19}/> متابعة سهلة لكل طلباتك</div><div className="flex items-center gap-3"><ShieldCheck className="text-[#d6b875]" size={19}/> حسابك وبياناتك في أمان</div><div className="flex items-center gap-3"><BadgeCheck className="text-[#d6b875]" size={19}/> منتجات مختارة بعناية</div></div>
      </div><div className="relative flex items-center justify-between text-xs text-white/45"><span>عناية بالتفاصيل. ثقة في كل اختيار.</span><span dir="ltr">EST. 2024</span></div>
    </section>
    <section className="mx-auto w-full max-w-md">
      <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-[#68746d] transition hover:text-[#174c3c] lg:hidden"><ArrowLeft size={16}/> العودة للمتجر</Link>
      <div className="mb-8"><span className="text-sm font-semibold text-[#a47c36]">مرحبًا بعودتك</span><h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">تسجيل الدخول</h2><p className="mt-3 text-sm leading-6 text-[#68746d]">أدخل بياناتك للوصول إلى حسابك ومتابعة طلباتك.</p></div>
      <LoginForm next={next ?? '/account'}/>
      <p className="mt-7 text-center text-sm text-[#68746d]">ليس لديك حساب؟ <Link className="font-bold text-[#174c3c] hover:underline" href="/auth/signup">أنشئ حسابًا جديدًا</Link></p>
      <p className="mt-10 text-center text-xs text-[#89938d]">بمتابعتك، أنت توافق على شروط الاستخدام وسياسة الخصوصية.</p>
    </section>
  </main>;
}
