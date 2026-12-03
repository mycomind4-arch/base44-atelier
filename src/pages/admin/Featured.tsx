import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Search, X } from 'lucide-react'
import type { ProductView } from '@/types'
import { browseProducts, getProductById, updateSettings } from '@/lib/api'
import { useAsync, useDebounced } from '@/lib/hooks'
import { useSettings } from '@/contexts/SettingsContext'
import { useToast } from '@/contexts/ToastContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Button, Checkbox, Field, ImageFrame, Input, Skeleton, Textarea } from '@/components/ui/primitives'
import { ADMIN_NAV } from '../seller/nav'

const MAX_FEATURED = 8

export default function AdminFeatured() {
  const { settings, refresh } = useSettings()
  const { toast } = useToast()
  const { format } = useCurrency()
  const [featured, setFeatured] = useState<ProductView[]>([])
  const [hero, setHero] = useState({
    hero_eyebrow: '', hero_title: '', hero_subtitle: '', hero_image_url: '',
    primary_cta_label: '', primary_cta_href: '', secondary_cta_label: '', secondary_cta_href: '',
  })
  const [visibility, setVisibility] = useState<Record<string, boolean>>({})
  const [query, setQuery] = useState('')
  const debounced = useDebounced(query, 250)
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const search = useAsync(() => browseProducts({ q: debounced, perPage: 8 }), [debounced])

  useEffect(() => {
    if (loaded) return
    setHero({
      hero_eyebrow: settings.hero_eyebrow,
      hero_title: settings.hero_title,
      hero_subtitle: settings.hero_subtitle,
      hero_image_url: settings.hero_image_url,
      primary_cta_label: settings.primary_cta_label,
      primary_cta_href: settings.primary_cta_href,
      secondary_cta_label: settings.secondary_cta_label,
      secondary_cta_href: settings.secondary_cta_href,
    })
    setVisibility(settings.section_visibility)
    setLoaded(true)
    void (async () => {
      const products = (await Promise.all(settings.featured_product_ids.map((id) => getProductById(id)))).filter(Boolean) as ProductView[]
      setFeatured(products)
    })()
  }, [settings, loaded])

  const selectedIds = useMemo(() => new Set(featured.map((product) => product.id)), [featured])

  const add = (product: ProductView) => {
    if (featured.length >= MAX_FEATURED) {
      toast(`Featured is limited to ${MAX_FEATURED} products. Remove one first.`, { variant: 'info' })
      return
    }
    if (selectedIds.has(product.id)) return
    setFeatured((prev) => [...prev, product])
  }

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= featured.length) return
    setFeatured((prev) => {
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const save = async () => {
    setSaving(true)
    try {
      await updateSettings({
        ...hero,
        section_visibility: visibility,
        featured_product_ids: featured.map((product) => product.id),
      })
      await refresh()
      toast('Homepage changes saved. Refresh the storefront to see them.')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save the homepage.', { variant: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Seo title="Featured & homepage" description="Curate featured products and homepage content." />
      <ConsoleShell title="Owner console" nav={ADMIN_NAV}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Featured &amp; homepage</p>
            <h1 className="mt-1.5 text-h2">Curation</h1>
          </div>
          <Button onClick={save} loading={saving}>Save changes</Button>
        </div>

        <section className="mt-6 rounded-md border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-h3">Featured products</h2>
              <p className="text-caption text-muted">Up to {MAX_FEATURED}. Order is preserved on the homepage rail.</p>
            </div>
            <span className="text-caption text-muted">{featured.length}/{MAX_FEATURED}</span>
          </div>

          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div>
              <div className="relative">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the catalog" aria-label="Search products to feature" className="pl-9" />
              </div>
              <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                {search.loading ? (
                  Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-md" />)
                ) : search.data?.items.map((product) => (
                  <li key={product.id} className="flex items-center gap-3 rounded-sm border border-line px-2.5 py-2">
                    <div className="w-9 shrink-0"><ImageFrame src={product.images[0]} alt="" ratio="aspect-square" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="clamp-1 text-caption font-medium">{product.title}</p>
                      <p className="text-caption text-muted">{product.shop.name} · {format(product.price_cents)}</p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => add(product)} disabled={selectedIds.has(product.id)}>
                      {selectedIds.has(product.id) ? 'Added' : <><Plus size={12} /> Add</>}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="field-label">Preview rail</p>
              <ul className="space-y-2">
                {featured.length === 0 && <li className="rounded-sm border border-dashed border-line px-3 py-6 text-center text-caption text-muted">Nothing featured yet. The homepage falls back to the highest rated listings.</li>}
                {featured.map((product, index) => (
                  <li key={product.id} className="flex items-center gap-3 rounded-sm border border-line bg-surface-2/50 px-2.5 py-2">
                    <span className="w-4 text-caption text-muted">{index + 1}</span>
                    <div className="w-9 shrink-0"><ImageFrame src={product.images[0]} alt="" ratio="aspect-square" /></div>
                    <p className="clamp-1 min-w-0 flex-1 text-caption font-medium">{product.title}</p>
                    <div className="flex items-center gap-0.5">
                      <button type="button" onClick={() => move(index, -1)} aria-label="Move up" className="rounded-sm p-1 text-muted hover:text-ink"><ArrowUp size={13} /></button>
                      <button type="button" onClick={() => move(index, 1)} aria-label="Move down" className="rounded-sm p-1 text-muted hover:text-ink"><ArrowDown size={13} /></button>
                      <button type="button" onClick={() => setFeatured((prev) => prev.filter((entry) => entry.id !== product.id))} aria-label={`Remove ${product.title}`} className="rounded-sm p-1 text-muted hover:text-danger"><X size={13} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-md border border-line bg-surface p-5">
          <h2 className="text-h3">Hero content</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Eyebrow" htmlFor="hero-eyebrow">
              <Input id="hero-eyebrow" value={hero.hero_eyebrow} onChange={(event) => setHero((prev) => ({ ...prev, hero_eyebrow: event.target.value }))} />
            </Field>
            <Field label="Hero image URL" htmlFor="hero-image">
              <Input id="hero-image" value={hero.hero_image_url} onChange={(event) => setHero((prev) => ({ ...prev, hero_image_url: event.target.value }))} />
            </Field>
            <Field label="Headline" htmlFor="hero-title" className="sm:col-span-2">
              <Textarea id="hero-title" className="min-h-20" value={hero.hero_title} onChange={(event) => setHero((prev) => ({ ...prev, hero_title: event.target.value }))} />
            </Field>
            <Field label="Subheadline" htmlFor="hero-subtitle" className="sm:col-span-2">
              <Textarea id="hero-subtitle" value={hero.hero_subtitle} onChange={(event) => setHero((prev) => ({ ...prev, hero_subtitle: event.target.value }))} />
            </Field>
            <Field label="Primary button label" htmlFor="cta1-label">
              <Input id="cta1-label" value={hero.primary_cta_label} onChange={(event) => setHero((prev) => ({ ...prev, primary_cta_label: event.target.value }))} />
            </Field>
            <Field label="Primary button link" htmlFor="cta1-href">
              <Input id="cta1-href" value={hero.primary_cta_href} onChange={(event) => setHero((prev) => ({ ...prev, primary_cta_href: event.target.value }))} />
            </Field>
            <Field label="Secondary link label" htmlFor="cta2-label">
              <Input id="cta2-label" value={hero.secondary_cta_label} onChange={(event) => setHero((prev) => ({ ...prev, secondary_cta_label: event.target.value }))} />
            </Field>
            <Field label="Secondary link href" htmlFor="cta2-href">
              <Input id="cta2-href" value={hero.secondary_cta_href} onChange={(event) => setHero((prev) => ({ ...prev, secondary_cta_href: event.target.value }))} />
            </Field>
          </div>
        </section>

        <section className="mt-6 rounded-md border border-line bg-surface p-5">
          <h2 className="text-h3">Section visibility</h2>
          <p className="text-caption text-muted">Turn a section off and it disappears from the homepage immediately after saving.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { key: 'featured', label: 'Featured this week' },
              { key: 'recommended', label: 'Recommended for you' },
              { key: 'newArrivals', label: 'New arrivals' },
              { key: 'shopSpotlight', label: 'Shop spotlight' },
              { key: 'newsletter', label: 'Newsletter' },
            ].map((section) => (
              <Checkbox
                key={section.key}
                label={section.label}
                checked={visibility[section.key] ?? true}
                onChange={(next) => setVisibility((prev) => ({ ...prev, [section.key]: next }))}
              />
            ))}
          </div>
        </section>
      </ConsoleShell>
    </>
  )
}
