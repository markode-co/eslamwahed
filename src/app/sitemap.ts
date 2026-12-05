import type { MetadataRoute } from 'next';
import { getProducts } from '@/lib/data';
export const dynamic='force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> { const base=process.env.NEXT_PUBLIC_EW_SITE_URL ?? 'http://localhost:3000'; const products=await getProducts({limit:1000}); return [{url:base,lastModified:new Date()}, {url:`${base}/products`,lastModified:new Date()}, ...products.map(p=>({url:`${base}/products/${p.slug}`,lastModified:new Date()}))]; }
