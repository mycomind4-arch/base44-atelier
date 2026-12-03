import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Package } from 'lucide-react'
import { getBuyerOrders } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { cn } from '@/lib/cn'
import { formatDate, orderStatusLabel } from '@/lib/format'
import { Seo } from '@/components/layout/Seo'
import { Badge, Button, EmptyState, ImageFrame, Skeleton, Tabs } from '@/components/ui/primitives'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

const statusTone = (status: string) =>
  status === 'delivered' ? 'success' : status === 'cancelled' ? 'danger' : status === 'shipped' ? 'accent' : 'olive'

export default function AccountOrders() {
  const { profile } = useAuth()
  const { format } = useCurrency()
  const [filter, setFilter] = useState('all')
  const { data, loading } = useAsync(() => (profile ? getBuyerOrders(profile.id) : Promise.resolve([])), [profile?.id])

  const orders = (data ?? []).filter((order) => filter === 'all' || order.status === filter)

  return (
    <>
      <Seo title="Your orders" description="Order history and status for your purchases." />
      <div className="container-page py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Account</p>
            <h1 className="mt-1.5 text-h1">Your orders</h1>
          </div>
          <Link to="/account" className="text-small text-muted hover:text-ink">Profile</Link>
        </div>

        <Tabs className="mt-6" value={filter} onChange={setFilter} tabs={FILTERS} />

        <div className="mt-6">
          {loading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-md" />)}</div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package size={20} strokeWidth={1.5} />}
              title={filter === 'all' ? 'No orders yet' : 'Nothing in this status'}
              description={filter === 'all' ? 'When you place an order it will appear here with its per-shop status.' : 'Try another filter to see the rest of your history.'}
              action={<Link to="/browse"><Button>Browse the collection</Button></Link>}
            />
          ) : (
            <ul className="space-y-3">
              {orders.map((order) => {
                const shops = [...new Set(order.items.map((item) => item.shop_id))]
                return (
                  <li key={order.id}>
                    <Link
                      to={`/account/orders/${order.id}`}
                      className={cn(
                        'group block rounded-md border border-line bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-lift sm:p-5',
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-[1.125rem]">#{order.order_number}</p>
                          <p className="mt-0.5 text-caption text-muted">
                            {formatDate(order.placed_at)} · {shops.length} shop{shops.length === 1 ? '' : 's'} · {order.items.length} item{order.items.length === 1 ? '' : 's'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge tone={statusTone(order.status)}>{orderStatusLabel[order.status]}</Badge>
                          <p className="font-display text-[1.0625rem]">{format(order.total_cents)}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        {order.items.slice(0, 5).map((item) => (
                          <div key={item.id} className="w-12">
                            <ImageFrame src={item.image_snapshot} alt={item.title_snapshot} ratio="aspect-square" />
                          </div>
                        ))}
                        {order.items.length > 5 && (
                          <span className="text-caption text-muted">+{order.items.length - 5}</span>
                        )}
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
