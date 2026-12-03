import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, CheckCircle2, Package, Store } from 'lucide-react'
import { createShop, getShopForOwner, isSlugAvailable } from '@/lib/api'
import { slugify } from '@/data/seed'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { ACCENT_PRESETS, isHex } from '@/lib/color'
import { cn } from '@/lib/cn'
import { Seo } from '@/components/layout/Seo'
import { Button, Field, Input, Textarea } from '@/components/ui/primitives'

export default function Sell() {
  const { profile, refresh } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [slugEdited, setSlugEdited] = useState(false)
  const [slugStatus, setSlugStatus] = useState<'idle' | 'free' | 'taken'>('idle')
  const [form, setForm] = useState<{
    name: string; slug: string; tagline: string; description: string; location: string;
    logo_url: string; banner_url: string; accent_color: string; dispatch_window: string; returns_policy: string
  }>({
    name: '',
    slug: '',
    tagline: '',
    description: '',
    location: '',
    logo_url: '',
    banner_url: '',
    accent_color: ACCENT_PRESETS[0].light,
    dispatch_window: 'Ships in 2–3 business days',
    returns_policy: '14-day returns, buyer covers return shipping.',
  })

  useEffect(() => {
    getShopForOwner()
      .then((shop) => {
        if (shop) navigate('/seller/shop', { replace: true })
      })
      .catch(() => undefined)
      .finally(() => setChecking(false))
  }, [navigate])

  useEffect(() => {
    if (!slugEdited && form.name) setForm((prev) => ({ ...prev, slug: slugify(form.name) }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.name])

  useEffect(() => {
    if (!form.slug) {
      setSlugStatus('idle')
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      const free = await isSlugAvailable(form.slug)
      if (!cancelled) setSlugStatus(free ? 'free' : 'taken')
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [form.slug])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (form.name.trim().length < 3 || form.name.trim().length > 40) nextErrors.name = 'Shop name must be 3–40 characters.'
    if (form.tagline.length > 80) nextErrors.tagline = 'Tagline must be 80 characters or fewer.'
    if (form.description.length > 600) nextErrors.description = 'Description must be 600 characters or fewer.'
    if (slugStatus === 'taken') nextErrors.slug = 'That shop URL is taken.'
    if (!form.location.trim()) nextErrors.location = 'Add a city and country.'
    if (!isHex(form.accent_color)) nextErrors.accent_color = 'Enter a hex colour like #A9722F.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSaving(true)
    try {
      await createShop(form)
      refresh()
      toast('Your shop is open. Add your first listing to appear on the storefront.', { variant: 'success' })
      navigate('/seller', { replace: true })
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Could not open the shop.' })
    } finally {
      setSaving(false)
    }
  }

  if (checking) return <div className="container-page py-16 text-small text-muted">Checking your account…</div>

  return (
    <>
      <Seo title="Open a shop" description="Open a shop on Atelier Market and start listing vintage gear." />
      <div className="container-page py-10 sm:py-14">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <p className="eyebrow">Sell</p>
            <h1 className="mt-2 text-h1 text-balance">Open a shop in about three minutes</h1>
            <p className="mt-3 text-body text-muted">
              A shop gives you a branded storefront, a console with revenue and order tools, and reviews you can reply to.
              You are approved immediately in this build, and you can keep shopping with the same account.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                { icon: <Store size={16} />, title: 'A storefront with your accent colour', copy: 'Banner, logo, tagline, location and policies, all editable later.' },
                { icon: <Package size={16} />, title: 'Product tools that respect your time', copy: 'Up to six images, tags, condition grading, stock and draft/publish states.' },
                { icon: <BarChart3 size={16} />, title: 'A dashboard that tells the truth', copy: 'Revenue by week, top products, fulfilment and review replies in one place.' },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-accent/10 text-accent">{item.icon}</span>
                  <div>
                    <p className="text-small font-medium">{item.title}</p>
                    <p className="text-caption text-muted">{item.copy}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-md border border-line bg-surface p-4">
              <p className="inline-flex items-center gap-2 text-caption text-muted">
                <CheckCircle2 size={14} className="text-success" /> Signed in as {profile?.email}
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="rounded-md border border-line bg-surface p-6 sm:p-8" noValidate>
            <h2 className="text-h3">Shop details</h2>
            <div className="mt-5 space-y-4">
              <Field label="Shop name" htmlFor="shop-name" required error={errors.name} hint="3–40 characters, must be unique.">
                <Input
                  id="shop-name"
                  value={form.name}
                  invalid={Boolean(errors.name)}
                  onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  placeholder="Northlight Camera Co."
                />
              </Field>
              <Field
                label="Shop URL"
                htmlFor="shop-slug"
                required
                error={errors.slug ?? (slugStatus === 'taken' ? 'That shop URL is taken.' : undefined)}
                hint={slugStatus === 'free' ? 'Available.' : 'Auto-generated from the name, editable.'}
              >
                <div className="flex items-center gap-2">
                  <span className="text-caption text-muted">/shop/</span>
                  <Input
                    id="shop-slug"
                    value={form.slug}
                    invalid={slugStatus === 'taken'}
                    onChange={(event) => {
                      setSlugEdited(true)
                      setForm((prev) => ({ ...prev, slug: slugify(event.target.value) }))
                    }}
                  />
                </div>
              </Field>
              <Field label="Tagline" htmlFor="shop-tagline" error={errors.tagline} hint={`${form.tagline.length}/80`}>
                <Input
                  id="shop-tagline"
                  maxLength={80}
                  value={form.tagline}
                  onChange={(event) => setForm((prev) => ({ ...prev, tagline: event.target.value }))}
                  placeholder="Rangefinders and quiet mechanical things."
                />
              </Field>
              <Field label="Description" htmlFor="shop-description" error={errors.description} hint={`${form.description.length}/600`}>
                <Textarea
                  id="shop-description"
                  maxLength={600}
                  value={form.description}
                  onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                  placeholder="What you sell, how you grade it, how you pack it."
                />
              </Field>
              <Field label="Location" htmlFor="shop-location" required error={errors.location}>
                <Input
                  id="shop-location"
                  value={form.location}
                  invalid={Boolean(errors.location)}
                  onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))}
                  placeholder="Copenhagen, Denmark"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Logo image URL" htmlFor="shop-logo" hint="Optional. Square works best.">
                  <Input id="shop-logo" value={form.logo_url} onChange={(event) => setForm((prev) => ({ ...prev, logo_url: event.target.value }))} placeholder="https://…" />
                </Field>
                <Field label="Banner image URL" htmlFor="shop-banner" hint="Optional. 16:9 works best.">
                  <Input id="shop-banner" value={form.banner_url} onChange={(event) => setForm((prev) => ({ ...prev, banner_url: event.target.value }))} placeholder="https://…" />
                </Field>
              </div>
              <div>
                <p className="field-label">Accent colour</p>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, accent_color: preset.light }))}
                      className={cn(
                        'h-8 w-8 rounded-pill border-2 transition-transform hover:scale-105',
                        form.accent_color.toLowerCase() === preset.light.toLowerCase() ? 'border-ink' : 'border-transparent',
                      )}
                      style={{ backgroundColor: preset.light }}
                      aria-label={preset.name}
                    />
                  ))}
                  <Input
                    aria-label="Custom accent hex"
                    value={form.accent_color}
                    onChange={(event) => setForm((prev) => ({ ...prev, accent_color: event.target.value }))}
                    className="ml-1 h-9 w-28 text-small"
                  />
                </div>
                {errors.accent_color && <p className="field-error">{errors.accent_color}</p>}
              </div>
              <Field label="Dispatch window" htmlFor="shop-dispatch">
                <Input id="shop-dispatch" value={form.dispatch_window} onChange={(event) => setForm((prev) => ({ ...prev, dispatch_window: event.target.value }))} />
              </Field>
              <Field label="Returns policy" htmlFor="shop-returns">
                <Textarea id="shop-returns" value={form.returns_policy} onChange={(event) => setForm((prev) => ({ ...prev, returns_policy: event.target.value }))} />
              </Field>
            </div>
            {errors.form && <p className="mt-4 text-small text-danger" role="alert">{errors.form}</p>}
            <Button type="submit" fullWidth className="mt-6" loading={saving}>Open my shop</Button>
            <p className="mt-3 text-caption text-muted">
              By opening a shop you agree to describe condition honestly. You can close the shop at any time.
            </p>
          </form>
        </div>
      </div>
    </>
  )
}
