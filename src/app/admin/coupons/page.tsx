import { ResourceManager } from '@/components/admin/resource-manager';
import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
export default async function CouponsPage(){const {db}=await requireDashboardRole(dashboardSections.coupons);const {data}=await db.from('coupons').select('*').order('code').limit(300);return <ResourceManager resource="coupons" rows={(data??[]) as Record<string,unknown>[]}/>}
