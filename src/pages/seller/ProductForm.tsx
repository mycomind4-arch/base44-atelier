import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { GripVertical, ImagePlus, Lock, X } from 'lucide-react'
import type { Condition } from '@/types'
import { getSellerProduct, getShopForOwner, listCategories, saveProduct } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { cn } from '@/lib/cn'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Badge, Button, EmptyState, Field, ImageFrame, Input, Select, Textarea } from '@/components/ui/primitives'
import { SELLER_NAV } from './nav'

const SAMPLE_IMAGES = [
  '/img/p1.webp', '/img/p2.webp', '/img/p3.webp', '/img/p4.webp', '/img/p5.webp', '/img/p6.webp',
  '/img/p7.webp', '/img/p8.webp', '/img/p9.webp', '/img/p10.webp', '/img/p11.webp', '/img/p12.webp',
  '/img/p13.webp', '/img/p14.webp', '/img/p15.webp', '/img/p16.webp', '/img/p17.webp', '/img/p18.webp',
  '/img/p19.webp', '/img/p20.webp',
]

const CONDITIONS: Condition[] = ['mint', 'excellent', 'good', 'fair']

export default function ProductForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { toast } = useToast()

  const shopState = useAsync(() => getShopForOwner(), [profile?.id])
  const categories = useAsync(() => listCategories(), [])
  const existing = useAsync(() => (id ? getSellerProduct(id) : Promise.resolve(null)), [id])

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    compare_at: '',
    category_id: '',
    tags: [] as string[],
    tagInput: '',
    brand: '',
    condition: 'excellent' as Condition,
    year: '',
    accessories: '',
    stock: '1',
    images: [] as string[],
    imageInput: '',
    status: 'draft' as 'draft' | 'active',
    free_shipping: false,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<'draft' | 'publish' | null>(null)
  const [loaded, setLoaded] = useState(!editing)
  const dragIndex = useRef<number | null>(null)

  useEffect(() => {
    if (!editing || !existing.data || loaded) return
    const product = existing.data
    setForm({
      title: product.title,
      description: product.description,
      price: (product.price_cents / 100).toFixed(2),
      compare_at: product.compare_at_price_cents ? (product.compare_at_price_cents / 100).toFixed(2) : '',
      category_id: product.category_id,
      tags: product.tags,
      tagInput: '',
      brand: product.brand ?? '',
      condition: product.condition,
      year: product.year_estimate ? String(product.year_estimate) : '',
      accessories: product.included_accessories ?? '',
      stock: String(product.stock),
      images: product.images,
      imageInput: '',
      status: product.status === 'archived' ? 'draft' : product.status,
      free_shipping: product.free_shipping,
    })
    setLoaded(true)
  }, [editing, existing.data, loaded])

  useEffect(() => {
    if (categories.data?.length && !form.category_id) {
      setForm((prev) => ({ ...prev, category_id: categories.data![0].id }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories.data])

  const allTags = useMemo(() => {
    const set = new Set<string>()
    // Suggestions come from the catalog tags already in use.
    categories.data?.forEach(() => undefined)
    return [...set]
  }, [categories.data])

  const suggestions = useMemo(() => {
    const pool = [
      'rangefinder', 'slr', 'medium format', '35mm', '6x6', '6x7', 'prime', '50mm', 'portrait', 'wide',
      'antique', 'brass', 'large format', 'monitor', 'audio', 'mixer', 'lighting', 'tripod', 'film',
      'chemistry', 'darkroom', 'developing', 'enlarger', 'collector', 'studio', 'mechanical',
    ]
    const term = form.tagInput.trim().toLowerCase()
    return pool
      .filter((tag) => !form.tags.includes(tag) && (!term || tag.includes(term)))
      .slice(0, 6)
  }, [form.tagInput, form.tags])

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key as string]) setErrors((prev) => ({ ...prev, [key as string]: '' }))
  }

  const addTag = (tag: string) => {
    const clean = tag.trim().toLowerCase().slice(0, 24)
    if (!clean || form.tags.includes(clean) || form.tags.length >= 8) return
    setForm((prev) => ({ ...prev, tags: [...prev.tags, clean], tagInput: '' }))
  }

  const addImage = (url: string) => {
    const clean = url.trim()
    if (!clean || form.images.includes(clean) || form.images.length >= 6) return
    setForm((prev) => ({ ...prev, images: [...prev.images, clean], imageInput: '' }))
  }

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= form.images.length) return
    setForm((prev) => {
      const next = [...prev.images]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return { ...prev, images: next }
    })
  }

  const validate = (status: 'draft' | 'active') => {
    const next: Record<string, string> = {}
    if (form.title.trim().length < 3 || form.title.trim().length > 100) next.title = 'Title must be 3–100 characters.'
    const price = Number(form.price)
    if (!Number.isFinite(price) || price <= 0) next.price = 'Enter a price greater than zero.'
    if (form.compare_at) {
      const compare = Number(form.compare_at)
      if (!Number.isFinite(compare) || compare <= price) next.compare_at = 'Compare-at price must be higher than the price.'
    }
    if (!form.category_id) next.category_id = 'Choose a category.'
    if (!form.description.trim()) next.description = 'Add a description so buyers know what they are getting.'
    const stock = Number(form.stock)
    if (!Number.isInteger(stock) || stock < 0) next.stock = 'Stock must be a whole number, zero or more.'
    if (form.year) {
      const year = Number(form.year)
      if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear()) next.year = 'Enter a year between 1900 and now.'
    }
    if (status === 'active' && form.images.length === 0) next.images = 'Add at least one image to publish.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (status: 'draft' | 'active') => {
    if (!shopState.data) return
    if (!validate(status)) {
      toast('Some fields need attention before saving.', { variant: 'error' })
      return
    }
    setSaving(status === 'active' ? 'publish' : 'draft')
    try {
      await saveProduct({
        id,
        shop_id: shopState.data.id,
        title: form.title.trim(),
        description: form.description.trim(),
        price_cents: Math.round(Number(form.price) * 100),
        compare_at_price_cents: form.compare_at ? Math.round(Number(form.compare_at) * 100) : null,
        category_id: form.category_id,
        tags: form.tags,
        brand: form.brand.trim() || null,
        condition: form.condition,
        year_estimate: form.year ? Number(form.year) : null,
        included_accessories: form.accessories.trim() || null,
        stock: Number(form.stock),
        images: form.images,
        status,
        free_shipping: form.free_shipping,
      })
      toast(status === 'active' ? 'Listing published.' : 'Draft saved.')
      navigate('/seller/products')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save the listing.', { variant: 'error' })
    } finally {
      setSaving(null)
    }
  }

  if (editing && existing.error) {
    return (
      <ConsoleShell title="Seller console" nav={SELLER_NAV}>
        <EmptyState
          icon={<Lock size={20} strokeWidth={1.5} />}
          title="That listing belongs to another seller"
          description="You can only edit listings that belong to your own shop."
          action={<Link to="/seller/products"><Button>Back to your products</Button></Link>}
        />
      </ConsoleShell>
    )
  }

  if (!shopState.loading && !shopState.data) {
    return (
      <ConsoleShell title="Seller console" nav={SELLER_NAV}>
        <EmptyState
          title="Open a shop first"
          description="Listings belong to a shop, so you need one before you can publish."
          action={<Link to="/sell"><Button>Open a shop</Button></Link>}
        />
      </ConsoleShell>
    )
  }

  return (
    <>
      <Seo title={editing ? 'Edit listing' : 'New listing'} description="Create or edit a marketplace listing." />
      <ConsoleShell title="Seller console" nav={SELLER_NAV}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to="/seller/products" className="text-caption text-muted hover:text-ink">← Products</Link>
            <h1 className="mt-2 text-h2">{editing ? 'Edit listing' : 'New listing'}</h1>
          </div>
          <Badge tone="outline">{form.status}</Badge>
        </div>

        <div className="mt-6 space-y-6 pb-28">
          <section className="rounded-md border border-line bg-surface p-5">
            <h2 className="text-h3">The item</h2>
            <div className="mt-4 space-y-4">
              <Field label="Title" htmlFor="p-title" required error={errors.title} hint={`${form.title.length}/100`}>
                <Input
                  id="p-title"
                  maxLength={100}
                  value={form.title}
                  invalid={Boolean(errors.title)}
                  onChange={(event) => set('title', event.target.value)}
                  placeholder="Halden M3 Rangefinder Body, 1955"
                />
              </Field>
              <Field
                label="Description"
                htmlFor="p-description"
                required
                error={errors.description}
                hint="Blank line for a new paragraph. Start a line with “- ” for a bullet."
              >
                <Textarea
                  id="p-description"
                  value={form.description}
                  invalid={Boolean(errors.description)}
                  onChange={(event) => set('description', event.target.value)}
                  className="min-h-40"
                  placeholder="Condition, what you serviced, what is included, and anything a buyer should know."
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Price (USD)" htmlFor="p-price" required error={errors.price}>
                  <Input
                    id="p-price"
                    inputMode="decimal"
                    value={form.price}
                    invalid={Boolean(errors.price)}
                    onChange={(event) => set('price', event.target.value.replace(/[^\d.]/g, ''))}
                    placeholder="1850.00"
                  />
                </Field>
                <Field label="Compare-at price" htmlFor="p-compare" error={errors.compare_at} hint="Optional, must be higher than the price.">
                  <Input
                    id="p-compare"
                    inputMode="decimal"
                    value={form.compare_at}
                    invalid={Boolean(errors.compare_at)}
                    onChange={(event) => set('compare_at', event.target.value.replace(/[^\d.]/g, ''))}
                    placeholder="2100.00"
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category" htmlFor="p-category" required error={errors.category_id}>
                  <Select id="p-category" value={form.category_id} onChange={(event) => set('category_id', event.target.value)}>
                    {categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </Select>
                </Field>
                <Field label="Condition" htmlFor="p-condition" required>
                  <Select id="p-condition" value={form.condition} onChange={(event) => set('condition', event.target.value as Condition)}>
                    {CONDITIONS.map((condition) => (
                      <option key={condition} value={condition}>{condition.charAt(0).toUpperCase() + condition.slice(1)}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Brand" htmlFor="p-brand">
                  <Input id="p-brand" value={form.brand} onChange={(event) => set('brand', event.target.value)} placeholder="Halden" />
                </Field>
                <Field label="Year estimate" htmlFor="p-year" error={errors.year} hint="Optional. 1900 to the current year.">
                  <Input
                    id="p-year"
                    inputMode="numeric"
                    value={form.year}
                    invalid={Boolean(errors.year)}
                    onChange={(event) => set('year', event.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1955"
                  />
                </Field>
              </div>
              <Field label="Included accessories" htmlFor="p-accessories" hint="Optional. What is in the box.">
                <Input
                  id="p-accessories"
                  value={form.accessories}
                  onChange={(event) => set('accessories', event.target.value)}
                  placeholder="Leather half case, body cap, bench notes"
                />
              </Field>

              <div>
                <p className="field-label">Tags <span className="text-muted">({form.tags.length}/8)</span></p>
                <div className="flex flex-wrap gap-1.5">
                  {form.tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 rounded-pill border border-accent/40 bg-accent/10 px-2.5 py-1 text-caption text-accent">
                      {tag}
                      <button type="button" onClick={() => set('tags', form.tags.filter((entry) => entry !== tag))} aria-label={`Remove tag ${tag}`}>
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={form.tagInput}
                    onChange={(event) => set('tagInput', event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ',') {
                        event.preventDefault()
                        addTag(form.tagInput)
                      }
                    }}
                    placeholder="Add a tag and press Enter"
                    aria-label="Add a tag"
                    disabled={form.tags.length >= 8}
                  />
                  <Button variant="secondary" onClick={() => addTag(form.tagInput)} disabled={form.tags.length >= 8}>Add</Button>
                </div>
                {suggestions.length > 0 && form.tags.length < 8 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {suggestions.map((tag) => (
                      <button key={tag} type="button" onClick={() => addTag(tag)} className="rounded-pill border border-line px-2 py-0.5 text-caption text-muted hover:border-ink/30 hover:text-ink">
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-md border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-h3">Images</h2>
              <p className="text-caption text-muted">{form.images.length}/6 · first image is the cover</p>
            </div>
            {errors.images && <p className="field-error">{errors.images}</p>}
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {form.images.map((src, index) => (
                <li
                  key={`${src}-${index}`}
                  draggable
                  onDragStart={() => { dragIndex.current = index }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (dragIndex.current !== null) moveImage(dragIndex.current, index)
                    dragIndex.current = null
                  }}
                  className="group relative"
                >
                  <ImageFrame src={src} alt={`Listing image ${index + 1}`} ratio="aspect-[4/5]" />
                  {index === 0 && <Badge tone="accent" className="absolute left-1.5 top-1.5">Cover</Badge>}
                  <div className="absolute inset-x-1 bottom-1 flex items-center justify-between">
                    <button type="button" onClick={() => moveImage(index, index - 1)} aria-label="Move image earlier" className="rounded-sm bg-surface/90 px-1 text-caption">←</button>
                    <span className="rounded-sm bg-surface/90 p-0.5 text-muted"><GripVertical size={12} /></span>
                    <button type="button" onClick={() => moveImage(index, index + 1)} aria-label="Move image later" className="rounded-sm bg-surface/90 px-1 text-caption">→</button>
                  </div>
                  <button
                    type="button"
                    onClick={() => set('images', form.images.filter((_, i) => i !== index))}
                    aria-label={`Remove image ${index + 1}`}
                    className="absolute right-1.5 top-1.5 rounded-sm bg-surface/90 p-1 text-muted hover:text-danger"
                  >
                    <X size={12} />
                  </button>
                </li>
              ))}
              {form.images.length < 6 && (
                <li className="flex aspect-[4/5] items-center justify-center rounded-md border border-dashed border-line text-muted">
                  <ImagePlus size={18} strokeWidth={1.25} />
                </li>
              )}
            </ul>
            <div className="mt-3 flex gap-2">
              <Input
                value={form.imageInput}
                onChange={(event) => set('imageInput', event.target.value)}
                placeholder="Paste an image URL"
                aria-label="Image URL"
                disabled={form.images.length >= 6}
              />
              <Button variant="secondary" onClick={() => addImage(form.imageInput)} disabled={form.images.length >= 6}>Add</Button>
            </div>
            <p className="field-hint">Or pick from the sample library:</p>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
              {SAMPLE_IMAGES.filter((src) => !form.images.includes(src)).slice(0, 12).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => addImage(src)}
                  className="w-12 shrink-0 overflow-hidden rounded-sm border border-line opacity-80 transition-opacity hover:opacity-100"
                  aria-label={`Add sample image ${src}`}
                >
                  <ImageFrame src={src} alt="" ratio="aspect-square" rounded="rounded-none" />
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-md border border-line bg-surface p-5">
            <h2 className="text-h3">Inventory &amp; shipping</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Stock quantity" htmlFor="p-stock" required error={errors.stock}>
                <Input
                  id="p-stock"
                  inputMode="numeric"
                  value={form.stock}
                  invalid={Boolean(errors.stock)}
                  onChange={(event) => set('stock', event.target.value.replace(/\D/g, '').slice(0, 3))}
                />
              </Field>
              <div className="flex items-end">
                <label className="flex items-center gap-2.5 pb-3 text-small">
                  <input type="checkbox" checked={form.free_shipping} onChange={(event) => set('free_shipping', event.target.checked)} className="h-4 w-4 accent-accent" />
                  Offer free shipping on this item
                </label>
              </div>
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <p className="text-caption text-muted">
            {form.status === 'active' ? 'This listing is live.' : 'Drafts are only visible to you.'}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => submit('draft')} loading={saving === 'draft'}>
              {editing ? 'Save as draft' : 'Save draft'}
            </Button>
            <Button onClick={() => submit('active')} loading={saving === 'publish'}>
              {editing ? 'Save changes' : 'Publish listing'}
            </Button>
          </div>
        </div>
      </ConsoleShell>
    </>
  )
}
