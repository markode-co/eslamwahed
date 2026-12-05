import type { ReactNode } from 'react';
import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { requireDashboardRole } from '@/lib/auth/dashboard';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { role, user } = await requireDashboardRole(['owner','admin','manager','inventory','support','marketing']);
  return <div className="min-h-[calc(100svh-76px)] bg-[#f5f7f4] pt-14 lg:pt-0"><AdminSidebar role={role} email={user.email ?? ''}/><div className="min-h-[calc(100svh-76px)] transition-[margin] lg:mr-[276px]"><div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 lg:px-9 lg:py-9">{children}</div></div></div>;
}
