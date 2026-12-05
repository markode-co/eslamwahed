export type StaffRole = 'owner' | 'admin' | 'manager' | 'inventory' | 'support' | 'marketing' | 'customer';
export const dashboardRoles = ['owner', 'admin', 'manager', 'inventory', 'support', 'marketing'] as const;
export const dashboardSections = {
  overview: ['owner', 'admin', 'manager'],
  products: ['owner', 'admin', 'manager', 'inventory'],
  categories: ['owner', 'admin', 'manager'],
  inventory: ['owner', 'admin', 'manager', 'inventory'],
  orders: ['owner', 'admin', 'manager', 'support'],
  banners: ['owner', 'admin', 'manager', 'marketing'],
  coupons: ['owner', 'admin', 'manager', 'marketing'],
  customers: ['owner', 'admin', 'manager', 'support'],
  payments: ['owner', 'admin'],
  shipping: ['owner', 'admin', 'manager'],
  settings: ['owner', 'admin'],
  pages: ['owner', 'admin', 'manager', 'marketing'],
  users: ['owner'],
  reports: ['owner', 'admin', 'manager'],
 homepage: ['owner', 'admin', 'manager', 'marketing'],
} as const satisfies Record<string, readonly StaffRole[]>;
export function canAccessDashboard(role: string | null | undefined) {
  return !!role && (dashboardRoles as readonly string[]).includes(role);
}
