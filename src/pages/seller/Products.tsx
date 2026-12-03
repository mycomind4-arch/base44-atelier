import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import type { ProductView } from '@/types'
import { deleteProduct, duplicateProduct, listSellerProducts, setProductStatus } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDate, stockLabel } from '@/lib/format'
import { cn } from '@/lib/cn'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Badge, Button, EmptyState, ImageFrame, Input, Rating, Select, Skeleton, Tabs } from '@/components/ui/primitives'
import { ConfirmDialog } from '@/components/ui/overlays'
import { SELLER_NAV } from './nav'

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
]

export default function SellerProducts() {
  const { profile } = useAuth()
  const { format } = useCurrency()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [pendingDelete, setPendingDelete] = useState<ProductView | null>(null)
  const [busy, setBusy] = useState(false)
  const [highlight, setHighlight] = useState<string | null>(null)

  const { data, loading, reload } = useAsync(
    () => (profile ? listSellerProducts(profile.id, { status, q: query, sort }) : Promise.resolve([])),
    [profile?.id, status, query, sort],
  )

  const counts = useMemo(() => {
    const all = data ?? []
    return {
      all: all.length,
      active: all.filter((p) => p.status === 'active').length,
      draft: all.filter((p) => p.status === 'draft').length,
      archived: all.filter((p) => p.status === 'archived').length,
    }
  }, [data])

  const act = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true)
    try {
      await fn()
      toast(message)
      reload()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'That did not work.', { variant: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Seo title="Your products" description="Manage your listings, stock and status." />
      <ConsoleShell title="Seller console" nav={SELLER_NAV}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Products</p>
            <h1 className="mt-1.5 text-h2">Your listings</h1>
          </div>
          <Link to="/seller/products/new"><Button size="sm"><Plus size={14} /> New listing</Button></Link>
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <Tabs value={status} onChange={setStatus} tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.value as keyof typeof counts] }))} className="flex-1" />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search your listings"
              aria-label="Search your listings"
              className="pl-9"
            />
          </div>
          <Select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort" className="w-44">
            <option value="newest">Recently updated</option>
            <option value="price">Price, high to low</option>
            <option value="stock">Lowest stock</option>
          </Select>
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-md" />)}</div>
          ) : !data?.length ? (
            <EmptyState
              title={status === 'all' ? 'No listings yet' : `No ${status} listings`}
              description="Publish a listing with photographs, condition and stock and it appears on the storefront immediately."
              action={<Link to="/seller/products/new"><Button>Create a listing</Button></Link>}
            />
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-hidden rounded-md border border-line bg-surface lg:block">
                <table className="w-full text-left text-small">
                  <thead className="border-b border-line bg-surface-2 text-caption uppercase tracking-[0.06em] text-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Listing</th>
                      <th className="px-4 py-2.5 font-medium">Category</th>
                      <th className="px-4 py-2.5 font-medium">Price</th>
                      <th className="px-4 py-2.5 font-medium">Stock</th>
                      <th className="px-4 py-2.5 font-medium">Rating</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium">Updated</th>
                      <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.map((product) => (
                      <tr key={product.id} className={cn('transition-colors hover:bg-surface-2/60', highlight === product.id && 'bg-accent/5')}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 shrink-0"><ImageFrame src={product.images[0]} alt="" ratio="aspect-square" /></div>
                            <Link to={`/seller/products/${product.id}/edit`} className="clamp-1 max-w-64 font-medium hover:text-accent">{product.title}</Link>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted">{product.category.name}</td>
                        <td className="px-4 py-3">{format(product.price_cents)}</td>
                        <td className={cn('px-4 py-3', product.stock <= 2 && 'text-danger')}>{product.stock}</td>
                        <td className="px-4 py-3"><Rating value={product.rating_avg} count={product.review_count} size={12} /></td>
                        <td className="px-4 py-3">
                          <Badge tone={product.status === 'active' ? 'success' : product.status === 'draft' ? 'olive' : 'outline'}>{product.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-caption text-muted">{formatDate(product.updated_at)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" onClick={() => navigate(`/seller/products/${product.id}/edit`)} aria-label={`Edit ${product.title}`} className="rounded-sm p-1.5 text-muted hover:text-ink"><Pencil size={14} /></button>
                            <button type="button" onClick={() => act(async () => { const copy = await duplicateProduct(product.id); setHighlight(copy.id) }, 'Listing duplicated as a draft.')} aria-label={`Duplicate ${product.title}`} className="rounded-sm p-1.5 text-muted hover:text-ink"><Copy size={14} /></button>
                            <button
                              type="button"
                              onClick={() => act(() => setProductStatus(product.id, product.status === 'active' ? 'archived' : 'active'), product.status === 'active' ? 'Listing archived.' : 'Listing published.')}
                              className="rounded-sm px-1.5 py-1 text-caption text-muted hover:text-ink"
                            >
                              {product.status === 'active' ? 'Archive' : 'Activate'}
                            </button>
                            <button type="button" onClick={() => setPendingDelete(product)} aria-label={`Delete ${product.title}`} className="rounded-sm p-1.5 text-muted hover:text-danger"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <ul className="space-y-3 lg:hidden">
                {data.map((product) => (
                  <li key={product.id} className="rounded-md border border-line bg-surface p-4">
                    <div className="flex gap-3">
                      <div className="w-16 shrink-0"><ImageFrame src={product.images[0]} alt="" ratio="aspect-square" /></div>
                      <div className="min-w-0 flex-1">
                        <Link to={`/seller/products/${product.id}/edit`} className="clamp-2 text-small font-medium">{product.title}</Link>
                        <p className="mt-1 text-caption text-muted">{product.category.name} · {format(product.price_cents)}</p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <Badge tone={product.status === 'active' ? 'success' : product.status === 'draft' ? 'olive' : 'outline'}>{product.status}</Badge>
                          <span className={cn('text-caption', product.stock <= 2 ? 'text-danger' : 'text-muted')}>{stockLabel(product.stock)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" variant="secondary" onClick={() => navigate(`/seller/products/${product.id}/edit`)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => act(() => duplicateProduct(product.id), 'Listing duplicated as a draft.')}>Duplicate</Button>
                      <Button size="sm" variant="ghost" onClick={() => act(() => setProductStatus(product.id, product.status === 'active' ? 'archived' : 'active'), 'Status updated.')}>
                        {product.status === 'active' ? 'Archive' : 'Activate'}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => setPendingDelete(product)}>Delete</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </ConsoleShell>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return
          await act(() => deleteProduct(pendingDelete.id), 'Listing deleted.')
          setPendingDelete(null)
        }}
        title="Delete this listing?"
        description="Past orders keep their own snapshot of the title, image and price, so order history is unaffected."
        confirmLabel="Delete listing"
        destructive
        loading={busy}
      >
        <p className="text-small text-muted">{pendingDelete?.title}</p>
      </ConfirmDialog>
    </>
  )
}
