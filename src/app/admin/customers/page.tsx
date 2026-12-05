import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
import { CustomersTable } from './table';
export default async function CustomersPage(){await requireDashboardRole(dashboardSections.customers);return <CustomersTable/>}
