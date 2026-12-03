import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Clock, MapPin, Pencil, Store } from 'lucide-react'
import { getShopBySlug, getShopReviews, listShops } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { formatDate } from '@/lib/format'
import { Seo } from '@/components/layout/Seo'
import { Button, EmptyState, Rating, Skeleton, Tabs } from '@/components/ui/primitives'
import { BrowseView } from '@/components/product/BrowseView'
import { ReviewList } from '@/components/product/ReviewList'

export default function ShopPage() {
  const { slug = '' } = useParams()
  const { profile } = useAuth()
  const [tab, setTab] = useState('listings')
  const shopState = useAsync(() => getShopBySlug(slug), [slug])
  const shopsState = useAsync(() => listShops(), [])
  const shop = shopState.data
  const reviewsState = useAsync(() => (shop ? getShopReviews(shop.id) : Promise.resolve([])), [shop?.id])

  if (shopState.loading) {
    return (
      <div className="container-page py-10">
        <Skeleton className="h-48 w-full rounded-md" />
        <Skeleton className="mt-6 h-8 w-64" />
      </div>
    )
  }

  if (!shop) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="That shop is not here"
          description="The shop may have closed, or the link may be wrong. The directory lists every open shop."
          action={<Link to="/shops"><Button>Shop directory</Button></Link>}
          secondary={<Link to="/browse"><Button variant="secondary">Browse listings</Button></Link>}
        />
      </div>
    )
  }

  const meta = shopsState.data?.find((entry) => entry.id === shop.id)
  const isOwner = profile?.id === shop.owner_id
  const reviews = reviewsState.data ?? []

  return (
    <>
      <Seo title={shop.name} description={shop.tagline} image={shop.banner_url} />

      <section className="relative border-b border-line">
        <div className="absolute inset-0">
          {shop.banner_url ? (
            <img src={shop.banner_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-surface-2" />
          )}
          <div className="absolute inset-0 bg-ink/55" aria-hidden />
        </div>
        <div className="container-page relative py-12 sm:py-16">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-start gap-4">
              <span
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm text-[20px] font-semibold text-white shadow-lift"
                style={{ backgroundColor: shop.accent_color }}
                aria-hidden
              >
                {shop.name.slice(0, 1)}
              </span>
              <div>
                <p className="eyebrow text-[#F8F3EA]/70">Shop</p>
                <h1 className="mt-1 text-h1 text-[#F8F3EA]">{shop.name}</h1>
                <p className="mt-1 max-w-xl text-small text-[#F8F3EA]/80">{shop.tagline}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-[#F8F3EA]/75">
                  <span className="inline-flex items-center gap-1.5"><MapPin size={12} /> {shop.location}</span>
                  <span className="inline-flex items-center gap-1.5"><Store size={12} /> {meta?.listing_count ?? 0} listings</span>
                  <span className="inline-flex items-center gap-1.5"><Clock size={12} /> Member since {formatDate(shop.created_at)}</span>
                  {meta && meta.rating_avg > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-[#F8F3EA]"><Rating value={meta.rating_avg} size={12} showValue /></span>
                  )}
                </div>
              </div>
            </div>
            {isOwner && (
              <Link to="/seller/shop">
                <Button variant="secondary" className="border-[#F8F3EA]/40 text-[#F8F3EA] hover:bg-[#F8F3EA]/10">
                  <Pencil size={14} /> Edit shop
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="container-page py-8">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'listings', label: 'Listings', count: meta?.listing_count },
            { value: 'about', label: 'About' },
            { value: 'reviews', label: 'Reviews', count: reviews.length },
          ]}
        />

        <div className="mt-8">
          {tab === 'listings' && (
            <BrowseView mode="shop" embedded fixedShopSlug={shop.slug} showShopFilter={false} />
          )}

          {tab === 'about' && (
            <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
              <div>
                <h2 className="text-h3">About the shop</h2>
                <div className="prose-atelier mt-4">
                  {shop.description.split('\n').filter(Boolean).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <div className="rounded-md border border-line bg-surface p-5">
                  <p className="eyebrow">Dispatch</p>
                  <p className="mt-1.5 text-small">{shop.dispatch_window}</p>
                </div>
                <div className="rounded-md border border-line bg-surface p-5">
                  <p className="eyebrow">Returns</p>
                  <p className="mt-1.5 text-small">{shop.returns_policy}</p>
                </div>
                <div className="rounded-md border border-line bg-surface p-5">
                  <p className="eyebrow">Location</p>
                  <p className="mt-1.5 text-small">{shop.location}</p>
                </div>
              </div>
            </div>
          )}

          {tab === 'reviews' && (
            <div>
              <h2 className="text-h3">Reviews across the shop</h2>
              <div className="mt-6">
                {reviewsState.loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-24 rounded-md" />)}
                  </div>
                ) : (
                  <ReviewList reviews={reviews} showProduct />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
