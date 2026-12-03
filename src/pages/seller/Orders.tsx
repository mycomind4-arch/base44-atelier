import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, Truck } from 'lucide-react'
import type { FulfillmentStatus, OrderView } from '@/types'
import { getSellerOrders, updateOrderItemStatus } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDate, orderStatusLabel } from '@/lib/format'
import { cn } from '@/lib/cn'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Badge, Button, EmptyState, Field, ImageFrame, Input, Select, Skeleton, Tabs } from '@/components/ui/primitives'
import { Drawer } from '@/components/ui/overlays'
import { SELLER_NAV } from './nav'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

const NEXT_STATUS: Record<FulfillmentStatus, FulfillmentStatus | null> = {
  processing: 'shipped',
  shipped: 'delivered',
  delivered: null,
  cancelled: null,
}

const tone = (status: string) =>
  status === 'delivered' ? 'success' : status === 'cancelled' ? 'danger' : status === 'shipped' ? 'accent' : 'olive'

export default function SellerOrders() {
  const { profile } = useAuth()
  const { format } = useCurrency()
  const { toast } = useToast()
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<OrderView | null>(null)
  const [tracking, setTracking] = useState('')
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useAsync(
    () => (profile ? getSellerOrders(profile.id) : Promise.resolve([])),
    [profile?.id],
  )

  const orders = (data ?? []).filter((order) => filter === 'all' || order.status === filter)
  const ownTotal = (order: OrderView) => order.items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0)

  const advance = async (itemId: string, status: FulfillmentStatus) => {
    setBusy(true)
    try {
      await updateOrderItemStatus(itemId, status, tracking || undefined)
      toast(`Item marked ${status}.`)
      setTracking('')
      reload()
      if (selected) {
        const fresh = await getSellerOrders(profile!.id)
        setSelected(fresh.find((order) => order.id === selected.id) ?? null)
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update the item.', { variant: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Seo title="Seller orders" description="Orders containing your items and their fulfilment status." />
      <ConsoleShell title="Seller console" nav={SELLER_NAV}>
        <div>
          <p className="eyebrow">Orders</p>
          <h1 className="mt-1.5 text-h2">Orders with your items</h1>
          <p className="mt-1 text-small text-muted">You control fulfilment for your own items only. Only the marketplace owner can cancel an order.</p>
        </div>

        <Tabs className="mt-6" value={filter} onChange={setFilter} tabs={FILTERS} />

        <div className="mt-5">
          {loading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-md" />)}</div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package size={20} strokeWidth={1.5} />}
              title={filter === 'all' ? 'No orders yet' : 'Nothing in this status'}
              description="When a buyer orders one of your listings it appears here with the shipping address and their note."
              action={<Link to="/seller/products"><Button>Manage products</Button></Link>}
            />
          ) : (
            <ul className="space-y-2">
              {orders.map((order) => (
                <li key={order.id}>
                  <button
                    type="button"
                    onClick={() => { setSelected(order); setTracking('') }}
                    className="flex w-full flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3 text-left transition-colors hover:border-ink/25"
                  >
                    <div>
                      <p className="text-small font-medium">#{order.order_number}</p>
                      <p className="text-caption text-muted">
                        {formatDate(order.placed_at)} · {order.buyer?.display_name ?? 'Buyer'} · {order.items.length} item{order.items.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={tone(order.status)}>{orderStatusLabel[order.status]}</Badge>
                      <p className="text-small">{format(ownTotal(order))}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </ConsoleShell>

      <Drawer open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `Order #${selected.order_number}` : 'Order'}>
        {selected && (
          <div className="space-y-6">
            <div>
              <p className="eyebrow">Ship to</p>
              <p className="mt-2 text-small font-medium">{selected.shipping_address.name}</p>
              <p className="text-small text-muted">{selected.shipping_address.line1}</p>
              {selected.shipping_address.line2 && <p className="text-small text-muted">{selected.shipping_address.line2}</p>}
              <p className="text-small text-muted">{selected.shipping_address.city}, {selected.shipping_address.region} {selected.shipping_address.postal}</p>
              <p className="text-small text-muted">{selected.shipping_address.country}</p>
              {selected.shipping_address.phone && <p className="text-caption text-muted">{selected.shipping_address.phone}</p>}
            </div>

            {selected.note && (
              <div>
                <p className="eyebrow">Buyer note</p>
                <p className="mt-1.5 rounded-sm bg-surface-2 px-3 py-2 text-small text-muted">{selected.note}</p>
              </div>
            )}

            <div>
              <p className="eyebrow">Your items</p>
              <ul className="mt-2 divide-y divide-line rounded-md border border-line">
                {selected.items.map((item) => (
                  <li key={item.id} className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 shrink-0"><ImageFrame src={item.image_snapshot} alt="" ratio="aspect-square" /></div>
                      <div className="min-w-0 flex-1">
                        <p className="clamp-2 text-small font-medium">{item.title_snapshot}</p>
                        <p className="text-caption text-muted">Qty {item.quantity} · {format(item.unit_price_cents)}</p>
                      </div>
                      <Badge tone={tone(item.fulfillment_status)}>{orderStatusLabel[item.fulfillment_status]}</Badge>
                    </div>
                    {NEXT_STATUS[item.fulfillment_status] && (
                      <div className="mt-2.5">
                        <Field label="Tracking note" htmlFor={`tracking-${item.id}`} hint="Optional. Visible to the buyer.">
                          <Input
                            id={`tracking-${item.id}`}
                            value={tracking}
                            onChange={(event) => setTracking(event.target.value)}
                            placeholder="Royal Mail tracked, RM123456789GB"
                          />
                        </Field>
                        <Button
                          size="sm"
                          className="mt-2"
                          loading={busy}
                          onClick={() => advance(item.id, NEXT_STATUS[item.fulfillment_status]!)}
                        >
                          <Truck size={13} /> Mark {NEXT_STATUS[item.fulfillment_status]}
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="eyebrow">Timeline</p>
              <ol className="mt-2 space-y-2">
                {selected.timeline.map((entry, index) => (
                  <li key={`${entry.status}-${index}`} className="flex items-center gap-2.5 text-caption">
                    <span className={cn('h-1.5 w-1.5 rounded-pill', index === selected.timeline.length - 1 ? 'bg-accent' : 'bg-line')} />
                    <span className="text-ink">{orderStatusLabel[entry.status]}</span>
                    <span className="text-muted">{formatDate(entry.at)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Drawer>
    </>
  )
}
