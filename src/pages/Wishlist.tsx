import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { getProductById } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useWishlist } from '@/contexts/WishlistContext'
import { useCart } from '@/contexts/CartContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { useToast } from '@/contexts/ToastContext'
import { conditionLabel, stockLabel } from '@/lib/format'
import { Seo } from '@/components/layout/Seo'
import { Badge, Button, EmptyState, ImageFrame, Skeleton } from '@/components/ui/primitives'

export default function Wishlist() {
  const { profile } = useAuth()
  const { ids, toggle } = useWishlist()
  const { add } = useCart()
  const { format } = useCurrency()
  const { toast } = useToast()
  const key = ids.join('|')
  const { data, loading } = useAsync(
    async () => (await Promise.all(ids.map((id) => getProductById(id)))).filter(Boolean),
    [key],
  )

  return (
    <>
      <Seo title="Your wishlist" description="Saved listings from across the marketplace." />
      <div className="container-page py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Account</p>
            <h1 className="mt-1.5 text-h1">Wishlist</h1>
          </div>
          <Link to="/account" className="text-small text-muted hover:text-ink">Profile</Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-md" />)}
            </div>
          ) : !data?.length ? (
            <EmptyState
              icon={<Heart size={20} strokeWidth={1.5} />}
              title="Nothing saved yet"
              description="Use the heart on any listing to keep it here. We use your saved categories to shape recommendations."
              action={<Link to="/browse"><Button>Browse listings</Button></Link>}
            />
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((product) => (
                <li key={product!.id} className="flex flex-col overflow-hidden rounded-md border border-line bg-surface">
                  <Link to={`/product/${product!.slug}`}>
                    <ImageFrame src={product!.images[0]} alt={product!.title} ratio="aspect-[4/3]" rounded="rounded-none" />
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-caption text-muted">{product!.shop.name}</p>
                    <Link to={`/product/${product!.slug}`} className="mt-1 text-small font-medium hover:text-accent clamp-2">{product!.title}</Link>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Badge tone="outline">{conditionLabel[product!.condition]}</Badge>
                      <span className="text-caption text-muted">{stockLabel(product!.stock)}</span>
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                      <p className="font-display text-[1.0625rem]">{format(product!.price_cents)}</p>
                      <div className="flex gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={async () => {
                            await toggle(product!.id)
                            toast('Removed from your wishlist.')
                          }}
                        >
                          Remove
                        </Button>
                        <Button
                          size="sm"
                          disabled={product!.stock <= 0}
                          onClick={async () => {
                            await add(product!.id, 1)
                            toast('Added to your cart.')
                          }}
                        >
                          Add
                        </Button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
