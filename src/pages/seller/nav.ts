import type { ConsoleNavItem } from '@/components/layout/ConsoleShell'

export const SELLER_NAV: ConsoleNavItem[] = [
  { to: '/seller', label: 'Dashboard', end: true },
  { to: '/seller/products', label: 'Products' },
  { to: '/seller/orders', label: 'Orders' },
  { to: '/seller/reviews', label: 'Reviews' },
  { to: '/seller/shop', label: 'Shop settings' },
]

export const ADMIN_NAV: ConsoleNavItem[] = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/featured', label: 'Featured & homepage' },
  { to: '/admin/settings', label: 'Settings' },
]
