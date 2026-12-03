import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { listCategories } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { conditionLabel } from '@/lib/format'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { useSettings } from '@/contexts/SettingsContext'
import { useToast } from '@/contexts/ToastContext'
import { Seo } from '@/components/layout/Seo'
import { Button, EmptyState, ImageFrame, Skeleton } from '@/components/ui/primitives'

export default function Cart() {
  const { profile } = useAuth()
  const { lines, subtotal_cents, shipping_cents, total_cents, loading, setQty, remove, add } = useCart()
  const { format, currency } = useCurrency()
  const { settings } = useSettings()
  const { toast } = useToast()
  const navigate = useNavigate()
  const categories = useAsync(() => listCategories(), [])
  const [removing, setRemoving] = useState<string | null>(null)

  const stockIssues = lines.filter((line) => line.quantity > line.product.stock)

  const handleRemove = async (productId: string, title: string, quantity: number) => {
    setRemoving(productId)
    await remove(productId)
    setRemoving(null)
    toast(`${title} removed from your cart.`, {
      variant: 'info',
      action: {
        label: 'Undo',
        onClick: () => {
          void add(productId, quantity)
        },
      },
    })
  }

  const proceed = () => {
    if (!profile) {
      toast('Sign in to check out. Your cart will be waiting.', { variant: 'info' })
      navigate(`/signin?next=${encodeURIComponent('/checkout')}`)
      return
    }
    navigate('/checkout')
  }

  if (loading) {
    return (
      <div className="container-page py-12">
        <Skeleton className="h-8 w-40" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-md" />)}</div>
          <Skeleton className="h-64 rounded-md" />
        </div>
      </div>
    )
  }

  if (lines.length === 0) {
    return (
      <>
        <Seo title="Your cart" description="Your cart is empty." />
        <div className="container-page py-16">
          <EmptyState
            icon={<ShoppingBag size={20} strokeWidth={1.5} />}
            title="Your cart is empty"
            description="Nothing saved yet. Start with a shelf, or browse everything currently listed."
            action={<Link to="/browse"><Button>Browse the collection</Button></Link>}
            secondary={categories.data?.slice(0, 2).map((category) => (
              <Link key={category.id} to={`/browse?category=${category.slug}`}>
                <Button variant="secondary" size="sm">{category.name}</Button>
              </Link>
            ))}
          />
        </div>
      </>
    )
  }

  return (
    <>
      <Seo title="Your cart" description="Review the items in your cart before checkout." />
      <div className="container-page py-10 pb-28 sm:py-14 lg:pb-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Cart</p>
            <h1 className="mt-1.5 text-h1">Your cart</h1>
          </div>
          <Link to="/browse" className="text-small text-muted hover:text-ink">Continue shopping</Link>
        </div>

        {stockIssues.length > 0 && (
          <div className="mt-6 flex items-start gap-3 rounded-md border border-danger/40 bg-danger/5 px-4 py-3">
            <AlertTriangle size={16} className="mt-0.5 text-danger" />
            <div className="text-small">
              <p className="font-medium text-danger">Stock changed while these were in your cart</p>
              <p className="mt-0.5 text-muted">
                {stockIssues.map((line) => line.product.title).join(', ')} — quantities have been adjusted to what is available.
              </p>
            </div>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:gap-12">
          <ul className="divide-y divide-line rounded-md border border-line bg-surface">
            {lines.map((line) => (
              <li key={line.product.id} className="flex gap-4 p-4 sm:p-5">
                <Link to={`/product/${line.product.slug}`} className="w-24 shrink-0 sm:w-28">
                  <ImageFrame src={line.product.images[0]} alt={line.product.title} ratio="aspect-[4/5]" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-caption text-muted">{line.product.shop.name}</p>
                      <h2 className="mt-0.5 text-small font-medium leading-snug">
                        <Link to={`/product/${line.product.slug}`} className="hover:text-accent">{line.product.title}</Link>
                      </h2>
                      <p className="mt-1 text-caption text-muted">{conditionLabel[line.product.condition]} · {format(line.product.price_cents)} each</p>
                      {line.price_changed && (
                        <p className="mt-1 text-caption text-accent">
                          Price changed from {format(line.previous_unit_price_cents)} since you added it.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(line.product.id, line.product.title, line.quantity)}
                      disabled={removing === line.product.id}
                      aria-label={`Remove ${line.product.title}`}
                      className="rounded-sm p-1.5 text-muted transition-colors hover:text-danger"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                    <div className="flex h-9 items-center rounded-sm border border-line">
                      <button
                        type="button"
                        onClick={() => setQty(line.product.id, line.quantity - 1)}
                        disabled={line.quantity <= 1}
                        aria-label={`Decrease quantity of ${line.product.title}`}
                        className="flex h-full w-8 items-center justify-center text-muted hover:text-ink disabled:opacity-40"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-7 text-center text-small">{line.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQty(line.product.id, line.quantity + 1)}
                        disabled={line.quantity >= line.product.stock}
                        aria-label={`Increase quantity of ${line.product.title}`}
                        className="flex h-full w-8 items-center justify-center text-muted hover:text-ink disabled:opacity-40"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <p className="font-display text-[1.0625rem]">{format(line.line_total_cents)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-md border border-line bg-surface p-5">
              <h2 className="text-h3">Summary</h2>
              <dl className="mt-4 space-y-2.5 text-small">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal</dt>
                  <dd>{format(subtotal_cents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Estimated shipping</dt>
                  <dd>{shipping_cents === 0 ? 'Free' : format(shipping_cents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Tax</dt>
                  <dd className="text-muted">Calculated at checkout</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-body font-medium">
                  <dt>Total</dt>
                  <dd>{format(total_cents)}</dd>
                </div>
              </dl>
              {subtotal_cents < settings.free_shipping_threshold_cents && (
                <p className="mt-3 rounded-sm bg-surface-2 px-3 py-2 text-caption text-muted">
                  Add {format(settings.free_shipping_threshold_cents - subtotal_cents)} for free shipping.
                </p>
              )}
              <Button fullWidth className="mt-5" onClick={proceed}>
                Proceed to checkout <ArrowRight size={15} />
              </Button>
              <p className="mt-3 text-caption text-muted">
                Prices shown in {currency}. Charges settle in USD. Checkout is simulated and no card is charged.
              </p>
            </div>
          </aside>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-caption text-muted">Total</p>
            <p className="font-display text-[1.125rem] leading-none">{format(total_cents)}</p>
          </div>
          <Button onClick={proceed} className="flex-1 max-w-[220px]">Checkout</Button>
        </div>
      </div>
    </>
  )
}
