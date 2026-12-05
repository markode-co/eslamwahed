import { ResourceManager } from '@/components/admin/resource-manager';
import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
export default async function ShippingPage(){const {db}=await requireDashboardRole(dashboardSections.shipping);const {data}=await db.from('shipping_zones').select('*').order('name').limit(200);return <ResourceManager resource="shipping_zones" rows={(data??[]) as Record<string,unknown>[]}/>}
