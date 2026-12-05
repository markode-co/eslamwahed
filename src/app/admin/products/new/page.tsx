import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
import { ProductCreateForm } from './product-form';

export default async function NewProduct() {
  const { db } = await requireDashboardRole(dashboardSections.products);
  const { data: categories } = db ? await db.from('categories').select('id,name_ar').eq('active', true).order('position') : { data: [] };
  return <main className="mx-auto max-w-3xl px-5 py-10"><h1 className="text-3xl font-bold">إضافة منتج</h1><ProductCreateForm categories={categories ?? []}/></main>;
}
