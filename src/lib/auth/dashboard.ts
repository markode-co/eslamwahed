import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { canAccessDashboard, type StaffRole } from './roles';
export async function getDashboardRole() {
  const db = await createClient();
  if (!db) return null;
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data, error } = await db.from('user_roles').select('role').eq('user_id', user.id).maybeSingle();
  if (error || !data || !canAccessDashboard(data.role)) return null;
  return { db, user, role: data.role as StaffRole };
}
export async function requireDashboardRole(allowed: readonly StaffRole[]) {
  const result = await getDashboardRole();
  if (!result) redirect('/');
  if (!allowed.includes(result.role)) redirect('/admin');
  return result;
}
