import type { BrowseFilters, Condition } from '@/types'
import { cn } from '@/lib/cn'
import { conditionLabel } from '@/lib/format'
import { Checkbox, TagChip } from '@/components/ui/primitives'
import { PriceRange } from '@/components/ui/overlays'

export interface Facets {
  priceBounds: { min: number; max: number }
  categoryCounts: { slug: string; name: string; count: number }[]
  shopCounts: { slug: string; name: string; count: number }[]
  tagCounts: { tag: string; count: number }[]
}

interface Props {
  facets: Facets
  value: BrowseFilters
  onChange: (patch: Partial<BrowseFilters>) => void
  onClear: () => void
  showCategory?: boolean
  showShop?: boolean
}

const CONDITIONS: Condition[] = ['mint', 'excellent', 'good', 'fair']

export function FiltersPanel({ facets, value, onChange, onClear, showCategory = true, showShop = true }: Props) {
  const min = facets.priceBounds.min
  const max = facets.priceBounds.max
  const price: [number, number] = [value.minPrice ?? min, value.maxPrice ?? max]

  const toggleIn = <T,>(list: T[] | undefined, item: T): T[] => {
    const current = list ?? []
    return current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item]
  }

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <p className="eyebrow">Filters</p>
        <button type="button" onClick={onClear} className="text-caption text-accent underline underline-offset-4">
          Clear all
        </button>
      </div>

      {showCategory && (
        <fieldset>
          <legend className="field-label">Category</legend>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onChange({ category: [], page: 1 })}
              className={cn('flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-small transition-colors hover:bg-surface-2',
                !value.category?.length ? 'text-ink' : 'text-muted')}
              aria-pressed={!value.category?.length}
            >
              <span>All categories</span>
            </button>
            {facets.categoryCounts.map((category) => {
              const selected = value.category?.includes(category.slug)
              return (
                <button
                  key={category.slug}
                  type="button"
                  onClick={() => onChange({ category: toggleIn(value.category, category.slug), page: 1 })}
                  aria-pressed={selected}
                  className={cn(
                    'flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-small transition-colors hover:bg-surface-2',
                    selected ? 'bg-surface-2 text-ink' : 'text-muted',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className={cn('h-1.5 w-1.5 rounded-pill', selected ? 'bg-accent' : 'bg-line')} />
                    {category.name}
                  </span>
                  <span className="text-caption text-muted">{category.count}</span>
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="field-label">Price</legend>
        <PriceRange
          min={min}
          max={max}
          value={price}
          onChange={([low, high]) => onChange({ minPrice: low <= min ? undefined : low, maxPrice: high >= max ? undefined : high, page: 1 })}
        />
      </fieldset>

      <fieldset>
        <legend className="field-label">Condition</legend>
        <div className="space-y-2">
          {CONDITIONS.map((condition) => (
            <Checkbox
              key={condition}
              label={conditionLabel[condition]}
              checked={value.condition?.includes(condition) ?? false}
              onChange={() => onChange({ condition: toggleIn(value.condition, condition), page: 1 })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="field-label">Rating</legend>
        <div className="space-y-2">
          {[4, 3, 0].map((threshold) => (
            <label key={threshold} className="flex cursor-pointer items-center gap-2.5 text-small">
              <input
                type="radio"
                name="rating-filter"
                checked={(value.rating ?? 0) === threshold}
                onChange={() => onChange({ rating: threshold || undefined, page: 1 })}
                className="h-4 w-4 accent-accent"
              />
              {threshold ? `${threshold} & up` : 'Any rating'}
            </label>
          ))}
        </div>
      </fieldset>

      {showShop && facets.shopCounts.length > 0 && (
        <fieldset>
          <legend className="field-label">Shop</legend>
          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {facets.shopCounts.map((shop) => (
              <Checkbox
                key={shop.slug}
                label={`${shop.name} (${shop.count})`}
                checked={value.shop?.includes(shop.slug) ?? false}
                onChange={() => onChange({ shop: toggleIn(value.shop, shop.slug), page: 1 })}
              />
            ))}
          </div>
        </fieldset>
      )}

      {facets.tagCounts.length > 0 && (
        <fieldset>
          <legend className="field-label">Tags</legend>
          <div className="flex flex-wrap gap-1.5">
            {facets.tagCounts.map((tag) => (
              <TagChip
                key={tag.tag}
                selected={value.tags?.includes(tag.tag) ?? false}
                onClick={() => onChange({ tags: toggleIn(value.tags, tag.tag), page: 1 })}
              >
                {tag.tag}
              </TagChip>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="field-label">Availability</legend>
        <div className="space-y-2">
          <Checkbox
            label="In stock only"
            checked={Boolean(value.inStock)}
            onChange={(next) => onChange({ inStock: next || undefined, page: 1 })}
          />
          <Checkbox
            label="On sale only"
            checked={Boolean(value.onSale)}
            onChange={(next) => onChange({ onSale: next || undefined, page: 1 })}
          />
        </div>
      </fieldset>
    </div>
  )
}

export function activeFilterChips(value: BrowseFilters, facets: Facets) {
  const chips: { key: string; label: string; clear: Partial<BrowseFilters> }[] = []
  value.category?.forEach((slug) => {
    const name = facets.categoryCounts.find((c) => c.slug === slug)?.name ?? slug
    chips.push({ key: `cat-${slug}`, label: name, clear: { category: value.category!.filter((s) => s !== slug) } })
  })
  value.condition?.forEach((condition) => {
    chips.push({
      key: `cond-${condition}`,
      label: conditionLabel[condition],
      clear: { condition: value.condition!.filter((c) => c !== condition) },
    })
  })
  if (typeof value.minPrice === 'number') {
    chips.push({ key: 'min', label: `From $${value.minPrice}`, clear: { minPrice: undefined } })
  }
  if (typeof value.maxPrice === 'number') {
    chips.push({ key: 'max', label: `Up to $${value.maxPrice}`, clear: { maxPrice: undefined } })
  }
  if (value.rating) chips.push({ key: 'rating', label: `${value.rating}★ & up`, clear: { rating: undefined } })
  value.shop?.forEach((slug) => {
    const name = facets.shopCounts.find((s) => s.slug === slug)?.name ?? slug
    chips.push({ key: `shop-${slug}`, label: name, clear: { shop: value.shop!.filter((s) => s !== slug) } })
  })
  value.tags?.forEach((tag) => {
    chips.push({ key: `tag-${tag}`, label: tag, clear: { tags: value.tags!.filter((t) => t !== tag) } })
  })
  if (value.inStock) chips.push({ key: 'stock', label: 'In stock', clear: { inStock: undefined } })
  if (value.onSale) chips.push({ key: 'sale', label: 'On sale', clear: { onSale: undefined } })
  return chips
}
