export type Product = {
  id: string; name_ar: string; slug: string; short_description: string | null;
  price: number; compare_at_price: number | null; stock: number; image_url: string | null; images?: unknown;
  category: { name_ar: string; slug: string } | null; brand: { name: string; slug: string } | null;
  is_featured: boolean; is_new: boolean;
};
