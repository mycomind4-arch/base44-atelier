import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LayoutGrid, List, SearchX, SlidersHorizontal, X } from 'lucide-react'
import type { BrowseFilters, Condition, SortKey } from '@/types'
import { browseProducts } from '@/lib/api'
import { useAsync, useMediaQuery } from '@/lib/hooks'
import { cn } from '@/lib/cn'
import { pluralize } from '@/lib/format'
import { Button, EmptyState, Select, Skeleton } from '@/components/ui/primitives'
import { Drawer } from '@/components/ui/overlays'
import { ProductCard } from './ProductCard'
import { FiltersPanel, activeFilterChips, type Facets } from './FiltersPanel'

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'reviews', label: 'Most reviewed' },
]

export function parseFilters(params: URLSearchParams): BrowseFilters {
  const list = (key: string) => {
    const value = params.get(key)
    return value ? value.split(',').filter(Boolean) : undefined
  }
  const number = (key: string) => {
    const value = params.get(key)
    const parsed = value ? Number(value) : NaN
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return {
    q: params.get('q') ?? undefined,
    category: list('category'),
    condition: list('condition') as Condition[] | undefined,
    minPrice: number('min'),
    maxPrice: number('max'),
    rating: number('rating'),
    shop: list('shop'),
    tags: list('tags'),
    inStock: params.get('stock') === '1' || undefined,
    onSale: params.get('sale') === '1' || undefined,
    sort: (params.get('sort') as SortKey) ?? 'featured',
    page: number('page') ?? 1,
  }
}

function serialize(filters: BrowseFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.category?.length) params.set('category', filters.category.join(','))
  if (filters.condition?.length) params.set('condition', filters.condition.join(','))
  if (typeof filters.minPrice === 'number') params.set('min', String(filters.minPrice))
  if (typeof filters.maxPrice === 'number') params.set('max', String(filters.maxPrice))
  if (filters.rating) params.set('rating', String(filters.rating))
  if (filters.shop?.length) params.set('shop', filters.shop.join(','))
  if (filters.tags?.length) params.set('tags', filters.tags.join(','))
  if (filters.inStock) params.set('stock', '1')
  if (filters.onSale) params.set('sale', '1')
  if (filters.sort && filters.sort !== 'featured') params.set('sort', filters.sort)
  if (filters.page && filters.page > 1) params.set('page', String(filters.page))
  return params
}

interface Props {
  mode?: 'browse' | 'search' | 'shop'
  heading?: string
  description?: string
  fixedShopSlug?: string
  embedded?: boolean
  showShopFilter?: boolean
  showCategoryFilter?: boolean
}

export function BrowseView({
  mode = 'browse', heading, description, fixedShopSlug, embedded, showShopFilter = true, showCategoryFilter = true,
}: Props) {
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<'grid' | 'list'>(() => {
    const stored = sessionStorage.getItem('atelier.view')
    return stored === 'list' ? 'list' : 'grid'
  })
  const [sheetOpen, setSheetOpen] = useState(false)
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const filters = useMemo(() => parseFilters(params), [params])

  useEffect(() => {
    sessionStorage.setItem('atelier.view', view)
  }, [view])

  const result = useAsync(
    () => browseProducts({ ...filters, shop: fixedShopSlug ? [fixedShopSlug] : filters.shop }),
    [params.toString(), fixedShopSlug],
  )

  const facets: Facets = {
    priceBounds: result.data?.priceBounds ?? { min: 0, max: 2500 },
    categoryCounts: result.data?.categoryCounts ?? [],
    shopCounts: result.data?.shopCounts ?? [],
    tagCounts: result.data?.tagCounts ?? [],
  }

  const apply = (patch: Partial<BrowseFilters>) => {
    const next = { ...filters, ...patch }
    if (!('page' in patch)) next.page = 1
    setParams(serialize(next), { replace: false })
  }

  const clearAll = () => {
    setParams(filters.q ? new URLSearchParams({ q: filters.q }) : new URLSearchParams(), { replace: false })
  }

  const chips = activeFilterChips(filters, facets)
  const isEmpty = !result.loading && (result.data?.total ?? 0) === 0
  const suggested = (result.data?.categoryCounts ?? []).filter((c) => c.count > 0).slice(0, 3)

  const filterBody = (
    <FiltersPanel
      facets={facets}
      value={filters}
      onChange={apply}
      onClear={clearAll}
      showCategory={showCategoryFilter}
      showShop={showShopFilter && !fixedShopSlug}
    />
  )

  return (
    <div className={embedded ? '' : 'container-page py-8 sm:py-12'}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {!embedded && <p className="eyebrow">{mode === 'search' ? 'Search' : 'Browse'}</p>}
          {heading && (
            embedded
              ? <h2 className="text-h2 text-balance">{heading}</h2>
              : <h1 className="mt-1.5 text-h1 text-balance">{heading ?? 'The collection'}</h1>
          )}
          {description && <p className="mt-2 max-w-2xl text-small text-muted">{description}</p>}
        </div>
        <p className="text-small text-muted" aria-live="polite">
          {result.loading ? 'Loading listings…' : pluralize(result.data?.total ?? 0, 'listing')}
        </p>
      </div>

      <div className="mt-8 flex gap-10">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24">{filterBody}</div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setSheetOpen(true)}>
                <SlidersHorizontal size={14} /> Filters{chips.length ? ` (${chips.length})` : ''}
              </Button>
              {chips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => apply(chip.clear)}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface-2 px-2.5 py-1 text-caption text-ink transition-colors hover:border-ink/30"
                >
                  {chip.label}
                  <X size={11} />
                </button>
              ))}
              {chips.length > 1 && (
                <button type="button" onClick={clearAll} className="text-caption text-accent underline underline-offset-4">
                  Clear all
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="sr-only">Sort listings</label>
              <Select
                id="sort-select"
                value={filters.sort ?? 'featured'}
                onChange={(event) => apply({ sort: event.target.value as SortKey })}
                className="h-9 w-44 text-small"
              >
                {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select>
              <div className="hidden items-center rounded-sm border border-line sm:flex" role="group" aria-label="View">
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  aria-label="Grid view"
                  aria-pressed={view === 'grid'}
                  className={cn('flex h-9 w-9 items-center justify-center rounded-l-sm transition-colors', view === 'grid' ? 'bg-ink text-bg' : 'text-muted hover:text-ink')}
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  aria-label="List view"
                  aria-pressed={view === 'list'}
                  className={cn('flex h-9 w-9 items-center justify-center rounded-r-sm transition-colors', view === 'list' ? 'bg-ink text-bg' : 'text-muted hover:text-ink')}
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          {result.error ? (
            <div className="mt-8">
              <EmptyState
                title="We could not load these listings"
                description={result.error}
                action={<Button onClick={result.reload}>Try again</Button>}
              />
            </div>
          ) : result.loading ? (
            <div className={cn('mt-6', view === 'grid' ? 'grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-3')}>
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex flex-col gap-3">
                  <Skeleton className={view === 'grid' ? 'aspect-[4/5] rounded-md' : 'h-32 rounded-md'} />
                  {view === 'grid' && <Skeleton className="h-4 w-2/3" />}
                </div>
              ))}
            </div>
          ) : isEmpty ? (
            <div className="mt-8">
              <EmptyState
                icon={<SearchX size={20} strokeWidth={1.5} />}
                title="No listings match these filters"
                description="Try removing a filter, widening the price range, or starting from a category."
                action={<Button onClick={clearAll}>Clear filters</Button>}
                secondary={suggested.map((category) => (
                  <Link key={category.slug} to={`/browse?category=${category.slug}`}>
                    <Button variant="secondary" size="sm">{category.name}</Button>
                  </Link>
                ))}
              />
            </div>
          ) : (
            <>
              <div
                className={cn(
                  'mt-6',
                  view === 'grid'
                    ? 'grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3'
                    : 'space-y-3',
                )}
              >
                {result.data?.items.map((product) => (
                  <ProductCard key={product.id} product={product} layout={view} query={filters.q} />
                ))}
              </div>

              {result.data && result.data.pageCount > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <Button variant="secondary" size="sm" disabled={result.data.page <= 1} onClick={() => apply({ page: result.data!.page - 1 })}>
                    Previous
                  </Button>
                  {Array.from({ length: result.data.pageCount }).map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => apply({ page: index + 1 })}
                      aria-current={result.data!.page === index + 1 ? 'page' : undefined}
                      className={cn(
                        'h-9 min-w-9 rounded-sm px-2 text-small transition-colors',
                        result.data!.page === index + 1 ? 'bg-ink text-bg' : 'border border-line hover:bg-surface-2',
                      )}
                    >
                      {index + 1}
                    </button>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={result.data.page >= result.data.pageCount}
                    onClick={() => apply({ page: result.data!.page + 1 })}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Drawer
        open={sheetOpen && !isDesktop}
        onClose={() => setSheetOpen(false)}
        title="Filters"
        footer={<Button fullWidth onClick={() => setSheetOpen(false)}>Show {result.data?.total ?? 0} listings</Button>}
      >
        {filterBody}
      </Drawer>
    </div>
  )
}
