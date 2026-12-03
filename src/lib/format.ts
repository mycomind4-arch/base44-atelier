import type { CurrencyCode } from '@/types'

export function formatMoney(cents: number, currency: CurrencyCode = 'USD', rate = 1): string {
  const value = (cents / 100) * rate
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatCompactMoney(cents: number, currency: CurrencyCode = 'USD', rate = 1): string {
  const value = (cents / 100) * rate
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    notation: value >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: value >= 10000 ? 1 : 0,
  }).format(value)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86_400_000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days} days ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`
  const years = Math.floor(months / 12)
  return `${years} year${years === 1 ? '' : 's'} ago`
}

export const conditionLabel: Record<string, string> = {
  mint: 'Mint',
  excellent: 'Excellent',
  good: 'Good',
  fair: 'Fair',
}

export const orderStatusLabel: Record<string, string> = {
  paid: 'Paid',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const roleLabel: Record<string, string> = {
  buyer: 'Buyer',
  seller: 'Seller',
  owner: 'Owner',
}

export function stockLabel(stock: number): string {
  if (stock <= 0) return 'Sold out'
  if (stock < 3) return `Only ${stock} left`
  return 'In stock'
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function percentChange(current: number, previous: number): string {
  if (previous <= 0) return current > 0 ? 'New in the last 30 days' : 'No change'
  const change = ((current - previous) / previous) * 100
  const sign = change > 0 ? '+' : ''
  return `${sign}${change.toFixed(0)}% vs previous 30 days`
}
