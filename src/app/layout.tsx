import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { CartHydrator } from '@/components/cart-hydrator';

export const metadata: Metadata = {
  title: { default: 'إسلام وحيد | أدوات الحلاقة الاحترافية', template: '%s | إسلام وحيد' },
  description: 'متجر متخصص لمعدات الحلاقة والعناية الشخصية وتجهيزات صالونات الحلاقة في مصر.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_EW_SITE_URL ?? 'http://localhost:3000'),
  openGraph: { locale: 'ar_EG', type: 'website', siteName: 'إسلام وحيد', title: 'إسلام وحيد | أدوات الحلاقة الاحترافية', description: 'معدات الحلاقة والعناية الشخصية وتجهيزات الصالونات في مصر.' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body><CartHydrator /><Header />{children}<Footer /></body></html>;
}
