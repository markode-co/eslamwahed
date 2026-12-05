import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/', disallow: ['/admin/', '/account/', '/orders/', '/api/'] }, sitemap: `${process.env.NEXT_PUBLIC_EW_SITE_URL ?? 'http://localhost:3000'}/sitemap.xml` }; }
