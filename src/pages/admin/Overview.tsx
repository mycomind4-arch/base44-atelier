import { Link } from 'react-router-dom'
import { AlertTriangle, Package, ShoppingBag, Store, Users } from 'lucide-react'
import { getAdminStats } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useCurrency } from '@/contexts/CurrencyContext'
import { formatDate, formatRelative, orderStatusLabel, percentChange } from '@/lib/format'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Badge, Button, ImageFrame, Rating, Skeleton, StatCard } from '@/components/ui/primitives'
import { CategoryBars, RevenueAreaChart } from '@/components/charts/Charts'
import { ADMIN_NAV } from '../seller/nav'

export default function AdminOverview() {
  const { format } = useCurrency()
  const { data, loading, error, reload } = useAsync(() => getAdminStats(), [])

  return (
    <>
      <Seo title="Owner overview" description="Marketplace analytics, activity and alerts." />
      <ConsoleShell title="Owner console" nav={ADMIN_NAV}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Overview</p>
            <h1 className="mt-1.5 text-h2">Platform analytics</h1>
            <p className="mt-1 text-small text-muted">Aggregates include demo shops and every seeded order.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/admin/featured"><Button variant="secondary" size="sm">Curation</Button></Link>
            <Link to="/admin/settings"><Button size="sm">Platform settings</Button></Link>
          </div>
        </div>

        {error ? (
          <div className="mt-8 rounded-md border border-danger/40 bg-danger/5 p-5">
            <p className="text-small text-danger">{error}</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={reload}>Try again</Button>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {loading || !data
                ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-md" />)
                : [
                    { label: 'Gross merchandise value', value: format(data.gmv_cents), caption: percentChange(data.gmv_cents, data.gmv_prev_cents), trend: data.gmv_cents >= data.gmv_prev_cents ? ('up' as const) : ('down' as const), icon: <ShoppingBag size={15} /> },
                    { label: 'Orders', value: data.order_count, caption: percentChange(data.order_count, data.order_count_prev), trend: data.order_count >= data.order_count_prev ? ('up' as const) : ('down' as const), icon: <Package size={15} /> },
                    { label: 'Active listings', value: data.active_listings, caption: `${data.listings_prev} in the previous period`, icon: <Store size={15} /> },
                    { label: 'Registered users', value: data.users, caption: `${data.users_prev} in the previous period`, icon: <Users size={15} /> },
                  ].map((card) => (
                    <StatCard key={card.label} label={card.label} value={card.value} caption={card.caption} trend={'trend' in card ? card.trend : undefined} icon={card.icon} />
                  ))}
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
              <section className="rounded-md border border-line bg-surface p-5">
                <h2 className="text-h3">Revenue, last 12 weeks</h2>
                <p className="text-caption text-muted">Order totals excluding cancelled orders.</p>
                <div className="mt-4">
                  {loading || !data ? <Skeleton className="h-56 w-full" /> : <RevenueAreaChart data={data.revenue_trend} height={240} />}
                </div>
              </section>
              <section className="rounded-md border border-line bg-surface p-5">
                <h2 className="text-h3">Orders by category</h2>
                <p className="text-caption text-muted">Distinct orders containing items from each shelf.</p>
                <div className="mt-4">
                  {loading || !data ? <Skeleton className="h-56 w-full" /> : <CategoryBars data={data.orders_by_category} height={240} />}
                </div>
              </section>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
              <section className="rounded-md border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line px-5 py-3">
                  <h2 className="text-h3">Top shops</h2>
                  <Link to="/shops" className="text-caption text-accent underline underline-offset-4">Directory</Link>
                </div>
                {loading || !data ? (
                  <div className="p-4"><Skeleton className="h-40 w-full" /></div>
                ) : (
                  <table className="w-full text-left text-small">
                    <thead className="text-caption uppercase tracking-[0.06em] text-muted">
                      <tr>
                        <th className="px-5 py-2 font-medium">Shop</th>
                        <th className="px-3 py-2 font-medium">Revenue</th>
                        <th className="px-3 py-2 font-medium">Orders</th>
                        <th className="px-5 py-2 font-medium">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {data.top_shops.map((shop) => (
                        <tr key={shop.id}>
                          <td className="px-5 py-2.5"><Link to={`/shop/${shop.slug}`} className="hover:text-accent">{shop.name}</Link></td>
                          <td className="px-3 py-2.5">{format(shop.revenue_cents)}</td>
                          <td className="px-3 py-2.5 text-muted">{shop.orders}</td>
                          <td className="px-5 py-2.5">{shop.rating ? <Rating value={shop.rating} size={12} showValue /> : <span className="text-muted">—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              <section className="rounded-md border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line px-5 py-3">
                  <h2 className="text-h3">Top products</h2>
                  <Link to="/browse" className="text-caption text-accent underline underline-offset-4">Storefront</Link>
                </div>
                {loading || !data ? (
                  <div className="p-4"><Skeleton className="h-40 w-full" /></div>
                ) : (
                  <ul className="divide-y divide-line">
                    {data.top_products.map((row) => (
                      <li key={row.id} className="flex items-center gap-3 px-5 py-2.5">
                        <div className="w-9 shrink-0"><ImageFrame src={row.image} alt="" ratio="aspect-square" /></div>
                        <p className="clamp-1 min-w-0 flex-1 text-small">{row.title}</p>
                        <p className="text-caption text-muted">{row.units} sold</p>
                        <p className="text-small">{format(row.revenue_cents)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_1fr]">
              <section className="rounded-md border border-line bg-surface">
                <h2 className="border-b border-line px-5 py-3 text-h3">Recent activity</h2>
                {loading || !data ? (
                  <div className="p-4"><Skeleton className="h-48 w-full" /></div>
                ) : (
                  <ul className="divide-y divide-line">
                    {data.activity.map((entry) => (
                      <li key={entry.id} className="flex items-start justify-between gap-3 px-5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-small">{entry.label}</p>
                          <p className="clamp-1 text-caption text-muted">{entry.detail}</p>
                        </div>
                        <span className="shrink-0 text-caption text-muted">{formatRelative(entry.at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-md border border-line bg-surface">
                <div className="flex items-center gap-2 border-b border-line px-5 py-3">
                  <AlertTriangle size={15} className="text-danger" />
                  <h2 className="text-h3">Low stock</h2>
                </div>
                {loading || !data ? (
                  <div className="p-4"><Skeleton className="h-32 w-full" /></div>
                ) : data.low_stock.length === 0 ? (
                  <p className="p-5 text-small text-muted">Nothing at two units or fewer.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {data.low_stock.map((row) => (
                      <li key={row.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                        <Link to={`/product/${row.slug}`} className="clamp-1 text-small hover:text-accent">{row.title}</Link>
                        <Badge tone={row.stock === 0 ? 'danger' : 'accent'}>{row.stock === 0 ? 'Sold out' : `${row.stock} left`}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </ConsoleShell>
    </>
  )
}
