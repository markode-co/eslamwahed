import { ResourceManager } from '@/components/admin/resource-manager';
import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
export default async function CategoriesPage(){const {db}=await requireDashboardRole(dashboardSections.categories);const {data}=await db.from('categories').select('*').order('position').limit(500);return <ResourceManager resource="categories" rows={(data??[]) as Record<string,unknown>[]}/>}
