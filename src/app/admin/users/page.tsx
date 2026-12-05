import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
import { StaffManager } from './staff-manager';

export default async function UsersPage() {
  await requireDashboardRole(dashboardSections.users);
  return <StaffManager />;
}
