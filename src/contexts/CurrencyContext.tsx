import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { CurrencyCode } from '@/types'
import { useSettings } from './SettingsContext'
import { useAuth } from './AuthContext'
import { rateFor } from '@/lib/currency'
import { formatMoney } from '@/lib/format'

interface CurrencyValue {
  currency: CurrencyCode
  setCurrency: (code: CurrencyCode) => void
  rate: number
  rates: Record<'EUR' | 'GBP', number>
  format: (cents: number) => string
  enabled: CurrencyCode[]
}

const CurrencyContext = createContext<CurrencyValue | null>(null)
const KEY = 'atelier.market.currency'

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings()
  const { profile } = useAuth()
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const stored = localStorage.getItem(KEY)
      if (stored === 'USD' || stored === 'EUR' || stored === 'GBP') return stored
    } catch {
      /* ignore */
    }
    return 'USD'
  })

  useEffect(() => {
    if (profile?.preferred_currency && profile.preferred_currency !== currency) {
      setCurrencyState(profile.preferred_currency)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id])

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code)
    try {
      localStorage.setItem(KEY, code)
    } catch {
      /* ignore */
    }
  }, [])

  const rate = rateFor(currency, settings.currency_rates)
  const format = useCallback((cents: number) => formatMoney(cents, currency, rate), [currency, rate])

  const value = useMemo(
    () => ({ currency, setCurrency, rate, rates: settings.currency_rates, format, enabled: settings.enabled_currencies }),
    [currency, setCurrency, rate, settings.currency_rates, settings.enabled_currencies, format],
  )
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext)
  if (!ctx) throw new Error('useCurrency must be used inside CurrencyProvider')
  return ctx
}
