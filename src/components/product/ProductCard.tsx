import { Link, useNavigate } from 'react-router-dom'
import { Heart, ShoppingBag } from 'lucide-react'
import type { ProductView } from '@/types'
import { cn } from '@/lib/cn'
import { conditionLabel, stockLabel } from '@/lib/format'
import { useCart } from '@/contexts/CartContext'
import { useWishlist } from '@/contexts/WishlistContext'
import { useAuth } from '@/contexts/AuthContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { useToast } from '@/contexts/ToastContext'
import { Badge, Button, ImageFrame, Rating } from '@/components/ui/primitives'
import { Highlight, snippet } from './Highlight'

interface Props {
  product: ProductView
  layout?: 'grid' | 'list'
  query?: string
  priority?: boolean
}

export function ProductCard({ product, layout = 'grid', query, priority }: Props) {
  const { add } = useCart()
  const { has, toggle } = useWishlist()
  const { profile } = useAuth()
  const { format } = useCurrency()
  const { toast } = useToast()
  const navigate = useNavigate()
  const saved = has(product.id)
  const onSale = (product.compare_at_price_cents ?? 0) > product.price_cents
  const soldOut = product.stock <= 0

  const handleAdd = async () => {
    try {
      await add(product.id, 1)
      toast('Added to your cart.', {
        action: { label: 'View cart', onClick: () => navigate('/cart') },
      })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not add that item.', { variant: 'error' })
    }
  }

  const handleWishlist = async () => {
    if (!profile) {
      toast('Sign in to save items to your wishlist.', {
        variant: 'info',
        action: { label: 'Sign in', onClick: () => navigate(`/signin?next=${encodeURIComponent(`/product/${product.slug}`)}`) },
      })
      return
    }
    try {
      const nowSaved = await toggle(product.id)
      toast(nowSaved ? 'Saved to your wishlist.' : 'Removed from your wishlist.')
    } catch {
      toast('Could not update your wishlist.', { variant: 'error' })
    }
  }

  const heart = (
    <button
      type="button"
      onClick={handleWishlist}
      aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
      aria-pressed={saved}
      className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-pill bg-surface/90 text-ink shadow-card backdrop-blur transition-transform hover:scale-105"
    >
      <Heart size={15} className={cn(saved && 'fill-accent text-accent')} />
    </button>
  )

  const badges = (
    <div className="absolute left-2.5 top-2.5 z-10 flex flex-col items-start gap-1.5">
      <Badge tone="outline" className="bg-surface/90 backdrop-blur">{conditionLabel[product.condition]}</Badge>
      {onSale && <Badge tone="accent" className="bg-accent text-accent-ink">Sale</Badge>}
      {soldOut && <Badge tone="neutral" className="bg-ink text-bg">Sold out</Badge>}
    </div>
  )

  if (layout === 'list') {
    return (
      <article className="group relative flex gap-4 rounded-md border border-line bg-surface p-3 shadow-card transition-all duration-200 ease-atelier hover:shadow-lift sm:p-4">
        <Link to={`/product/${product.slug}`} className="relative block w-28 shrink-0 sm:w-40" tabIndex={-1} aria-hidden>
          <ImageFrame src={product.images[0]} alt={product.title} ratio="aspect-[4/5]" />
          {badges}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-caption text-muted">{product.shop.name}</p>
          <h3 className="mt-1 text-body font-medium leading-snug">
            <Link to={`/product/${product.slug}`} className="transition-colors hover:text-accent">
              <Highlight text={product.title} query={query} />
            </Link>
          </h3>
          <p className="mt-1.5 hidden text-small text-muted sm:block">
            {query ? <Highlight text={snippet(product.description, query)} query={query} /> : snippet(product.description, undefined, 150)}
          </p>
          <div className="mt-1.5 flex items-center gap-3">
            <Rating value={product.rating_avg} count={product.review_count} />
            <span className="text-caption text-muted">{stockLabel(product.stock)}</span>
          </div>
          <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
            <div>
              <p className="font-display text-[1.25rem] leading-none">{format(product.price_cents)}</p>
              {onSale && (
                <p className="mt-1 text-caption text-muted line-through">{format(product.compare_at_price_cents ?? 0)}</p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" size="sm" onClick={handleWishlist} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}>
                <Heart size={14} className={cn(saved && 'fill-accent text-accent')} />
              </Button>
              <Button size="sm" onClick={handleAdd} disabled={soldOut}>
                <ShoppingBag size={14} /> {soldOut ? 'Sold out' : 'Add to cart'}
              </Button>
            </div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative overflow-hidden rounded-md">
        <Link to={`/product/${product.slug}`} aria-label={product.title}>
          <ImageFrame
            src={product.images[0]}
            alt={product.title}
            ratio="aspect-[4/5]"
            priority={priority}
            imgClassName="transition-transform duration-500 ease-atelier group-hover:scale-[1.02]"
          />
        </Link>
        {badges}
        {heart}
        {!soldOut && (
          <div className="absolute inset-x-2.5 bottom-2.5 translate-y-2 opacity-0 transition-all duration-200 ease-atelier group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100 max-md:translate-y-0 max-md:opacity-100">
            <Button size="sm" fullWidth onClick={handleAdd} className="shadow-lift">
              <ShoppingBag size={14} /> Quick add
            </Button>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-1 flex-col">
        <p className="text-caption text-muted">{product.shop.name}</p>
        <h3 className="mt-1 text-small font-medium leading-snug">
          <Link to={`/product/${product.slug}`} className="clamp-2 transition-colors hover:text-accent">
            <Highlight text={product.title} query={query} />
          </Link>
        </h3>
        <div className="mt-1.5">
          <Rating value={product.rating_avg} count={product.review_count} size={13} />
        </div>
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <p className="font-display text-[1.0625rem] leading-none">{format(product.price_cents)}</p>
          {onSale && <p className="text-caption text-muted line-through">{format(product.compare_at_price_cents ?? 0)}</p>}
        </div>
        {product.stock > 0 && product.stock < 3 && (
          <p className="mt-1 text-caption text-danger">{stockLabel(product.stock)}</p>
        )}
      </div>
    </article>
  )
}

export function ProductGrid({ products, query }: { products: ProductView[]; query?: string }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} query={query} priority={index < 4} />
      ))}
    </div>
  )
}
