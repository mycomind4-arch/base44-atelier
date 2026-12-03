import { Link } from 'react-router-dom'
import type { Shop } from '@/types'
import { ImageFrame, Rating } from '@/components/ui/primitives'

export function ShopCard({
  shop, listingCount, rating, compact,
}: { shop: Shop & { listing_count?: number; rating_avg?: number }; listingCount?: number; rating?: number; compact?: boolean }) {
  const count = listingCount ?? shop.listing_count ?? 0
  const score = rating ?? shop.rating_avg ?? 0
  return (
    <Link
      to={`/shop/${shop.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-md border border-line bg-surface shadow-card transition-all duration-200 ease-atelier hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="relative">
        <ImageFrame src={shop.banner_url} alt={`${shop.name} storefront`} ratio={compact ? 'aspect-[16/9]' : 'aspect-[16/10]'} rounded="rounded-none" imgClassName="transition-transform duration-500 group-hover:scale-[1.02]" />
        <span
          className="absolute inset-x-0 bottom-0 h-1"
          style={{ backgroundColor: shop.accent_color }}
          aria-hidden
        />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-sm text-[12px] font-semibold text-white"
            style={{ backgroundColor: shop.accent_color }}
            aria-hidden
          >
            {shop.name.slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-small font-medium">{shop.name}</p>
            <p className="truncate text-caption text-muted">{shop.location}</p>
          </div>
        </div>
        <p className="mt-3 text-small text-muted clamp-2">{shop.tagline}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-caption text-muted">{count} listing{count === 1 ? '' : 's'}</span>
          {score > 0 && <Rating value={score} size={12} showValue />}
        </div>
      </div>
    </Link>
  )
}
