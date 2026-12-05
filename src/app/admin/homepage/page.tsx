import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
import { HomepageSectionsManager } from './sections-manager';
export default async function HomepagePage(){const {db}=await requireDashboardRole(dashboardSections.homepage);const {data:sections}=await db.from('homepage_sections').select('id,title,section_type,category_id,product_ids,item_limit,position,active').order('position').limit(200);const {data:categories}=await db.from('categories').select('id,name_ar').order('position');return <HomepageSectionsManager sections={(sections??[]) as never[]} categories={(categories??[]) as never[]}/>}
