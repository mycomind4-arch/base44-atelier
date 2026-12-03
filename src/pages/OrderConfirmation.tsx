import { Link, useParams } from 'react-router-dom'
import { Check, Package } from 'lucide-react'
import { getOrderDetail } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { formatDate } from '@/lib/format'
import { useCurrency } from '@/contexts/CurrencyContext'
import { Seo } from '@/components/layout/Seo'
import { Button, EmptyState, ImageFrame, Skeleton } from '@/components/ui/primitives'

export default function OrderConfirmation() {
  const { id = '' } = useParams()
  const { format } = useCurrency()
  const { data: order, loading, error } = useAsync(() => getOrderDetail(id), [id])

  if (loading) {
    return <div className="container-page max-w-2xl py-16"><Skeleton className="h-64 rounded-md" /></div>
  }
  if (error || !order) {
    return (
      <div className="container-page py-16">
        <EmptyState title="We could not find that order" description={error ?? undefined} action={<Link to="/account/orders"><Button>Your orders</Button></Link>} />
      </div>
    )
  }

  const shops = [...new Set(order.items.map((item) => item.shop_id))]
  const delivery = new Date(new Date(order.placed_at).getTime() + 7 * 86_400_000)

  return (
    <>
      <Seo title={`Order ${order.order_number} confirmed`} description="Your simulated order has been placed." />
      <div className="container-page max-w-3xl py-12 sm:py-16">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-pill bg-success/12 text-success">
            <Check size={20} strokeWidth={2} />
          </span>
          <div>
            <p className="eyebrow">Order confirmed</p>
            <h1 className="mt-1 text-h1">Order #{order.order_number}</h1>
          </div>
        </div>
        <p className="mt-4 text-small text-muted">
          Placed {formatDate(order.placed_at)}. Each shop below dispatches its own items, so parcels may arrive separately.
        </p>

        <div className="mt-8 rounded-md border border-line bg-surface">
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 p-4">
                <div className="w-16 shrink-0">
                  <ImageFrame src={item.image_snapshot} alt={item.title_snapshot} ratio="aspect-square" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-small font-medium leading-snug">{item.title_snapshot}</p>
                  <p className="text-caption text-muted">Quantity {item.quantity} · {format(item.unit_price_cents)} each</p>
                </div>
                <p className="text-small">{format(item.unit_price_cents * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-line p-4 text-small">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{format(order.subtotal_cents)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{order.shipping_cents === 0 ? 'Free' : format(order.shipping_cents)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-body font-medium"><dt>Total</dt><dd>{format(order.total_cents)}</dd></div>
          </dl>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-line bg-surface p-5">
            <p className="eyebrow">Shipping to</p>
            <p className="mt-2 text-small font-medium">{order.shipping_address.name}</p>
            <p className="text-small text-muted">{order.shipping_address.line1}</p>
            {order.shipping_address.line2 && <p className="text-small text-muted">{order.shipping_address.line2}</p>}
            <p className="text-small text-muted">{order.shipping_address.city}, {order.shipping_address.region} {order.shipping_address.postal}</p>
            <p className="text-small text-muted">{order.shipping_address.country}</p>
          </div>
          <div className="rounded-md border border-line bg-surface p-5">
            <p className="eyebrow">Estimated delivery</p>
            <p className="mt-2 text-small font-medium">{formatDate(delivery.toISOString())}</p>
            <p className="mt-1 text-caption text-muted">
              {shops.length > 1 ? `${shops.length} shops fulfil this order, so parcels may arrive on different days.` : 'One shop fulfils this order.'}
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 text-caption text-muted">
              <Package size={13} /> Card ending {order.card_last4} · simulated payment
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to={`/account/orders/${order.id}`}><Button>View order details</Button></Link>
          <Link to="/browse"><Button variant="secondary">Continue shopping</Button></Link>
        </div>
      </div>
    </>
  )
}
