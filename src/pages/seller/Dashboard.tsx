import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Package, Plus, Star, TrendingUp, Wallet } from 'lucide-react'
import { getSellerMetrics, getSellerReviews, getShopForOwner } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { formatDate, formatRelative, orderStatusLabel, percentChange } from '@/lib/format'
import { cn } from '@/lib/cn'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Badge, Button, EmptyState, ImageFrame, Rating, Skeleton, StatCard } from '@/components/ui/primitives'
import { RevenueAreaChart } from '@/components/charts/Charts'
import { SELLER_NAV } from './nav'

const PREVIEW_WEEKS = [820, 1240, 640, 1580, 1120, 1960, 1440, 2180, 1720, 2340, 1980, 2610]

export default function SellerDashboard() {
  const { profile } = useAuth()
  const { format } = useCurrency()
  const [weeks, setWeeks] = useState<4 | 8 | 12>(8)
  const [preview, setPreview] = useState(false)

  const shopState = useAsync(() => getShopForOwner(), [profile?.id])
  const metrics = useAsync(
    () => (profile ? getSellerMetrics(profile.id, weeks) : Promise.resolve(null)),
    [profile?.id, weeks],
  )
  const reviewsState = useAsync(
    () => (profile ? getSellerReviews(profile.id) : Promise.resolve([])),
    [profile?.id],
  )

  const shop = shopState.data
  const data = metrics.data
  const realOrderCount = data?.order_count ?? 0
  const showPreviewSwitch = realOrderCount < 3

  const weekly = preview && data
    ? PREVIEW_WEEKS.slice(-weeks).map((value, index) => ({ label: `W${index + 1}`, revenue: value }))
    : data?.weekly ?? []
  const rangeTotal = weekly.reduce((sum, entry) => sum + entry.revenue, 0)

  const statCards = [
    {
      label: 'Total revenue',
      value: format(preview ? rangeTotal * 100 : data?.revenue_cents ?? 0),
      caption: percentChange(data?.revenue_cents ?? 0, data?.revenue_prev_cents ?? 0),
      trend: (data?.revenue_cents ?? 0) >= (data?.revenue_prev_cents ?? 0) ? ('up' as const) : ('down' as const),
      icon: <Wallet size={15} />,
    },
    {
      label: 'Orders',
      value: preview ? 24 : data?.order_count ?? 0,
      caption: percentChange(data?.order_count ?? 0, data?.order_count_prev ?? 0),
      trend: (data?.order_count ?? 0) >= (data?.order_count_prev ?? 0) ? ('up' as const) : ('down' as const),
      icon: <Package size={15} />,
    },
    {
      label: 'Average rating',
      value: data?.average_rating ? data.average_rating.toFixed(1) : '—',
      caption: data?.review_count ? `${data.review_count} reviews across your listings` : 'No reviews yet',
      trend: undefined,
      icon: <Star size={15} />,
    },
    {
      label: 'Active listings',
      value: data?.active_listings ?? 0,
      caption: 'Published and visible on the storefront',
      trend: undefined,
      icon: <TrendingUp size={15} />,
    },
  ]

  if (!shop) {
    return (
      <ConsoleShell title="Seller console" nav={SELLER_NAV}>
        <EmptyState
          title="You do not have a shop yet"
          description="Open a shop to publish listings, take orders and see revenue."
          action={<Link to="/sell"><Button>Open a shop</Button></Link>}
        />
      </ConsoleShell>
    )
  }

  return (
    <>
      <Seo title="Seller dashboard" description={`Revenue, orders and reviews for ${shop.name}.`} />
      <ConsoleShell title="Seller console" subtitle={shop.name} nav={SELLER_NAV} storefrontLink={`/shop/${shop.slug}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Dashboard</p>
            <h1 className="mt-1.5 text-h2">{shop.name}</h1>
            <p className="mt-1 text-small text-muted">{shop.dispatch_window} · {shop.location}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to={`/shop/${shop.slug}`}><Button variant="secondary" size="sm">View storefront <ArrowUpRight size={13} /></Button></Link>
            <Link to="/seller/products/new"><Button size="sm"><Plus size={14} /> New listing</Button></Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.loading
            ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-28 rounded-md" />)
            : statCards.map((card) => (
                <StatCard key={card.label} label={card.label} value={card.value} caption={card.caption} trend={card.trend} icon={card.icon} />
              ))}
        </div>

        <section className="mt-6 rounded-md border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-h3">Revenue</h2>
              <p className="text-caption text-muted">Order value for your items, excluding cancelled orders.</p>
            </div>
            <div className="flex items-center gap-2">
              {showPreviewSwitch && (
                <label className="mr-2 inline-flex items-center gap-2 text-caption text-muted">
                  <span className={cn('rounded-sm px-1.5 py-0.5', preview ? 'bg-accent/15 text-accent' : 'bg-surface-2')}>Preview data</span>
                  <input
                    type="checkbox"
                    checked={preview}
                    onChange={(event) => setPreview(event.target.checked)}
                    className="h-4 w-4 accent-accent"
                    aria-label="Show preview data"
                  />
                </label>
              )}
              <div className="flex rounded-sm border border-line" role="group" aria-label="Range">
                {([4, 8, 12] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setWeeks(option)}
                    aria-pressed={weeks === option}
                    className={cn('h-8 px-2.5 text-caption transition-colors', weeks === option ? 'bg-ink text-bg' : 'text-muted hover:text-ink')}
                  >
                    {option}w
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4">
            {metrics.loading ? (
              <Skeleton className="h-60 w-full rounded-md" />
            ) : rangeTotal === 0 && !preview ? (
              <EmptyState
                title="No revenue yet"
                description="Once an order includes one of your listings it will appear here."
                action={<Link to="/seller/products/new"><Button size="sm">Add your first product</Button></Link>}
              />
            ) : (
              <>
                <RevenueAreaChart data={weekly} />
                <p className="mt-2 text-caption text-muted">
                  Total for the last {weeks} weeks: <span className="text-ink">{format(rangeTotal * 100)}</span>
                  {preview && ' · sample values'}
                </p>
              </>
            )}
          </div>
        </section>

        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <section className="rounded-md border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h2 className="text-h3">Top products</h2>
              <Link to="/seller/products" className="text-caption text-accent underline underline-offset-4">All products</Link>
            </div>
            {metrics.loading ? (
              <div className="p-4"><Skeleton className="h-40 w-full" /></div>
            ) : !data?.top_products.length ? (
              <div className="p-5 text-small text-muted">No units sold yet. Your best sellers will rank here.</div>
            ) : (
              <ul className="divide-y divide-line">
                {data.top_products.map((row) => {
                  const share = data.top_products[0].revenue_cents ? row.revenue_cents / data.top_products[0].revenue_cents : 0
                  return (
                    <li key={row.product.id} className="flex items-center gap-3 px-5 py-3">
                      <div className="w-10 shrink-0"><ImageFrame src={row.product.images[0]} alt="" ratio="aspect-square" /></div>
                      <div className="min-w-0 flex-1">
                        <p className="clamp-1 text-small font-medium">{row.product.title}</p>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-pill bg-surface-2">
                          <div className="h-full rounded-pill bg-accent" style={{ width: `${Math.max(6, share * 100)}%` }} />
                        </div>
                      </div>
                      <div className="text-right text-caption">
                        <p className="text-ink">{format(row.revenue_cents)}</p>
                        <p className="text-muted">{row.units} sold</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="rounded-md border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h2 className="text-h3">Recent orders</h2>
              <Link to="/seller/orders" className="text-caption text-accent underline underline-offset-4">All orders</Link>
            </div>
            {metrics.loading ? (
              <div className="p-4"><Skeleton className="h-40 w-full" /></div>
            ) : !data?.recent_orders.length ? (
              <div className="p-5 text-small text-muted">No orders yet. Publish a listing to get started.</div>
            ) : (
              <ul className="divide-y divide-line">
                {data.recent_orders.map((order) => {
                  const own = order.items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0)
                  return (
                    <li key={order.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div>
                        <p className="text-small font-medium">#{order.order_number}</p>
                        <p className="text-caption text-muted">
                          {order.buyer?.display_name ?? 'Buyer'} · {order.items.length} item{order.items.length === 1 ? '' : 's'} · {formatRelative(order.placed_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge tone={order.status === 'delivered' ? 'success' : order.status === 'cancelled' ? 'danger' : 'olive'}>
                          {orderStatusLabel[order.status]}
                        </Badge>
                        <p className="text-small">{format(own)}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <section className="mt-6 rounded-md border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 className="text-h3">Reviews</h2>
            <Link to="/seller/reviews" className="text-caption text-accent underline underline-offset-4">Reply to reviews</Link>
          </div>
          <div className="p-5">
            {reviewsState.loading ? (
              <Skeleton className="h-24 w-full" />
            ) : !reviewsState.data?.length ? (
              <p className="text-small text-muted">No reviews yet. Buyers can review after a delivered order.</p>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <p className="font-display text-[1.75rem] leading-none">{data?.average_rating.toFixed(1)}</p>
                  <div>
                    <Rating value={data?.average_rating ?? 0} size={14} />
                    <p className="text-caption text-muted">{reviewsState.data.length} reviews</p>
                  </div>
                </div>
                <ul className="mt-4 space-y-3">
                  {reviewsState.data.slice(0, 3).map((review) => (
                    <li key={review.id} className="rounded-sm border border-line px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-small font-medium">{review.title}</p>
                        <Rating value={review.rating} size={12} />
                      </div>
                      <p className="mt-1 clamp-2 text-caption text-muted">{review.body}</p>
                      <p className="mt-1 text-caption text-muted/80">{review.author_name} · {formatDate(review.created_at)}</p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      </ConsoleShell>
    </>
  )
}
