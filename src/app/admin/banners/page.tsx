import { ResourceManager } from '@/components/admin/resource-manager';
import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
export default async function BannersPage(){const {db}=await requireDashboardRole(dashboardSections.banners);const {data}=await db.from('banners').select('*').order('position').limit(200);return <ResourceManager resource="banners" rows={(data??[]) as Record<string,unknown>[]}/>}
