import type { CurrencyCode } from '@/types'

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'USD · US dollar', symbol: '$' },
  { code: 'EUR', label: 'EUR · Euro', symbol: '€' },
  { code: 'GBP', label: 'GBP · Pound sterling', symbol: '£' },
]

export function rateFor(currency: CurrencyCode, rates: Record<'EUR' | 'GBP', number>): number {
  if (currency === 'EUR') return rates.EUR
  if (currency === 'GBP') return rates.GBP
  return 1
}

export function convertCents(cents: number, currency: CurrencyCode, rates: Record<'EUR' | 'GBP', number>): number {
  return Math.round(cents * rateFor(currency, rates))
}
