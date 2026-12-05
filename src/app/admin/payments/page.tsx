import { ResourceManager } from '@/components/admin/resource-manager';
import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
export default async function PaymentsPage(){const {db}=await requireDashboardRole(dashboardSections.payments);const {data}=await db.from('payment_methods').select('*').order('position').limit(100);return <ResourceManager resource="payment_methods" rows={(data??[]) as Record<string,unknown>[]}/>}
