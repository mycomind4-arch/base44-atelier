import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import type { OrderItem } from '@/types'
import { createReview, getOrderDetail } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useCurrency } from '@/contexts/CurrencyContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDate, orderStatusLabel } from '@/lib/format'
import { cn } from '@/lib/cn'
import { Seo } from '@/components/layout/Seo'
import {
  Badge, Button, EmptyState, Field, ImageFrame, Input, RatingInput, Skeleton, Textarea,
} from '@/components/ui/primitives'
import { Modal } from '@/components/ui/overlays'

const tone = (status: string) =>
  status === 'delivered' ? 'success' : status === 'cancelled' ? 'danger' : status === 'shipped' ? 'accent' : 'olive'

export default function AccountOrderDetail() {
  const { id = '' } = useParams()
  const { format } = useCurrency()
  const { toast } = useToast()
  const { data: order, loading, error, reload } = useAsync(() => getOrderDetail(id), [id])
  const [reviewItem, setReviewItem] = useState<OrderItem | null>(null)
  const [form, setForm] = useState({ rating: 5, title: '', body: '' })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (loading) return <div className="container-page py-16"><Skeleton className="h-64 rounded-md" /></div>
  if (error || !order) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Order not found" description={error ?? undefined} action={<Link to="/account/orders"><Button>Your orders</Button></Link>} />
      </div>
    )
  }

  const submitReview = async () => {
    if (!reviewItem) return
    setSaving(true)
    setFormError(null)
    try {
      await createReview({
        product_id: reviewItem.product_id,
        order_item_id: reviewItem.id,
        rating: form.rating,
        title: form.title,
        body: form.body,
      })
      setReviewItem(null)
      setForm({ rating: 5, title: '', body: '' })
      reload()
      toast('Review published. Thank you.')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not publish the review.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Seo title={`Order ${order.order_number}`} description="Order detail, status and reviews." />
      <div className="container-page max-w-4xl py-10 sm:py-14">
        <Link to="/account/orders" className="text-caption text-muted hover:text-ink">← All orders</Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Order</p>
            <h1 className="mt-1.5 text-h1">#{order.order_number}</h1>
            <p className="mt-1 text-small text-muted">Placed {formatDate(order.placed_at)}</p>
          </div>
          <Badge tone={tone(order.status)}>{orderStatusLabel[order.status]}</Badge>
        </div>

        <section className="mt-8 rounded-md border border-line bg-surface">
          <h2 className="border-b border-line px-5 py-3 text-h3">Items</h2>
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="w-16 shrink-0">
                  <ImageFrame src={item.image_snapshot} alt={item.title_snapshot} ratio="aspect-square" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-small font-medium leading-snug">{item.title_snapshot}</p>
                  <p className="text-caption text-muted">Quantity {item.quantity} · {format(item.unit_price_cents)} each</p>
                  {item.tracking_note && <p className="mt-1 text-caption text-accent">{item.tracking_note}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={tone(item.fulfillment_status)}>{orderStatusLabel[item.fulfillment_status]}</Badge>
                  {item.fulfillment_status === 'delivered' && (
                    item.reviewed ? (
                      <span className="inline-flex items-center gap-1 text-caption text-success"><Check size={12} /> Reviewed</span>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => setReviewItem(item)}>Write a review</Button>
                    )
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-line bg-surface p-5">
            <p className="eyebrow">Shipping address</p>
            <p className="mt-2 text-small font-medium">{order.shipping_address.name}</p>
            <p className="text-small text-muted">{order.shipping_address.line1}</p>
            {order.shipping_address.line2 && <p className="text-small text-muted">{order.shipping_address.line2}</p>}
            <p className="text-small text-muted">{order.shipping_address.city}, {order.shipping_address.region} {order.shipping_address.postal}</p>
            <p className="text-small text-muted">{order.shipping_address.country}</p>
            {order.note && (
              <p className="mt-3 rounded-sm bg-surface-2 px-3 py-2 text-caption text-muted">Note: {order.note}</p>
            )}
          </div>
          <div className="rounded-md border border-line bg-surface p-5">
            <p className="eyebrow">Payment</p>
            <p className="mt-2 text-small">Card ending {order.card_last4}</p>
            <p className="text-caption text-muted">Simulated payment. No charge was made.</p>
            <dl className="mt-4 space-y-1.5 text-small">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{format(order.subtotal_cents)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{order.shipping_cents === 0 ? 'Free' : format(order.shipping_cents)}</dd></div>
              <div className="flex justify-between border-t border-line pt-1.5 font-medium"><dt>Total</dt><dd>{format(order.total_cents)}</dd></div>
            </dl>
          </div>
        </div>

        <section className="mt-6 rounded-md border border-line bg-surface p-5">
          <p className="eyebrow">Status timeline</p>
          <ol className="mt-3 space-y-3">
            {order.timeline.map((entry, index) => (
              <li key={`${entry.status}-${index}`} className="flex items-start gap-3">
                <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-pill', index === order.timeline.length - 1 ? 'bg-accent' : 'bg-line')} />
                <div>
                  <p className="text-small font-medium">{orderStatusLabel[entry.status]}</p>
                  <p className="text-caption text-muted">{formatDate(entry.at)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <Modal
        open={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        title="Write a review"
        description={reviewItem?.title_snapshot}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewItem(null)} disabled={saving}>Cancel</Button>
            <Button onClick={submitReview} loading={saving}>Publish review</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="field-label">Your rating</p>
            <RatingInput value={form.rating} onChange={(rating) => setForm((prev) => ({ ...prev, rating }))} />
          </div>
          <Field label="Title" htmlFor="order-review-title">
            <Input id="order-review-title" maxLength={80} value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} />
          </Field>
          <Field label="Review" htmlFor="order-review-body" hint="10–1200 characters.">
            <Textarea id="order-review-body" maxLength={1200} value={form.body} onChange={(event) => setForm((prev) => ({ ...prev, body: event.target.value }))} />
          </Field>
          {formError && <p className="field-error" role="alert">{formError}</p>}
        </div>
      </Modal>
    </>
  )
}
