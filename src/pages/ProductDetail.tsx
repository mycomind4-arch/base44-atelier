import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ChevronRight, Heart, Mail, Minus, Package, Plus, RotateCcw, Share2, ShieldCheck, Store, Truck,
} from 'lucide-react'
import {
  createReview, getMoreFromShop, getProductBySlug, getProductReviews, getRelatedProducts, getReviewableItems,
} from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { conditionLabel, formatDate, stockLabel } from '@/lib/format'
import { productJsonLd } from '@/lib/seo'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { useSettings } from '@/contexts/SettingsContext'
import { useToast } from '@/contexts/ToastContext'
import { useWishlist } from '@/contexts/WishlistContext'
import { Seo } from '@/components/layout/Seo'
import {
  Badge, Button, EmptyState, Field, ImageFrame, Input, Rating, RatingInput, Skeleton, TagChip, Textarea,
} from '@/components/ui/primitives'
import { Modal } from '@/components/ui/overlays'
import { Gallery } from '@/components/product/Gallery'
import { ReviewList } from '@/components/product/ReviewList'
import { ProductCard } from '@/components/product/ProductCard'
import { RichText } from '@/components/product/RichText'

export default function ProductDetail() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { add } = useCart()
  const { has, toggle } = useWishlist()
  const { format } = useCurrency()
  const { settings } = useSettings()
  const { toast } = useToast()

  const productState = useAsync(() => getProductBySlug(slug), [slug])
  const product = productState.data

  const reviewsState = useAsync(() => (product ? getProductReviews(product.id) : Promise.resolve([])), [product?.id])
  const relatedState = useAsync(() => (product ? getRelatedProducts(product, 4) : Promise.resolve([])), [product?.id])
  const moreState = useAsync(() => (product ? getMoreFromShop(product, 4) : Promise.resolve([])), [product?.id])
  const reviewableState = useAsync(
    () => (profile && product ? getReviewableItems(profile.id) : Promise.resolve([])),
    [profile?.id, product?.id, reviewsState.data?.length],
  )

  const [quantity, setQuantity] = useState(1)
  const [expanded, setExpanded] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '' })
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [savingReview, setSavingReview] = useState(false)

  const reviewableItem = useMemo(
    () => reviewableState.data?.find((item) => item.product_id === product?.id),
    [reviewableState.data, product?.id],
  )

  if (productState.loading) {
    return (
      <div className="container-page py-10">
        <div className="grid gap-10 lg:grid-cols-[55%_45%]">
          <Skeleton className="aspect-[4/5] w-full rounded-md" />
          <div className="space-y-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="This listing is no longer available"
          description="It may have sold or been archived by the seller. Try searching the collection instead."
          action={<Link to="/browse"><Button>Browse listings</Button></Link>}
          secondary={<Link to="/search"><Button variant="secondary">Search</Button></Link>}
        />
      </div>
    )
  }

  const onSale = (product.compare_at_price_cents ?? 0) > product.price_cents
  const soldOut = product.stock <= 0
  const saved = has(product.id)
  const reviews = reviewsState.data ?? []
  const jsonLd = productJsonLd({
    name: product.title,
    description: product.description,
    image: product.images[0] ?? '',
    brand: product.brand,
    sku: product.id,
    price: product.price_cents / 100,
    currency: 'USD',
    inStock: !soldOut,
    rating: product.rating_avg,
    reviewCount: product.review_count,
  })

  const handleAdd = async () => {
    try {
      await add(product.id, quantity)
      toast(`${quantity > 1 ? `${quantity} × ` : ''}${product.title} added to your cart.`, {
        action: { label: 'View cart', onClick: () => navigate('/cart') },
      })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not add that item.', { variant: 'error' })
    }
  }

  const handleWishlist = async () => {
    if (!profile) {
      toast('Sign in to save items.', { variant: 'info', action: { label: 'Sign in', onClick: () => navigate(`/signin?next=/product/${product.slug}`) } })
      return
    }
    const next = await toggle(product.id)
    toast(next ? 'Saved to your wishlist.' : 'Removed from your wishlist.')
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast('Link copied to your clipboard.')
    } catch {
      toast('Could not copy the link. The address is in your browser bar.', { variant: 'info' })
    }
  }

  const submitReview = async () => {
    if (!reviewableItem) return
    setSavingReview(true)
    setReviewError(null)
    try {
      await createReview({
        product_id: product.id,
        order_item_id: reviewableItem.id,
        rating: reviewForm.rating,
        title: reviewForm.title,
        body: reviewForm.body,
      })
      setReviewOpen(false)
      setReviewForm({ rating: 5, title: '', body: '' })
      reviewsState.reload()
      toast('Thank you, your review is published.')
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : 'Could not publish the review.')
    } finally {
      setSavingReview(false)
    }
  }

  const specs = [
    { label: 'Brand', value: product.brand || '—' },
    { label: 'Model', value: product.title.split(',')[0] },
    { label: 'Year estimate', value: product.year_estimate ? String(product.year_estimate) : '—' },
    { label: 'Condition', value: conditionLabel[product.condition] },
    { label: 'Included', value: product.included_accessories || 'Camera only' },
    { label: 'Serial numbers', value: 'Not recorded in this listing' },
  ]

  return (
    <>
      <Seo
        title={product.title}
        description={product.description.slice(0, 155)}
        image={product.images[0]}
        jsonLd={jsonLd}
      />

      <div className="container-page py-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-caption text-muted">
          <Link to="/" className="hover:text-ink">Home</Link>
          <ChevronRight size={12} />
          <Link to="/browse" className="hover:text-ink">Browse</Link>
          <ChevronRight size={12} />
          <Link to={`/browse?category=${product.category.slug}`} className="hover:text-ink">{product.category.name}</Link>
          <ChevronRight size={12} />
          <span className="text-ink">{product.title}</span>
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-[55%_45%] lg:gap-12">
          <Gallery images={product.images} title={product.title} />

          <div>
            <Link to={`/shop/${product.shop.slug}`} className="inline-flex items-center gap-1.5 text-small text-muted transition-colors hover:text-accent">
              <Store size={14} /> {product.shop.name}
              <span className="inline-flex items-center gap-1 rounded-sm bg-olive/10 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] text-olive">
                <ShieldCheck size={10} /> Graded seller
              </span>
            </Link>

            <h1 className="mt-3 text-h1 text-balance">{product.title}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <a href="#reviews" className="inline-flex items-center gap-1.5">
                <Rating value={product.rating_avg} size={15} showValue />
                <span className="text-caption text-muted underline underline-offset-4">{product.review_count} review{product.review_count === 1 ? '' : 's'}</span>
              </a>
              <Badge tone="outline">{conditionLabel[product.condition]}</Badge>
              {onSale && <Badge tone="accent">On sale</Badge>}
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <p className="font-display text-[2rem] leading-none">{format(product.price_cents)}</p>
              {onSale && (
                <>
                  <p className="text-small text-muted line-through">{format(product.compare_at_price_cents ?? 0)}</p>
                  <p className="text-caption font-medium text-success">
                    Save {format((product.compare_at_price_cents ?? 0) - product.price_cents)}
                  </p>
                </>
              )}
            </div>
            <p className={`mt-1.5 text-caption ${soldOut ? 'text-danger' : product.stock < 3 ? 'text-danger' : 'text-success'}`}>
              {stockLabel(product.stock)}
            </p>

            <div className="mt-5 border-t border-line pt-5">
              <p className={`text-small text-ink/85 ${expanded ? '' : 'clamp-3'}`}>{product.description}</p>
              {product.description.length > 160 && (
                <button type="button" onClick={() => setExpanded((prev) => !prev)} className="mt-2 text-caption text-accent underline underline-offset-4">
                  {expanded ? 'Show less' : 'Read full description'}
                </button>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex h-11 items-center rounded-sm border border-line">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-full w-10 items-center justify-center text-muted transition-colors hover:text-ink disabled:opacity-40"
                >
                  <Minus size={14} />
                </button>
                <span className="w-8 text-center text-small" aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  aria-label="Increase quantity"
                  className="flex h-full w-10 items-center justify-center text-muted transition-colors hover:text-ink disabled:opacity-40"
                >
                  <Plus size={14} />
                </button>
              </div>
              <Button size="lg" onClick={handleAdd} disabled={soldOut} className="flex-1">
                {soldOut ? 'Sold out' : 'Add to cart'}
              </Button>
              <Button variant="secondary" size="lg" onClick={handleWishlist} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}>
                <Heart size={16} className={saved ? 'fill-accent text-accent' : ''} />
              </Button>
            </div>
            {soldOut && (
              <p className="mt-2 text-caption text-muted">
                Save it to your wishlist and we will show it in your recommendations.
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-4 text-caption">
              <button type="button" onClick={() => setContactOpen(true)} className="inline-flex items-center gap-1.5 text-muted hover:text-ink">
                <Mail size={13} /> Ask about this item
              </button>
              <button type="button" onClick={share} className="inline-flex items-center gap-1.5 text-muted hover:text-ink">
                <Share2 size={13} /> Share
              </button>
            </div>

            <dl className="mt-6 space-y-3 rounded-md border border-line bg-surface p-4 text-small">
              <div className="flex items-start gap-2.5">
                <Truck size={15} className="mt-0.5 text-muted" />
                <div>
                  <dt className="font-medium">{product.shop.dispatch_window}</dt>
                  <dd className="text-caption text-muted">Estimated delivery 3–7 days after dispatch · {product.free_shipping ? 'Free shipping' : format(settings.flat_shipping_cents) + ' flat shipping'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <RotateCcw size={15} className="mt-0.5 text-muted" />
                <div>
                  <dt className="font-medium">Returns</dt>
                  <dd className="text-caption text-muted">{product.shop.returns_policy || settings.default_returns_policy}</dd>
                </div>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-muted">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} /> Simulated secure checkout</span>
              <span className="inline-flex items-center gap-1.5"><Package size={13} /> Condition-graded listing</span>
              <span className="inline-flex items-center gap-1.5"><Store size={13} /> Replies within 1 business day</span>
            </div>
          </div>
        </div>

        {/* Details + specs */}
        <section className="mt-14 grid gap-10 border-t border-line pt-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-h3">Details</h2>
            <RichText className="mt-4" text={product.description} />
            <div className="mt-5 flex flex-wrap gap-1.5">
              {product.tags.map((tag) => (
                <Link key={tag} to={`/browse?tags=${encodeURIComponent(tag)}`}>
                  <TagChip as="span">#{tag}</TagChip>
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-h3">Specifications</h2>
            <dl className="mt-4 divide-y divide-line rounded-md border border-line bg-surface">
              {specs.map((spec) => (
                <div key={spec.label} className="flex items-start justify-between gap-6 px-4 py-3 text-small">
                  <dt className="text-muted">{spec.label}</dt>
                  <dd className="text-right font-medium">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Seller */}
        <section className="mt-12">
          <div className="flex flex-col gap-5 rounded-md border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm text-[15px] font-semibold text-white"
                style={{ backgroundColor: product.shop.accent_color }}
                aria-hidden
              >
                {product.shop.name.slice(0, 1)}
              </span>
              <div>
                <p className="font-display text-h3">{product.shop.name}</p>
                <p className="mt-1 text-small text-muted">{product.shop.location} · Member since {new Date(product.shop.created_at).getFullYear()}</p>
                <p className="mt-1.5 text-caption text-muted">
                  {product.shop.dispatch_window} · Replies within 1 business day
                </p>
              </div>
            </div>
            <Link to={`/shop/${product.shop.slug}`}><Button variant="secondary">Visit shop</Button></Link>
          </div>
        </section>

        {/* Reviews */}
        <section id="reviews" className="mt-14 scroll-mt-24 border-t border-line pt-10">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-h2">Reviews</h2>
            <p className="text-caption text-muted">Only buyers with a delivered order can review.</p>
          </div>
          {reviewsState.loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-24 rounded-md" />)}
            </div>
          ) : (
            <ReviewList
              reviews={reviews}
              canWrite={Boolean(reviewableItem)}
              writeHint={
                profile
                  ? 'You can review this once an order for it is marked delivered.'
                  : 'Sign in to see whether you can review this item.'
              }
              onWrite={() => setReviewOpen(true)}
            />
          )}
        </section>

        {relatedState.data && relatedState.data.length > 0 && (
          <section className="mt-14 border-t border-line pt-10">
            <h2 className="text-h2">You may also like</h2>
            <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {relatedState.data.map((item) => <ProductCard key={item.id} product={item} />)}
            </div>
          </section>
        )}

        {moreState.data && moreState.data.length > 0 && (
          <section className="mt-14 border-t border-line pt-10">
            <div className="flex items-center justify-between">
              <h2 className="text-h2">More from {product.shop.name}</h2>
              <Link to={`/shop/${product.shop.slug}`} className="text-small text-accent underline underline-offset-4">All listings</Link>
            </div>
            <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {moreState.data.map((item) => <ProductCard key={item.id} product={item} />)}
            </div>
          </section>
        )}
      </div>

      {/* Mobile sticky bar */}
      <div className="sticky bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-[1.125rem] leading-none">{format(product.price_cents)}</p>
            <p className="mt-1 text-caption text-muted">{stockLabel(product.stock)}</p>
          </div>
          <Button onClick={handleAdd} disabled={soldOut} className="flex-1 max-w-[200px]">
            {soldOut ? 'Sold out' : 'Add to cart'}
          </Button>
        </div>
      </div>

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Ask ${product.shop.name} about this item`}
        description="This demonstration has no messaging backend, so nothing is sent."
        footer={<Button variant="secondary" onClick={() => setContactOpen(false)}>Close</Button>}
      >
        <div className="space-y-4">
          <Field label="Your email" htmlFor="contact-email">
            <Input id="contact-email" type="email" defaultValue={profile?.email ?? ''} placeholder="you@example.com" />
          </Field>
          <Field label="Question" htmlFor="contact-message">
            <Textarea
              id="contact-message"
              defaultValue={`Hello, could you tell me more about the condition of “${product.title}”?`}
            />
          </Field>
          <p className="text-caption text-muted">
            In a live marketplace this would open a message thread with the seller.
          </p>
        </div>
      </Modal>

      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Write a review"
        description={product.title}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewOpen(false)} disabled={savingReview}>Cancel</Button>
            <Button onClick={submitReview} loading={savingReview}>Publish review</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="field-label">Your rating</p>
            <RatingInput value={reviewForm.rating} onChange={(rating) => setReviewForm((prev) => ({ ...prev, rating }))} />
          </div>
          <Field label="Title" htmlFor="review-title" hint="Up to 80 characters">
            <Input
              id="review-title"
              maxLength={80}
              value={reviewForm.title}
              onChange={(event) => setReviewForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="How it arrived, how it shoots"
            />
          </Field>
          <Field label="Review" htmlFor="review-body" hint="Up to 1200 characters">
            <Textarea
              id="review-body"
              maxLength={1200}
              value={reviewForm.body}
              onChange={(event) => setReviewForm((prev) => ({ ...prev, body: event.target.value }))}
              placeholder="Condition versus the listing, packing, how it has performed."
            />
          </Field>
          {reviewError && <p className="field-error">{reviewError}</p>}
          <p className="text-caption text-muted">Reviewed on {formatDate(new Date().toISOString())} · Verified purchase</p>
        </div>
      </Modal>
    </>
  )
}
