import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Compass, Mail, Search, ShieldCheck, Sparkles, Store } from 'lucide-react'
import type { ProductView, Shop } from '@/types'
import {
  getFeaturedProducts, getMarketplaceStats, getNewArrivals, getProductById, getRecommendations, listCategories, listShops,
} from '@/lib/api'
import { useAsync, useReveal } from '@/lib/hooks'
import { useSettings } from '@/contexts/SettingsContext'
import { useCart } from '@/contexts/CartContext'
import { useWishlist } from '@/contexts/WishlistContext'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { emailValid } from '@/lib/validation'
import { formatNumber } from '@/lib/format'
import { Seo } from '@/components/layout/Seo'
import { Button, EmptyState, ImageFrame, Input, Skeleton } from '@/components/ui/primitives'
import { ProductCard } from '@/components/product/ProductCard'
import { ShopCard } from '@/components/product/ShopCard'
import { SectionHeader } from '@/components/product/SectionHeader'

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useReveal<HTMLDivElement>()
  return <div ref={ref} className={`reveal ${className ?? ''}`}>{children}</div>
}

function CardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="aspect-[4/5] w-full rounded-md" />
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-16" />
    </div>
  )
}

export default function Home() {
  const { settings } = useSettings()
  const { profile } = useAuth()
  const { lines } = useCart()
  const { ids: wishlistIds } = useWishlist()
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)

  const stats = useAsync(() => getMarketplaceStats(), [])
  const categories = useAsync(() => listCategories(), [])
  const featured = useAsync(() => getFeaturedProducts(8), [])
  const arrivals = useAsync(() => getNewArrivals(8), [])
  const shops = useAsync(() => listShops(), [])
  const featuredIds = useMemo(() => new Set(featured.data?.map((p) => p.id) ?? []), [featured.data])
  const arrivalIds = useMemo(() => new Set(arrivals.data?.map((p) => p.id) ?? []), [arrivals.data])

  const cartKey = lines.map((line) => `${line.product.category_id}:${line.quantity}`).join('|')
  const wishKey = wishlistIds.join('|')

  const recommendations = useAsync<{ items: ProductView[]; basis: string }>(async () => {
    const wishProducts = (await Promise.all(wishlistIds.map((id) => getProductById(id)))).filter(Boolean) as ProductView[]
    const categoryIds = [...new Set([...wishProducts.map((p) => p.category_id), ...lines.map((line) => line.product.category_id)])]
    const allCategories = await listCategories()
    if (categoryIds.length) {
      const names = categoryIds.map((id) => allCategories.find((c) => c.id === id)?.name).filter(Boolean)
      return {
        items: await getRecommendations({ categoryIds, basisLabel: '' }, 4),
        basis: `Because you saved ${names.slice(0, 2).join(' and ')}`,
      }
    }
    // Fall back to the two categories with the most active listings.
    const { browseProducts } = await import('@/lib/api')
    const result = await browseProducts({ perPage: 200 })
    const top = [...result.categoryCounts].sort((a, b) => b.count - a.count).slice(0, 2)
    const ids = top
      .map((entry) => allCategories.find((c) => c.slug === entry.slug)?.id)
      .filter((id): id is string => Boolean(id))
    return {
      items: await getRecommendations({ categoryIds: ids, basisLabel: '' }, 4),
      basis: top.length ? `Popular in ${top.map((t) => t.name).join(' and ')}` : 'Popular right now',
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wishKey, cartKey, profile?.id])

  const hasCatalog = (stats.data?.listings ?? 0) > 0
  const visibility = settings.section_visibility

  const heroStats = [
    { label: 'Shops', value: stats.data ? formatNumber(stats.data.shops) : '—' },
    { label: 'Listings', value: stats.data ? formatNumber(stats.data.listings) : '—' },
    { label: 'Average rating', value: stats.data?.averageRating ? stats.data.averageRating.toFixed(1) : '—' },
  ]

  const submitNewsletter = (event: React.FormEvent) => {
    event.preventDefault()
    if (!emailValid(email)) {
      setEmailError('Enter a valid email address.')
      return
    }
    setEmailError(null)
    setEmail('')
    toast('You are on the list. One letter a month, no more.')
  }

  return (
    <>
      <Seo
        title="Vintage camera & broadcast equipment"
        description={settings.hero_subtitle}
        image={settings.hero_image_url}
      />

      {/* Hero */}
      <section className="border-b border-line bg-surface">
        <div className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
          <div>
            <p className="eyebrow">{settings.hero_eyebrow}</p>
            <h1 className="mt-4 text-hero text-balance">{settings.hero_title}</h1>
            <p className="mt-5 max-w-lg text-body text-muted">{settings.hero_subtitle}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to={settings.primary_cta_href}>
                <Button size="lg">{settings.primary_cta_label}</Button>
              </Link>
              <Link to={settings.secondary_cta_href} className="group inline-flex items-center gap-1.5 text-small text-ink transition-colors hover:text-accent">
                {settings.secondary_cta_label}
                <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-6">
              {heroStats.map((stat) => (
                <div key={stat.label}>
                  <dt className="eyebrow">{stat.label}</dt>
                  <dd className="mt-1 font-display text-[1.5rem] leading-none">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative">
            <ImageFrame
              src={settings.hero_image_url}
              alt="A warm workbench with vintage cameras and lenses laid out on linen"
              ratio="aspect-[4/3] lg:aspect-[16/13]"
              priority
              className="shadow-lift"
            />
            <div className="absolute -bottom-4 left-4 hidden rounded-sm border border-line bg-surface px-4 py-3 shadow-lift sm:block">
              <p className="text-caption text-muted">Every listing</p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-small font-medium">
                <BadgeCheck size={14} className="text-success" /> Condition-graded
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-12 sm:py-16">
        <SectionHeader
          eyebrow="Browse"
          title="Four shelves, carefully kept"
          subtitle="Bodies, glass, studio gear and everything you need to print what you shot."
          action={{ label: 'All listings', to: '/browse' }}
        />
        {categories.loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="aspect-[4/5] rounded-md" />)}
          </div>
        ) : !hasCatalog ? (
          <EmptyState
            title="Catalog coming soon"
            description="The shelves are being photographed and graded. Check back shortly, or open a shop and be the first."
            action={<Link to="/sell"><Button>Open a shop</Button></Link>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.data?.map((category) => {
              const count = stats.data?.listings ?? 0
              return (
                <Reveal key={category.id}>
                  <Link
                    to={`/browse?category=${category.slug}`}
                    className="group relative block overflow-hidden rounded-md border border-line bg-surface"
                  >
                    <ImageFrame
                      src={category.image_url}
                      alt={category.name}
                      ratio="aspect-[4/5]"
                      rounded="rounded-none"
                      imgClassName="transition-transform duration-500 ease-atelier group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" aria-hidden />
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <p className="font-display text-[1.25rem] text-[#F8F3EA]">{category.name}</p>
                      <div className="mt-1 flex items-center justify-between">
                        <p className="text-caption text-[#F8F3EA]/70">{count > 0 ? 'View the shelf' : 'Coming soon'}</p>
                        <ArrowRight size={16} className="text-[#F8F3EA] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
                      </div>
                    </div>
                  </Link>
                </Reveal>
              )
            })}
          </div>
        )}
      </section>

      {/* Featured rail */}
      {visibility.featured && hasCatalog && (
        <section className="border-y border-line bg-surface py-12 sm:py-16">
          <div className="container-page">
            <SectionHeader
              eyebrow="Owner's picks"
              title="Featured this week"
              action={{ label: 'View all', to: '/browse' }}
            />
            <div className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 hide-scrollbar sm:-mx-6 sm:px-6">
              {featured.loading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="w-56 shrink-0"><CardSkeleton /></div>
                  ))
                : featured.data?.map((product) => (
                    <div key={product.id} className="w-56 shrink-0 snap-start sm:w-64">
                      <ProductCard product={product} />
                    </div>
                  ))}
            </div>
          </div>
        </section>
      )}

      {/* How the market works */}
      <section className="bg-surface-2 py-12 sm:py-16">
        <div className="container-page">
          <SectionHeader eyebrow="How the market works" title="Buying old gear, without the guesswork" />
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              { icon: <Compass size={18} strokeWidth={1.5} />, title: 'Discover', copy: 'Filter by condition, price and shop. Every listing is graded on the same four-point scale.' },
              { icon: <Search size={18} strokeWidth={1.5} />, title: 'Inspect the details', copy: 'Real photographs, honest notes on wear, and a seller you can ask before you commit.' },
              { icon: <ShieldCheck size={18} strokeWidth={1.5} />, title: 'Buy with confidence', copy: 'Checkout is simulated here, but the shop policies and review history are real marketplace logic.' },
            ].map((step, index) => (
              <Reveal key={step.title}>
                <div className="h-full rounded-md border border-line bg-surface p-6">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-accent/10 text-accent">{step.icon}</span>
                    <span className="text-caption text-muted">Step {index + 1}</span>
                  </div>
                  <h3 className="mt-4 text-h3">{step.title}</h3>
                  <p className="mt-2 text-small text-muted">{step.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Recommended */}
      {visibility.recommended && (
        <section className="container-page py-12 sm:py-16">
          <SectionHeader
            eyebrow="For you"
            title="Recommended"
            subtitle={recommendations.data?.basis}
          />
          {recommendations.loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => <CardSkeleton key={index} />)}
            </div>
          ) : (
            <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {recommendations.data?.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* New arrivals */}
      {visibility.newArrivals && hasCatalog && (
        <section className="container-page pb-12 sm:pb-16">
          <SectionHeader
            eyebrow="Just in"
            title="New arrivals"
            action={{ label: 'See everything new', to: '/browse?sort=newest' }}
          />
          <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {arrivals.loading
              ? Array.from({ length: 8 }).map((_, index) => <CardSkeleton key={index} />)
              : arrivals.data
                  ?.filter((product) => !featuredIds.has(product.id) || arrivalIds.size <= 4)
                  .slice(0, 8)
                  .map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </section>
      )}

      {/* Shop spotlight */}
      {visibility.shopSpotlight && (
        <section className="border-y border-line bg-surface py-12 sm:py-16">
          <div className="container-page">
            <SectionHeader
              eyebrow="The dealers"
              title="Shops worth following"
              subtitle="Independent dealers and collectors, each with their own specialism and grading habits."
              action={{ label: 'Shop directory', to: '/shops' }}
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shops.loading
                ? Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-64 rounded-md" />)
                : shops.data?.slice(0, 3).map((shop: Shop & { listing_count: number; rating_avg: number }) => (
                    <ShopCard key={shop.id} shop={shop} />
                  ))}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter */}
      {visibility.newsletter && (
        <section className="container-page py-14 sm:py-20">
          <div className="grid items-center gap-8 rounded-md border border-line bg-surface-2 p-8 sm:p-12 lg:grid-cols-2">
            <div>
              <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-accent/12 text-accent">
                <Mail size={18} strokeWidth={1.5} />
              </span>
              <h2 className="mt-4 text-h2 text-balance">One letter a month, mostly cameras</h2>
              <p className="mt-2 max-w-md text-small text-muted">
                New listings from the shops you follow, and the occasional note on how we grade condition.
              </p>
            </div>
            <form onSubmit={submitNewsletter} noValidate className="w-full">
              <label htmlFor="home-newsletter" className="field-label">Email address</label>
              <div className="flex gap-2">
                <Input
                  id="home-newsletter"
                  type="email"
                  value={email}
                  invalid={Boolean(emailError)}
                  onChange={(event) => { setEmail(event.target.value); if (emailError) setEmailError(null) }}
                  placeholder="you@example.com"
                />
                <Button type="submit" className="shrink-0">Join</Button>
              </div>
              {emailError ? <p className="field-error">{emailError}</p> : <p className="field-hint">Unsubscribe whenever. No resale of your address.</p>}
            </form>
          </div>
        </section>
      )}

      <section className="container-page pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-surface px-6 py-5">
          <p className="inline-flex items-center gap-2 text-small text-muted">
            <Sparkles size={15} className="text-accent" /> Have gear to sell? A shop takes about three minutes to open.
          </p>
          <Link to="/sell"><Button variant="secondary" size="sm"><Store size={14} /> Open a shop</Button></Link>
        </div>
      </section>
    </>
  )
}
