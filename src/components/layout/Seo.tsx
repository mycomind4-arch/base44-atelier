import { useEffect } from 'react'
import { applySeo } from '@/lib/seo'
import { useSettings } from '@/contexts/SettingsContext'

export function Seo({
  title, description, image, jsonLd,
}: { title: string; description?: string; image?: string; jsonLd?: Record<string, unknown> }) {
  const { settings } = useSettings()
  useEffect(() => {
    applySeo({ title, description, image, jsonLd, siteName: settings.site_name })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, image, settings.site_name, JSON.stringify(jsonLd)])
  return null
}
