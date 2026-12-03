import { useEffect, useState } from 'react'
import type { CurrencyCode } from '@/types'
import { updateSettings } from '@/lib/api'
import { useSettings } from '@/contexts/SettingsContext'
import { useToast } from '@/contexts/ToastContext'
import { ACCENT_PRESETS, contrastRatio, isHex, readableInkOn } from '@/lib/color'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Button, Checkbox, Field, Input, Textarea } from '@/components/ui/primitives'
import { ADMIN_NAV } from '../seller/nav'

export default function AdminSettings() {
  const { settings, refresh } = useSettings()
  const { toast } = useToast()
  const [form, setForm] = useState({
    site_name: settings.site_name,
    logo_url: settings.logo_url,
    favicon_url: settings.favicon_url,
    accent_color: settings.accent_color,
    accent_dark_color: settings.accent_dark_color,
    announcement_text: settings.announcement_text,
    announcement_enabled: settings.announcement_enabled,
    free_shipping: (settings.free_shipping_threshold_cents / 100).toFixed(2),
    flat_shipping: (settings.flat_shipping_cents / 100).toFixed(2),
    eur: String(settings.currency_rates.EUR),
    gbp: String(settings.currency_rates.GBP),
    enabled_currencies: settings.enabled_currencies as CurrencyCode[],
    support_email: settings.support_email,
    default_returns_policy: settings.default_returns_policy,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm({
      site_name: settings.site_name,
      logo_url: settings.logo_url,
      favicon_url: settings.favicon_url,
      accent_color: settings.accent_color,
      accent_dark_color: settings.accent_dark_color,
      announcement_text: settings.announcement_text,
      announcement_enabled: settings.announcement_enabled,
      free_shipping: (settings.free_shipping_threshold_cents / 100).toFixed(2),
      flat_shipping: (settings.flat_shipping_cents / 100).toFixed(2),
      eur: String(settings.currency_rates.EUR),
      gbp: String(settings.currency_rates.GBP),
      enabled_currencies: settings.enabled_currencies,
      support_email: settings.support_email,
      default_returns_policy: settings.default_returns_policy,
    })
  }, [settings])

  const lightContrast = isHex(form.accent_color) ? contrastRatio(form.accent_color, '#FFF9EF') : 0
  const darkContrast = isHex(form.accent_dark_color) ? contrastRatio(form.accent_dark_color, '#14120E') : 0
  const inkOnAccent = isHex(form.accent_color) ? readableInkOn(form.accent_color) : '#FFF9EF'

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!form.site_name.trim()) next.site_name = 'Site name cannot be empty.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.support_email)) next.support_email = 'Enter a valid email address.'
    if (!isHex(form.accent_color)) next.accent_color = 'Enter a hex colour like #A9722F.'
    if (!isHex(form.accent_dark_color)) next.accent_dark_color = 'Enter a hex colour like #C99455.'
    if (!Number.isFinite(Number(form.free_shipping)) || Number(form.free_shipping) < 0) next.free_shipping = 'Enter a number, zero or more.'
    if (!Number.isFinite(Number(form.flat_shipping)) || Number(form.flat_shipping) < 0) next.flat_shipping = 'Enter a number, zero or more.'
    if (!Number.isFinite(Number(form.eur)) || Number(form.eur) <= 0) next.eur = 'Rate must be greater than zero.'
    if (!Number.isFinite(Number(form.gbp)) || Number(form.gbp) <= 0) next.gbp = 'Rate must be greater than zero.'
    if (form.enabled_currencies.length === 0) next.enabled_currencies = 'Keep at least one currency enabled.'
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      await updateSettings({
        site_name: form.site_name.trim(),
        logo_url: form.logo_url,
        favicon_url: form.favicon_url,
        accent_color: form.accent_color,
        accent_dark_color: form.accent_dark_color,
        announcement_text: form.announcement_text,
        announcement_enabled: form.announcement_enabled,
        free_shipping_threshold_cents: Math.round(Number(form.free_shipping) * 100),
        flat_shipping_cents: Math.round(Number(form.flat_shipping) * 100),
        currency_rates: { EUR: Number(form.eur), GBP: Number(form.gbp) },
        enabled_currencies: form.enabled_currencies,
        support_email: form.support_email,
        default_returns_policy: form.default_returns_policy,
      })
      await refresh()
      toast('Platform settings saved.')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save settings.', { variant: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Seo title="Platform settings" description="Branding, commerce and support settings." />
      <ConsoleShell title="Owner console" nav={ADMIN_NAV}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Settings</p>
            <h1 className="mt-1.5 text-h2">Platform settings</h1>
          </div>
          <Button onClick={save} loading={saving}>Save settings</Button>
        </div>

        <form onSubmit={save} className="mt-6 space-y-6" noValidate>
          <section className="rounded-md border border-line bg-surface p-5">
            <h2 className="text-h3">Branding</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Site name" htmlFor="set-name" required error={errors.site_name}>
                <Input id="set-name" value={form.site_name} invalid={Boolean(errors.site_name)} onChange={(event) => setForm((prev) => ({ ...prev, site_name: event.target.value }))} />
              </Field>
              <Field label="Support email" htmlFor="set-support" required error={errors.support_email}>
                <Input id="set-support" type="email" value={form.support_email} invalid={Boolean(errors.support_email)} onChange={(event) => setForm((prev) => ({ ...prev, support_email: event.target.value }))} />
              </Field>
              <Field label="Logo URL" htmlFor="set-logo" hint="Leave blank to use the wordmark.">
                <Input id="set-logo" value={form.logo_url} onChange={(event) => setForm((prev) => ({ ...prev, logo_url: event.target.value }))} />
              </Field>
              <Field label="Favicon URL" htmlFor="set-favicon">
                <Input id="set-favicon" value={form.favicon_url} onChange={(event) => setForm((prev) => ({ ...prev, favicon_url: event.target.value }))} />
              </Field>
            </div>

            <div className="mt-5">
              <p className="field-label">Accent colour</p>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, accent_color: preset.light, accent_dark_color: preset.dark }))}
                    className="flex items-center gap-2 rounded-sm border border-line px-2.5 py-1.5 text-caption transition-colors hover:border-ink/30"
                  >
                    <span className="h-4 w-4 rounded-pill" style={{ backgroundColor: preset.light }} />
                    {preset.name}
                  </button>
                ))}
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field label="Light theme accent" htmlFor="set-accent" error={errors.accent_color} hint={isHex(form.accent_color) ? `Contrast against cream: ${lightContrast}:1` : 'Hex value'}>
                  <div className="flex items-center gap-2">
                    <span className="h-9 w-9 shrink-0 rounded-sm border border-line" style={{ backgroundColor: isHex(form.accent_color) ? form.accent_color : 'transparent' }} />
                    <Input id="set-accent" value={form.accent_color} invalid={Boolean(errors.accent_color)} onChange={(event) => setForm((prev) => ({ ...prev, accent_color: event.target.value }))} />
                  </div>
                </Field>
                <Field label="Dark theme accent" htmlFor="set-accent-dark" error={errors.accent_dark_color} hint={isHex(form.accent_dark_color) ? `Contrast against ink: ${darkContrast}:1` : 'Hex value'}>
                  <div className="flex items-center gap-2">
                    <span className="h-9 w-9 shrink-0 rounded-sm border border-line" style={{ backgroundColor: isHex(form.accent_dark_color) ? form.accent_dark_color : 'transparent' }} />
                    <Input id="set-accent-dark" value={form.accent_dark_color} invalid={Boolean(errors.accent_dark_color)} onChange={(event) => setForm((prev) => ({ ...prev, accent_dark_color: event.target.value }))} />
                  </div>
                </Field>
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-sm border border-line p-3">
                <span className="rounded-sm px-3 py-1.5 text-caption font-medium" style={{ backgroundColor: isHex(form.accent_color) ? form.accent_color : '#A9722F', color: inkOnAccent }}>
                  Accent button
                </span>
                <p className="text-caption text-muted">
                  Text on accent uses {inkOnAccent === '#FFF9EF' ? 'cream' : 'ink'} automatically to keep AA contrast.
                  {lightContrast > 0 && lightContrast < 3 && ' This colour is low contrast against cream; consider a darker value.'}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-md border border-line bg-surface p-5">
            <h2 className="text-h3">Commerce</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Free shipping threshold (USD)" htmlFor="set-free" error={errors.free_shipping}>
                <Input id="set-free" inputMode="decimal" value={form.free_shipping} invalid={Boolean(errors.free_shipping)} onChange={(event) => setForm((prev) => ({ ...prev, free_shipping: event.target.value }))} />
              </Field>
              <Field label="Flat shipping rate (USD)" htmlFor="set-flat" error={errors.flat_shipping}>
                <Input id="set-flat" inputMode="decimal" value={form.flat_shipping} invalid={Boolean(errors.flat_shipping)} onChange={(event) => setForm((prev) => ({ ...prev, flat_shipping: event.target.value }))} />
              </Field>
              <Field label="EUR rate (per 1 USD)" htmlFor="set-eur" error={errors.eur} hint={`$100.00 → €${(100 * (Number(form.eur) || 0)).toFixed(2)}`}>
                <Input id="set-eur" inputMode="decimal" value={form.eur} invalid={Boolean(errors.eur)} onChange={(event) => setForm((prev) => ({ ...prev, eur: event.target.value }))} />
              </Field>
              <Field label="GBP rate (per 1 USD)" htmlFor="set-gbp" error={errors.gbp} hint={`$100.00 → £${(100 * (Number(form.gbp) || 0)).toFixed(2)}`}>
                <Input id="set-gbp" inputMode="decimal" value={form.gbp} invalid={Boolean(errors.gbp)} onChange={(event) => setForm((prev) => ({ ...prev, gbp: event.target.value }))} />
              </Field>
            </div>
            <div className="mt-4">
              <p className="field-label">Enabled currencies</p>
              <div className="flex flex-wrap gap-5">
                {(['USD', 'EUR', 'GBP'] as CurrencyCode[]).map((code) => (
                  <Checkbox
                    key={code}
                    label={code}
                    checked={form.enabled_currencies.includes(code)}
                    onChange={(next) => setForm((prev) => ({
                      ...prev,
                      enabled_currencies: next
                        ? [...new Set([...prev.enabled_currencies, code])]
                        : prev.enabled_currencies.filter((entry) => entry !== code),
                    }))}
                  />
                ))}
              </div>
              {errors.enabled_currencies && <p className="field-error">{errors.enabled_currencies}</p>}
            </div>
          </section>

          <section className="rounded-md border border-line bg-surface p-5">
            <h2 className="text-h3">Announcement bar</h2>
            <div className="mt-4 space-y-4">
              <Field label="Text" htmlFor="set-announcement">
                <Input id="set-announcement" value={form.announcement_text} onChange={(event) => setForm((prev) => ({ ...prev, announcement_text: event.target.value }))} />
              </Field>
              <Checkbox
                label="Show the announcement bar"
                checked={form.announcement_enabled}
                onChange={(next) => setForm((prev) => ({ ...prev, announcement_enabled: next }))}
              />
            </div>
          </section>

          <section className="rounded-md border border-line bg-surface p-5">
            <h2 className="text-h3">Policies</h2>
            <div className="mt-4">
              <Field label="Default returns policy" htmlFor="set-returns" hint="Shown where a shop has not set its own.">
                <Textarea id="set-returns" value={form.default_returns_policy} onChange={(event) => setForm((prev) => ({ ...prev, default_returns_policy: event.target.value }))} />
              </Field>
            </div>
          </section>

          <Button type="submit" loading={saving}>Save settings</Button>
        </form>
      </ConsoleShell>
    </>
  )
}
