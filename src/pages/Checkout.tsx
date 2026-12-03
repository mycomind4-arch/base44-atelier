import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Check, CreditCard, Lock } from 'lucide-react'
import type { Address } from '@/types'
import { placeOrder } from '@/lib/api'
import { formatCardNumber, validatePayment, validateShipping } from '@/lib/validation'
import { cn } from '@/lib/cn'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { useSettings } from '@/contexts/SettingsContext'
import { useToast } from '@/contexts/ToastContext'
import { Seo } from '@/components/layout/Seo'
import { Button, Field, ImageFrame, Input, Select, Textarea } from '@/components/ui/primitives'

const COUNTRIES = [
  'United States', 'United Kingdom', 'Canada', 'Denmark', 'Germany', 'France', 'Spain', 'Portugal',
  'Norway', 'Sweden', 'Netherlands', 'Japan', 'Australia', 'New Zealand', 'Ireland', 'Italy',
]

const STEPS = ['Shipping', 'Review', 'Payment']

const SUCCESS_CARD = '4242 4242 4242 4242'
const DECLINED_CARD = '4000 0000 0000 0002'

export default function Checkout() {
  const { profile } = useAuth()
  const { lines, subtotal_cents, shipping_cents, total_cents, loading, refresh } = useCart()
  const { format, currency } = useCurrency()
  const { settings } = useSettings()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState(false)
  const [declineError, setDeclineError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [saveAddress, setSaveAddress] = useState(false)

  const [shipping, setShipping] = useState({
    name: profile?.default_address?.name ?? profile?.display_name ?? '',
    email: profile?.email ?? '',
    line1: profile?.default_address?.line1 ?? '',
    line2: profile?.default_address?.line2 ?? '',
    city: profile?.default_address?.city ?? '',
    region: profile?.default_address?.region ?? '',
    postal: profile?.default_address?.postal ?? '',
    country: profile?.default_address?.country ?? 'United States',
    phone: profile?.default_address?.phone ?? '',
  })

  const [payment, setPayment] = useState({ card: '', expiry: '', cvc: '', name: profile?.display_name ?? '' })

  const firstErrorRef = useRef<HTMLInputElement | null>(null)

  const outOfStock = useMemo(() => lines.filter((line) => line.quantity > line.product.stock), [lines])
  const grouped = useMemo(() => {
    const map = new Map<string, typeof lines>()
    lines.forEach((line) => {
      const key = line.product.shop.name
      map.set(key, [...(map.get(key) ?? []), line])
    })
    return [...map.entries()]
  }, [lines])

  useEffect(() => {
    if (!loading && lines.length === 0) navigate('/cart', { replace: true })
  }, [loading, lines.length, navigate])

  const updateShipping = (key: keyof typeof shipping, value: string) => {
    setShipping((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const goToReview = () => {
    const nextErrors = validateShipping(shipping)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      window.setTimeout(() => firstErrorRef.current?.focus(), 20)
      return
    }
    setStep(1)
  }

  const goToPayment = () => setStep(2)

  const submit = async () => {
    const paymentErrors = validatePayment(payment)
    setErrors(paymentErrors)
    if (Object.keys(paymentErrors).length) return
    if (outOfStock.length) {
      toast('Some items are no longer available. Adjust your cart first.', { variant: 'error' })
      return
    }
    setProcessing(true)
    setDeclineError(null)
    const declined = payment.card.replace(/\s/g, '') === DECLINED_CARD.replace(/\s/g, '')
    const address: Address = {
      name: shipping.name,
      line1: shipping.line1,
      line2: shipping.line2 || undefined,
      city: shipping.city,
      region: shipping.region,
      postal: shipping.postal,
      country: shipping.country,
      phone: shipping.phone || undefined,
    }
    try {
      const order = await placeOrder(
        {
          shipping_address: address,
          note: note || undefined,
          card_last4: payment.card.replace(/\s/g, '').slice(-4),
          items: lines.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
        },
        { declined },
      )
      await refresh()
      navigate(`/order/${order.id}/confirmation`, { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Payment could not be completed.'
      setDeclineError(message)
      toast(message, { variant: 'error' })
    } finally {
      setProcessing(false)
    }
  }

  if (loading) return <div className="container-page py-16 text-small text-muted">Loading your cart…</div>

  return (
    <>
      <Seo title="Checkout" description="Simulated checkout for the Atelier Market demonstration." />
      <div className="container-page py-10 sm:py-14">
        <p className="eyebrow">Checkout</p>
        <h1 className="mt-1.5 text-h1">Almost there</h1>

        <ol className="mt-8 flex flex-wrap items-center gap-3" aria-label="Checkout progress">
          {STEPS.map((label, index) => (
            <li key={label} className="flex items-center gap-3">
              <span
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-pill text-caption font-medium',
                  index < step ? 'bg-success text-white' : index === step ? 'bg-ink text-bg' : 'bg-surface-2 text-muted',
                )}
                aria-current={index === step ? 'step' : undefined}
              >
                {index < step ? <Check size={13} /> : index + 1}
              </span>
              <span className={cn('text-small', index === step ? 'text-ink' : 'text-muted')}>{label}</span>
              {index < STEPS.length - 1 && <span className="hidden h-px w-10 bg-line sm:block" aria-hidden />}
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
          <div>
            {step === 0 && (
              <section aria-labelledby="shipping-heading">
                <h2 id="shipping-heading" className="text-h3">Shipping address</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="ship-name" required error={errors.name}>
                    <Input
                      id="ship-name"
                      value={shipping.name}
                      ref={firstErrorRef}
                      invalid={Boolean(errors.name)}
                      onChange={(event) => updateShipping('name', event.target.value)}
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Email" htmlFor="ship-email" required error={errors.email} hint="For your receipt and order updates.">
                    <Input
                      id="ship-email"
                      type="email"
                      value={shipping.email}
                      invalid={Boolean(errors.email)}
                      onChange={(event) => updateShipping('email', event.target.value)}
                      autoComplete="email"
                    />
                  </Field>
                  <Field label="Address line 1" htmlFor="ship-line1" required error={errors.line1} className="sm:col-span-2">
                    <Input
                      id="ship-line1"
                      value={shipping.line1}
                      invalid={Boolean(errors.line1)}
                      onChange={(event) => updateShipping('line1', event.target.value)}
                      autoComplete="address-line1"
                    />
                  </Field>
                  <Field label="Address line 2" htmlFor="ship-line2" hint="Optional" className="sm:col-span-2">
                    <Input
                      id="ship-line2"
                      value={shipping.line2}
                      onChange={(event) => updateShipping('line2', event.target.value)}
                      autoComplete="address-line2"
                    />
                  </Field>
                  <Field label="City" htmlFor="ship-city" required error={errors.city}>
                    <Input
                      id="ship-city"
                      value={shipping.city}
                      invalid={Boolean(errors.city)}
                      onChange={(event) => updateShipping('city', event.target.value)}
                      autoComplete="address-level2"
                    />
                  </Field>
                  <Field label="State / region" htmlFor="ship-region" required error={errors.region}>
                    <Input
                      id="ship-region"
                      value={shipping.region}
                      invalid={Boolean(errors.region)}
                      onChange={(event) => updateShipping('region', event.target.value)}
                      autoComplete="address-level1"
                    />
                  </Field>
                  <Field label="Postal code" htmlFor="ship-postal" required error={errors.postal}>
                    <Input
                      id="ship-postal"
                      value={shipping.postal}
                      invalid={Boolean(errors.postal)}
                      onChange={(event) => updateShipping('postal', event.target.value)}
                      autoComplete="postal-code"
                    />
                  </Field>
                  <Field label="Country" htmlFor="ship-country" required error={errors.country}>
                    <Select
                      id="ship-country"
                      value={shipping.country}
                      onChange={(event) => updateShipping('country', event.target.value)}
                      autoComplete="country-name"
                    >
                      {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
                    </Select>
                  </Field>
                  <Field label="Phone" htmlFor="ship-phone" hint="Optional, for carrier updates." className="sm:col-span-2">
                    <Input
                      id="ship-phone"
                      value={shipping.phone}
                      onChange={(event) => updateShipping('phone', event.target.value)}
                      autoComplete="tel"
                    />
                  </Field>
                </div>
                <label className="mt-4 flex items-center gap-2.5 text-small">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(event) => setSaveAddress(event.target.checked)}
                    className="h-4 w-4 accent-accent"
                  />
                  Save as my default address
                </label>
                <div className="mt-6 flex items-center gap-3">
                  <Button onClick={goToReview}>Continue to review</Button>
                  <Link to="/cart" className="text-small text-muted hover:text-ink">Back to cart</Link>
                </div>
              </section>
            )}

            {step === 1 && (
              <section aria-labelledby="review-heading">
                <h2 id="review-heading" className="text-h3">Review your order</h2>
                <div className="mt-5 rounded-md border border-line bg-surface p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-small">
                      <p className="eyebrow mb-2">Ship to</p>
                      <p className="font-medium">{shipping.name}</p>
                      <p className="text-muted">{shipping.line1}{shipping.line2 ? `, ${shipping.line2}` : ''}</p>
                      <p className="text-muted">{shipping.city}, {shipping.region} {shipping.postal}</p>
                      <p className="text-muted">{shipping.country}</p>
                      <p className="mt-1 text-caption text-muted">{shipping.email}</p>
                    </div>
                    <button type="button" onClick={() => setStep(0)} className="text-caption text-accent underline underline-offset-4">Edit</button>
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  {grouped.map(([shopName, shopLines]) => (
                    <div key={shopName} className="rounded-md border border-line bg-surface">
                      <p className="border-b border-line px-4 py-2.5 text-caption text-muted">Fulfilled by {shopName}</p>
                      <ul className="divide-y divide-line">
                        {shopLines.map((line) => (
                          <li key={line.product.id} className="flex items-center gap-3 px-4 py-3">
                            <div className="w-12 shrink-0">
                              <ImageFrame src={line.product.images[0]} alt={line.product.title} ratio="aspect-square" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-small font-medium leading-snug">{line.product.title}</p>
                              <p className="text-caption text-muted">Qty {line.quantity} · {format(line.product.price_cents)} each</p>
                            </div>
                            <p className="text-small">{format(line.line_total_cents)}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="mt-5">
                  <Field label="Order note" htmlFor="order-note" hint="Optional. Shared with every shop in this order.">
                    <Textarea
                      id="order-note"
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      maxLength={500}
                      placeholder="Packing instructions, delivery preferences…"
                    />
                  </Field>
                </div>

                <p className="mt-3 text-caption text-muted">
                  Estimated delivery 3–7 days after each shop dispatches. Each shop fulfils its own items.
                </p>

                <div className="mt-6 flex items-center gap-3">
                  <Button onClick={goToPayment}>Continue to payment</Button>
                  <button type="button" onClick={() => setStep(0)} className="text-small text-muted hover:text-ink">Back</button>
                </div>
              </section>
            )}

            {step === 2 && (
              <section aria-labelledby="payment-heading">
                <h2 id="payment-heading" className="text-h3">Payment</h2>
                <div className="mt-4 flex items-start gap-2.5 rounded-md border border-line bg-surface-2 px-4 py-3">
                  <Lock size={15} className="mt-0.5 text-muted" />
                  <p className="text-caption text-muted">
                    This is a simulated payment. No card is charged and no card details leave your browser. Use a demo card below.
                  </p>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Field label="Card number" htmlFor="card-number" required error={errors.card} className="sm:col-span-2">
                    <div className="relative">
                      <Input
                        id="card-number"
                        inputMode="numeric"
                        value={payment.card}
                        invalid={Boolean(errors.card)}
                        onChange={(event) => setPayment((prev) => ({ ...prev, card: formatCardNumber(event.target.value) }))}
                        placeholder="4242 4242 4242 4242"
                        autoComplete="cc-number"
                        className="pl-9"
                      />
                      <CreditCard size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    </div>
                  </Field>
                  <Field label="Expiry" htmlFor="card-expiry" required error={errors.expiry}>
                    <Input
                      id="card-expiry"
                      value={payment.expiry}
                      invalid={Boolean(errors.expiry)}
                      onChange={(event) => {
                        const digits = event.target.value.replace(/\D/g, '').slice(0, 4)
                        const next = digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits
                        setPayment((prev) => ({ ...prev, expiry: next }))
                      }}
                      placeholder="09 / 29"
                      autoComplete="cc-exp"
                    />
                  </Field>
                  <Field label="CVC" htmlFor="card-cvc" required error={errors.cvc}>
                    <Input
                      id="card-cvc"
                      inputMode="numeric"
                      maxLength={4}
                      value={payment.cvc}
                      invalid={Boolean(errors.cvc)}
                      onChange={(event) => setPayment((prev) => ({ ...prev, cvc: event.target.value.replace(/\D/g, '') }))}
                      placeholder="123"
                      autoComplete="cc-csc"
                    />
                  </Field>
                  <Field label="Name on card" htmlFor="card-name" required error={errors.name} className="sm:col-span-2">
                    <Input
                      id="card-name"
                      value={payment.name}
                      invalid={Boolean(errors.name)}
                      onChange={(event) => setPayment((prev) => ({ ...prev, name: event.target.value }))}
                      autoComplete="cc-name"
                    />
                  </Field>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={() => setPayment((prev) => ({ ...prev, card: SUCCESS_CARD, expiry: '09 / 29', cvc: '123' }))}
                  >
                    Use success card
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={() => setPayment((prev) => ({ ...prev, card: DECLINED_CARD, expiry: '09 / 29', cvc: '123' }))}
                  >
                    Use declined card
                  </Button>
                </div>

                {declineError && (
                  <div className="mt-5 flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger/5 px-4 py-3" role="alert">
                    <AlertCircle size={15} className="mt-0.5 text-danger" />
                    <div>
                      <p className="text-small font-medium text-danger">{declineError}</p>
                      <p className="mt-0.5 text-caption text-muted">Your cart is unchanged. Try the success card to complete the order.</p>
                    </div>
                  </div>
                )}

                {outOfStock.length > 0 && (
                  <div className="mt-5 rounded-md border border-danger/40 bg-danger/5 px-4 py-3" role="alert">
                    <p className="text-small font-medium text-danger">Some items are no longer available</p>
                    <p className="mt-0.5 text-caption text-muted">
                      {outOfStock.map((line) => line.product.title).join(', ')} · <Link to="/cart" className="underline underline-offset-4">Fix in cart</Link>
                    </p>
                  </div>
                )}

                <div className="mt-6 flex items-center gap-3">
                  <Button onClick={submit} loading={processing} disabled={outOfStock.length > 0}>
                    {processing ? 'Processing payment' : `Place order · ${format(total_cents)}`}
                  </Button>
                  <button type="button" onClick={() => setStep(1)} className="text-small text-muted hover:text-ink" disabled={processing}>
                    Back
                  </button>
                </div>
                <p className="mt-3 text-caption text-muted">
                  Amounts are shown in {currency} for convenience. The order is recorded in USD.
                </p>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-md border border-line bg-surface p-5">
              <h2 className="text-h3">Order summary</h2>
              <ul className="mt-4 space-y-3">
                {lines.map((line) => (
                  <li key={line.product.id} className="flex items-center gap-3">
                    <div className="w-10 shrink-0">
                      <ImageFrame src={line.product.images[0]} alt="" ratio="aspect-square" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="clamp-1 text-caption font-medium">{line.product.title}</p>
                      <p className="text-caption text-muted">×{line.quantity}</p>
                    </div>
                    <p className="text-caption">{format(line.line_total_cents)}</p>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 space-y-2 border-t border-line pt-4 text-small">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{format(subtotal_cents)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{shipping_cents === 0 ? 'Free' : format(shipping_cents)}</dd></div>
                <div className="flex justify-between border-t border-line pt-2 font-medium"><dt>Total</dt><dd>{format(total_cents)}</dd></div>
              </dl>
              <p className="mt-3 text-caption text-muted">
                Each shop fulfils its own items. Free shipping over {format(settings.free_shipping_threshold_cents)}.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  )
}
