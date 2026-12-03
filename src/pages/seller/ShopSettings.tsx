import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowUpRight } from 'lucide-react'
import { closeShop, getShopForOwner, isSlugAvailable, updateShop } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { slugify } from '@/data/seed'
import { ACCENT_PRESETS, isHex } from '@/lib/color'
import { cn } from '@/lib/cn'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Button, EmptyState, Field, Input, Skeleton, Textarea } from '@/components/ui/primitives'
import { Modal } from '@/components/ui/overlays'
import { SELLER_NAV } from './nav'

export default function ShopSettings() {
  const { profile, refresh } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { data: shop, loading, reload } = useAsync(() => getShopForOwner(), [profile?.id])
  const [form, setForm] = useState({
    name: '', slug: '', tagline: '', description: '', location: '',
    logo_url: '', banner_url: '', accent_color: '#A9722F',
    dispatch_window: '', returns_policy: '',
  })
  const [loaded, setLoaded] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [slugState, setSlugState] = useState<'idle' | 'free' | 'taken'>('idle')
  const [closeOpen, setCloseOpen] = useState(false)
  const [closeConfirm, setCloseConfirm] = useState('')
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    if (!shop || loaded) return
    setForm({
      name: shop.name,
      slug: shop.slug,
      tagline: shop.tagline,
      description: shop.description,
      location: shop.location,
      logo_url: shop.logo_url,
      banner_url: shop.banner_url,
      accent_color: shop.accent_color,
      dispatch_window: shop.dispatch_window,
      returns_policy: shop.returns_policy,
    })
    setLoaded(true)
  }, [shop, loaded])

  useEffect(() => {
    if (!shop || !form.slug || form.slug === shop.slug) {
      setSlugState('idle')
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      const free = await isSlugAvailable(form.slug, shop.id)
      if (!cancelled) setSlugState(free ? 'free' : 'taken')
    }, 300)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [form.slug, shop])

  if (loading) return <ConsoleShell title="Seller console" nav={SELLER_NAV}><Skeleton className="h-64 rounded-md" /></ConsoleShell>

  if (!shop) {
    return (
      <ConsoleShell title="Seller console" nav={SELLER_NAV}>
        <EmptyState
          title="You do not have a shop yet"
          description="Open a shop to publish listings and manage branding."
          action={<Link to="/sell"><Button>Open a shop</Button></Link>}
        />
      </ConsoleShell>
    )
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (form.name.trim().length < 3 || form.name.trim().length > 40) next.name = 'Shop name must be 3–40 characters.'
    if (form.tagline.length > 80) next.tagline = 'Tagline must be 80 characters or fewer.'
    if (form.description.length > 1200) next.description = 'Description must be 1200 characters or fewer.'
    if (!isHex(form.accent_color)) next.accent_color = 'Enter a hex colour like #A9722F.'
    if (slugState === 'taken') next.slug = 'That shop URL is taken.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await updateShop(shop.id, form)
      toast('Shop settings saved.')
      reload()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save the shop.', { variant: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const confirmClose = async () => {
    if (closeConfirm.trim() !== shop.name) return
    setClosing(true)
    try {
      await closeShop(shop.id)
      toast('Shop closed. Your listings are archived and the storefront is hidden.', { variant: 'info' })
      refresh()
      navigate('/')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not close the shop.', { variant: 'error' })
    } finally {
      setClosing(false)
    }
  }

  return (
    <>
      <Seo title="Shop settings" description="Branding, policies and storefront preview." />
      <ConsoleShell title="Seller console" nav={SELLER_NAV} storefrontLink={`/shop/${shop.slug}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Shop settings</p>
            <h1 className="mt-1.5 text-h2">Your storefront</h1>
          </div>
          <Link to={`/shop/${shop.slug}`}><Button variant="secondary" size="sm">View storefront <ArrowUpRight size={13} /></Button></Link>
        </div>

        <div className="mt-6 grid gap-8 xl:grid-cols-[1.4fr_1fr]">
          <form onSubmit={save} className="space-y-4" noValidate>
            <Field label="Shop name" htmlFor="s-name" required error={errors.name}>
              <Input id="s-name" value={form.name} invalid={Boolean(errors.name)} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
            </Field>
            <Field
              label="Shop URL"
              htmlFor="s-slug"
              error={errors.slug}
              hint={slugState === 'free' ? 'Available.' : slugState === 'taken' ? 'Already taken.' : 'Changing this breaks existing links.'}
            >
              <div className="flex items-center gap-2">
                <span className="text-caption text-muted">/shop/</span>
                <Input id="s-slug" value={form.slug} onChange={(event) => setForm((prev) => ({ ...prev, slug: slugify(event.target.value) }))} />
              </div>
            </Field>
            <Field label="Tagline" htmlFor="s-tagline" error={errors.tagline} hint={`${form.tagline.length}/80`}>
              <Input id="s-tagline" maxLength={80} value={form.tagline} onChange={(event) => setForm((prev) => ({ ...prev, tagline: event.target.value }))} />
            </Field>
            <Field label="Description" htmlFor="s-description" error={errors.description} hint={`${form.description.length}/1200`}>
              <Textarea id="s-description" maxLength={1200} className="min-h-32" value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Location" htmlFor="s-location">
                <Input id="s-location" value={form.location} onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))} />
              </Field>
              <Field label="Dispatch window" htmlFor="s-dispatch">
                <Input id="s-dispatch" value={form.dispatch_window} onChange={(event) => setForm((prev) => ({ ...prev, dispatch_window: event.target.value }))} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Logo URL" htmlFor="s-logo" hint="Optional. Square works best.">
                <Input id="s-logo" value={form.logo_url} onChange={(event) => setForm((prev) => ({ ...prev, logo_url: event.target.value }))} placeholder="/img/…" />
              </Field>
              <Field label="Banner URL" htmlFor="s-banner" hint="Optional. 16:9 works best.">
                <Input id="s-banner" value={form.banner_url} onChange={(event) => setForm((prev) => ({ ...prev, banner_url: event.target.value }))} placeholder="/img/…" />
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
                    aria-label={preset.name}
                    className={cn('h-8 w-8 rounded-pill border-2 transition-transform hover:scale-105', form.accent_color.toLowerCase() === preset.light.toLowerCase() ? 'border-ink' : 'border-transparent')}
                    style={{ backgroundColor: preset.light }}
                  />
                ))}
                <Input aria-label="Custom accent hex" value={form.accent_color} onChange={(event) => setForm((prev) => ({ ...prev, accent_color: event.target.value }))} className="ml-1 h-9 w-28 text-small" />
              </div>
              {errors.accent_color && <p className="field-error">{errors.accent_color}</p>}
            </div>
            <Field label="Returns policy" htmlFor="s-returns">
              <Textarea id="s-returns" value={form.returns_policy} onChange={(event) => setForm((prev) => ({ ...prev, returns_policy: event.target.value }))} />
            </Field>
            <Button type="submit" loading={saving}>Save changes</Button>
          </form>

          <div className="space-y-6">
            <div className="rounded-md border border-line bg-surface p-5">
              <p className="eyebrow">Storefront preview</p>
              <div className="mt-3 overflow-hidden rounded-md border border-line">
                <div className="relative h-24">
                  {form.banner_url ? <img src={form.banner_url} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full bg-surface-2" />}
                  <div className="absolute inset-0 bg-ink/50" aria-hidden />
                </div>
                <div className="relative -mt-6 px-3 pb-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-sm text-[14px] font-semibold text-white shadow-card"
                    style={{ backgroundColor: form.accent_color }}
                  >
                    {form.name.slice(0, 1).toUpperCase() || 'S'}
                  </span>
                  <p className="mt-2 font-display text-[1.0625rem] leading-tight">{form.name || 'Shop name'}</p>
                  <p className="text-caption text-muted">{form.tagline || 'Your tagline appears here'}</p>
                  <p className="mt-1 text-caption text-muted">{form.location || 'City, country'}</p>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-danger/40 bg-danger/5 p-5">
              <p className="inline-flex items-center gap-2 text-small font-medium text-danger"><AlertTriangle size={15} /> Danger zone</p>
              <p className="mt-2 text-caption text-muted">
                Closing the shop archives every listing and hides your storefront. Order history is kept.
              </p>
              <Button variant="destructive" size="sm" className="mt-3" onClick={() => setCloseOpen(true)}>Close shop</Button>
            </div>
          </div>
        </div>
      </ConsoleShell>

      <Modal
        open={closeOpen}
        onClose={() => { setCloseOpen(false); setCloseConfirm('') }}
        title="Close this shop?"
        description="This archives all of your listings and hides the storefront from the market."
        footer={
          <>
            <Button variant="secondary" onClick={() => { setCloseOpen(false); setCloseConfirm('') }} disabled={closing}>Cancel</Button>
            <Button variant="destructive" onClick={confirmClose} loading={closing} disabled={closeConfirm.trim() !== shop.name}>
              Close shop
            </Button>
          </>
        }
      >
        <Field label={`Type “${shop.name}” to confirm`} htmlFor="close-confirm">
          <Input id="close-confirm" value={closeConfirm} onChange={(event) => setCloseConfirm(event.target.value)} />
        </Field>
      </Modal>
    </>
  )
}
