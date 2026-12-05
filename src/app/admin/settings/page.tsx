import { ResourceManager } from '@/components/admin/resource-manager';
import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
export default async function StoreSettingsPage(){const {db}=await requireDashboardRole(dashboardSections.settings);const {data}=await db.from('store_settings').select('key,value').order('key').limit(300);return <ResourceManager resource="store_settings" rows={[]} settings={data??[]}/>}
