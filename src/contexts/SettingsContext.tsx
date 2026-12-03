import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PlatformSettings } from '@/types'
import { getSettings, subscribeToData } from '@/lib/api'
import { applyAccent } from '@/lib/color'
import { settings as fallbackSettings } from '@/data/seed'

interface SettingsValue {
  settings: PlatformSettings
  loading: boolean
  refresh: () => Promise<void>
}

const SettingsContext = createContext<SettingsValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PlatformSettings>(fallbackSettings)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const next = await getSettings()
    setSettings(next)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
    return subscribeToData(() => {
      void refresh()
    })
  }, [refresh])

  useEffect(() => {
    applyAccent(settings.accent_color, settings.accent_dark_color)
    if (settings.site_name) {
      const title = document.title.split(' · ')
      if (title.length > 1) document.title = `${title[0]} · ${settings.site_name}`
    }
  }, [settings.accent_color, settings.accent_dark_color, settings.site_name])

  const value = useMemo(() => ({ settings, loading, refresh }), [settings, loading, refresh])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider')
  return ctx
}
