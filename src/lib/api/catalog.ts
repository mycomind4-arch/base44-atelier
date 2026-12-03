import type {
  BrowseFilters, BrowseResult, Category, Condition, Product, ProductView, Review, Shop, SortKey,
} from '@/types'
import { slugify } from '@/data/seed'
import { delay, getDb, mutate, nowIso, uid } from './db'
import { requireUser } from './auth'
import { ApiError, recalcProductRating, toProductView, uniqueSlug, visibleProducts } from './shared'

const haystack = (p: ProductView) =>
  [p.title, p.description, p.tags.join(' '), p.brand ?? '', p.shop.name, p.category.name]
    .join(' ')
    .toLowerCase()

const matchesTerms = (p: ProductView, terms: string[]) => {
  if (terms.length === 0) return true
  const hay = haystack(p)
  return terms.every((term) => hay.includes(term))
}

const sortProducts = (items: ProductView[], sort: SortKey): ProductView[] => {
  const list = [...items]
  const byNewest = (a: ProductView, b: ProductView) => +new Date(b.created_at) - +new Date(a.created_at)
  switch (sort) {
    case 'price-asc':
      return list.sort((a, b) => a.price_cents - b.price_cents || byNewest(a, b))
    case 'price-desc':
      return list.sort((a, b) => b.price_cents - a.price_cents || byNewest(a, b))
    case 'rating':
      return list.sort((a, b) => b.rating_avg - a.rating_avg || byNewest(a, b))
    case 'reviews':
      return list.sort((a, b) => b.review_count - a.review_count || byNewest(a, b))
    case 'newest':
      return list.sort(byNewest)
    case 'featured':
    default:
      return list.sort(
        (a, b) => Number(b.is_featured) - Number(a.is_featured) || b.rating_avg - a.rating_avg || byNewest(a, b),
      )
  }
}

const dollars = (cents: number) => Math.round(cents / 100)

export async function browseProducts(filters: BrowseFilters = {}): Promise<BrowseResult> {
  const db = getDb()
  const all = visibleProducts().map(toProductView)
  const terms = (filters.q ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  const qFiltered = all.filter((p) => matchesTerms(p, terms))

  const categoryPool = filters.category?.length
    ? qFiltered.filter((p) => filters.category!.includes(p.category.slug))
    : qFiltered
  const prices = categoryPool.map((p) => p.price_cents)
  const priceBounds = {
    min: prices.length ? Math.floor(Math.min(...prices) / 100) : 0,
    max: prices.length ? Math.ceil(Math.max(...prices) / 100) : 2500,
  }

  let items = qFiltered
  if (filters.category?.length) items = items.filter((p) => filters.category!.includes(p.category.slug))
  if (filters.condition?.length) items = items.filter((p) => filters.condition!.includes(p.condition))
  if (typeof filters.minPrice === 'number') items = items.filter((p) => p.price_cents >= filters.minPrice! * 100)
  if (typeof filters.maxPrice === 'number') items = items.filter((p) => p.price_cents <= filters.maxPrice! * 100)
  if (filters.rating) items = items.filter((p) => p.rating_avg >= filters.rating!)
  if (filters.shop?.length) items = items.filter((p) => filters.shop!.includes(p.shop.slug))
  if (filters.tags?.length) items = items.filter((p) => filters.tags!.some((tag) => p.tags.includes(tag)))
  if (filters.inStock) items = items.filter((p) => p.stock > 0)
  if (filters.onSale) items = items.filter((p) => (p.compare_at_price_cents ?? 0) > p.price_cents)

  const sorted = sortProducts(items, filters.sort ?? 'featured')
  const perPage = filters.perPage ?? 12
  const pageCount = Math.max(1, Math.ceil(sorted.length / perPage))
  const page = Math.min(Math.max(1, filters.page ?? 1), pageCount)
  const pageItems = sorted.slice((page - 1) * perPage, page * perPage)

  const countBy = (key: (p: ProductView) => string) => {
    const map = new Map<string, number>()
    qFiltered.forEach((p) => map.set(key(p), (map.get(key(p)) ?? 0) + 1))
    return map
  }
  const catCounts = countBy((p) => p.category.slug)
  const shopCounts = countBy((p) => p.shop.slug)
  const tagMap = new Map<string, number>()
  qFiltered.forEach((p) => p.tags.forEach((tag) => tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1)))

  await delay(70)

  return {
    items: pageItems,
    total: sorted.length,
    page,
    perPage,
    pageCount,
    priceBounds,
    categoryCounts: db.categories
      .filter((c) => c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({ slug: c.slug, name: c.name, count: catCounts.get(c.slug) ?? 0 })),
    shopCounts: db.shops
      .filter((s) => !s.is_closed)
      .map((s) => ({ slug: s.slug, name: s.name, count: shopCounts.get(s.slug) ?? 0 }))
      .filter((s) => s.count > 0)
      .sort((a, b) => a.name.localeCompare(b.name)),
    tagCounts: [...tagMap.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
      .slice(0, 20),
  }
}

export async function getProductBySlug(slug: string): Promise<ProductView | null> {
  const product = getDb().products.find((p) => p.slug === slug && p.status === 'active')
  await delay(50)
  return product ? toProductView(product) : null
}

export async function getProductById(id: string): Promise<ProductView | null> {
  const product = getDb().products.find((p) => p.id === id)
  return product ? toProductView(product) : null
}

export async function getShopBySlug(slug: string): Promise<Shop | null> {
  const shop = getDb().shops.find((s) => s.slug === slug && !s.is_closed)
  await delay(40)
  return shop ?? null
}

export async function listShops(): Promise<(Shop & { listing_count: number; rating_avg: number })[]> {
  const db = getDb()
  const items = visibleProducts()
  await delay(50)
  return db.shops
    .filter((s) => !s.is_closed)
    .map((shop) => {
      const own = items.filter((p) => p.shop_id === shop.id)
      const ratings = own.filter((p) => p.review_count > 0)
      return {
        ...shop,
        listing_count: own.length,
        rating_avg: ratings.length
          ? Math.round((ratings.reduce((sum, p) => sum + p.rating_avg * p.review_count, 0) / ratings.reduce((sum, p) => sum + p.review_count, 0)) * 10) / 10
          : 0,
      }
    })
}

export async function listCategories(): Promise<Category[]> {
  const db = getDb()
  await delay(30)
  return [...db.categories].filter((c) => c.is_active).sort((a, b) => a.sort_order - b.sort_order)
}

export async function listAllCategories(): Promise<Category[]> {
  return [...getDb().categories].sort((a, b) => a.sort_order - b.sort_order)
}

export interface CategoryInput {
  id?: string
  name: string
  slug?: string
  description: string
  image_url: string
  sort_order: number
  is_active: boolean
}

export async function saveCategory(input: CategoryInput): Promise<Category> {
  requireUser()
  const db = getDb()
  const user = requireUser()
  if (user.role !== 'owner') throw new ApiError('Only the marketplace owner can manage categories.', 'forbidden')
  if (!input.name.trim()) throw new ApiError('Category name is required.', 'invalid')
  const slug = input.slug?.trim() || slugify(input.name)
  if (db.categories.some((c) => c.slug === slug && c.id !== input.id)) {
    throw new ApiError('That slug is already in use.', 'invalid')
  }
  return mutate(() => {
    if (input.id) {
      const existing = db.categories.find((c) => c.id === input.id)!
      Object.assign(existing, { ...input, slug })
      return { ...existing }
    }
    const created: Category = {
      id: uid('cat'),
      name: input.name,
      slug,
      description: input.description,
      image_url: input.image_url,
      sort_order: input.sort_order,
      is_active: input.is_active,
    }
    db.categories.push(created)
    return { ...created }
  })
}

export async function deleteCategory(id: string, reassignTo?: string): Promise<void> {
  const user = requireUser()
  if (user.role !== 'owner') throw new ApiError('Only the marketplace owner can manage categories.', 'forbidden')
  const db = getDb()
  const used = db.products.filter((p) => p.category_id === id)
  if (used.length > 0 && !reassignTo) {
    throw new ApiError('Reassign this category’s listings before deleting it.', 'category_in_use')
  }
  mutate(() => {
    if (reassignTo) db.products.forEach((p) => { if (p.category_id === id) p.category_id = reassignTo })
    db.categories = db.categories.filter((c) => c.id !== id)
  })
}

export async function reorderCategories(ids: string[]): Promise<void> {
  const user = requireUser()
  if (user.role !== 'owner') throw new ApiError('Only the marketplace owner can manage categories.', 'forbidden')
  mutate((db) => {
    ids.forEach((id, index) => {
      const cat = db.categories.find((c) => c.id === id)
      if (cat) cat.sort_order = index + 1
    })
  })
}

/* ------------------------------- shops ------------------------------- */

export interface ShopInput {
  name: string
  slug: string
  tagline: string
  description: string
  location: string
  logo_url?: string
  banner_url?: string
  accent_color: string
  dispatch_window: string
  returns_policy: string
}

export async function getShopForOwner(): Promise<Shop | null> {
  const user = requireUser()
  return getDb().shops.find((s) => s.owner_id === user.id) ?? null
}

export async function createShop(input: ShopInput): Promise<Shop> {
  const user = requireUser()
  const db = getDb()
  if (db.shops.some((s) => s.owner_id === user.id && !s.is_closed)) {
    throw new ApiError('You already have a shop.', 'shop_exists')
  }
  const name = input.name.trim()
  if (name.length < 3 || name.length > 40) throw new ApiError('Shop name must be 3–40 characters.', 'invalid')
  if (input.tagline.length > 80) throw new ApiError('Tagline must be 80 characters or fewer.', 'invalid')
  if (input.description.length > 600) throw new ApiError('Description must be 600 characters or fewer.', 'invalid')
  const slug = input.slug.trim() || slugify(name)
  if (db.shops.some((s) => s.slug === slug)) throw new ApiError('That shop URL is taken.', 'slug_taken')

  return mutate(() => {
    const shop: Shop = {
      id: uid('shop'),
      owner_id: user.id,
      name,
      slug,
      tagline: input.tagline,
      description: input.description,
      logo_url: input.logo_url ?? '',
      banner_url: input.banner_url ?? '/img/b2.webp',
      accent_color: input.accent_color,
      location: input.location,
      dispatch_window: input.dispatch_window || 'Ships in 2–3 business days',
      returns_policy: input.returns_policy || '14-day returns, buyer covers return shipping.',
      is_demo: false,
      created_at: nowIso(),
    }
    db.shops.push(shop)
    const profile = db.profiles.find((p) => p.id === user.id)!
    if (profile.role === 'buyer') profile.role = 'seller'
    return { ...shop }
  })
}

export async function isSlugAvailable(slug: string, shopId?: string): Promise<boolean> {
  const clean = slugify(slug)
  if (!clean) return false
  return !getDb().shops.some((s) => s.slug === clean && s.id !== shopId)
}

export async function updateShop(shopId: string, patch: Partial<ShopInput>): Promise<Shop> {
  const user = requireUser()
  const db = getDb()
  const shop = db.shops.find((s) => s.id === shopId)
  if (!shop) throw new ApiError('Shop not found.', 'not_found')
  if (shop.owner_id !== user.id && user.role !== 'owner') throw new ApiError('That shop is not yours.', 'forbidden')
  if (patch.name !== undefined && (patch.name.trim().length < 3 || patch.name.trim().length > 40)) {
    throw new ApiError('Shop name must be 3–40 characters.', 'invalid')
  }
  if (patch.slug && db.shops.some((s) => s.slug === patch.slug && s.id !== shopId)) {
    throw new ApiError('That shop URL is taken.', 'slug_taken')
  }
  return mutate(() => {
    Object.assign(shop, patch)
    return { ...shop }
  })
}

export async function closeShop(shopId: string): Promise<void> {
  const user = requireUser()
  const db = getDb()
  const shop = db.shops.find((s) => s.id === shopId)
  if (!shop || (shop.owner_id !== user.id && user.role !== 'owner')) throw new ApiError('That shop is not yours.', 'forbidden')
  mutate(() => {
    shop.is_closed = true
    db.products.forEach((p) => { if (p.shop_id === shopId) p.status = 'archived' })
  })
}

/* ----------------------------- products ----------------------------- */

export interface ProductInput {
  shop_id: string
  title: string
  description: string
  price_cents: number
  compare_at_price_cents?: number | null
  category_id: string
  tags: string[]
  brand?: string | null
  condition: Condition
  year_estimate?: number | null
  included_accessories?: string | null
  stock: number
  images: string[]
  status: 'draft' | 'active'
  free_shipping: boolean
}

function validateProduct(input: ProductInput) {
  const title = input.title.trim()
  if (title.length < 3 || title.length > 100) throw new ApiError('Title must be 3–100 characters.', 'invalid')
  if (!Number.isFinite(input.price_cents) || input.price_cents <= 0) throw new ApiError('Price must be greater than zero.', 'invalid')
  if (input.compare_at_price_cents != null && input.compare_at_price_cents <= input.price_cents) {
    throw new ApiError('Compare-at price must be higher than the price.', 'invalid')
  }
  if (input.tags.length > 8) throw new ApiError('Use at most 8 tags.', 'invalid')
  if (input.images.length > 6) throw new ApiError('Use at most 6 images.', 'invalid')
  if (input.stock < 0) throw new ApiError('Stock cannot be negative.', 'invalid')
  if (!getDb().categories.some((c) => c.id === input.category_id)) throw new ApiError('Choose a category.', 'invalid')
  if (input.year_estimate != null) {
    const year = new Date().getFullYear()
    if (input.year_estimate < 1900 || input.year_estimate > year) throw new ApiError('Year must be between 1900 and now.', 'invalid')
  }
}

export async function listSellerProducts(sellerId: string, opts: { status?: string; q?: string; sort?: string } = {}) {
  const db = getDb()
  let items = db.products.filter((p) => p.seller_id === sellerId)
  if (opts.status && opts.status !== 'all') items = items.filter((p) => p.status === opts.status)
  if (opts.q) {
    const term = opts.q.toLowerCase()
    items = items.filter((p) => p.title.toLowerCase().includes(term))
  }
  const sort = opts.sort ?? 'newest'
  items = [...items].sort((a, b) => {
    if (sort === 'price') return b.price_cents - a.price_cents
    if (sort === 'stock') return a.stock - b.stock
    return +new Date(b.updated_at) - +new Date(a.updated_at)
  })
  await delay(60)
  return items.map(toProductView)
}

export async function getSellerProduct(id: string): Promise<ProductView | null> {
  const user = requireUser()
  const db = getDb()
  const product = db.products.find((p) => p.id === id)
  if (!product) return null
  const shop = db.shops.find((s) => s.id === product.shop_id)
  const isOwner = product.seller_id === user.id || shop?.owner_id === user.id || user.role === 'owner'
  if (!isOwner) throw new ApiError('This listing belongs to another seller.', 'forbidden')
  return toProductView(product)
}

export async function saveProduct(input: ProductInput & { id?: string }): Promise<ProductView> {
  const user = requireUser()
  const db = getDb()
  const shop = db.shops.find((s) => s.id === input.shop_id)
  if (!shop) throw new ApiError('Shop not found.', 'not_found')
  if (shop.owner_id !== user.id && user.role !== 'owner') throw new ApiError('That shop is not yours.', 'forbidden')
  validateProduct(input)

  return mutate(() => {
    const now = nowIso()
    if (input.id) {
      const existing = db.products.find((p) => p.id === input.id)
      if (!existing) throw new ApiError('Listing not found.', 'not_found')
      if (existing.seller_id !== user.id && user.role !== 'owner') throw new ApiError('That listing is not yours.', 'forbidden')
      const slugBase = slugify(input.title)
      Object.assign(existing, {
        ...input,
        slug: existing.title === input.title ? existing.slug : uniqueSlug(slugBase, db.products.filter((p) => p.id !== existing.id).map((p) => p.slug)),
        updated_at: now,
      })
      return toProductView(existing)
    }
    const created: Product = {
      id: uid('prd'),
      shop_id: input.shop_id,
      seller_id: user.id,
      title: input.title.trim(),
      slug: uniqueSlug(slugify(input.title), db.products.map((p) => p.slug)),
      description: input.description,
      price_cents: input.price_cents,
      compare_at_price_cents: input.compare_at_price_cents ?? null,
      currency: 'USD',
      category_id: input.category_id,
      tags: input.tags,
      brand: input.brand ?? null,
      condition: input.condition,
      year_estimate: input.year_estimate ?? null,
      included_accessories: input.included_accessories ?? null,
      stock: input.stock,
      images: input.images,
      status: input.status,
      is_featured: false,
      free_shipping: input.free_shipping,
      rating_avg: 0,
      review_count: 0,
      created_at: now,
      updated_at: now,
    }
    db.products.push(created)
    return toProductView(created)
  })
}

export async function setProductStatus(id: string, status: Product['status']): Promise<void> {
  const user = requireUser()
  mutate((db) => {
    const product = db.products.find((p) => p.id === id)
    if (!product) throw new ApiError('Listing not found.', 'not_found')
    if (product.seller_id !== user.id && user.role !== 'owner') throw new ApiError('That listing is not yours.', 'forbidden')
    product.status = status
    product.updated_at = nowIso()
  })
}

export async function duplicateProduct(id: string): Promise<ProductView> {
  const user = requireUser()
  return mutate((db) => {
    const product = db.products.find((p) => p.id === id)
    if (!product) throw new ApiError('Listing not found.', 'not_found')
    if (product.seller_id !== user.id && user.role !== 'owner') throw new ApiError('That listing is not yours.', 'forbidden')
    const copy: Product = {
      ...product,
      id: uid('prd'),
      title: `${product.title} (copy)`.slice(0, 100),
      slug: uniqueSlug(slugify(`${product.title}-copy`), db.products.map((p) => p.slug)),
      status: 'draft',
      is_featured: false,
      rating_avg: 0,
      review_count: 0,
      created_at: nowIso(),
      updated_at: nowIso(),
    }
    db.products.push(copy)
    return toProductView(copy)
  })
}

export async function deleteProduct(id: string): Promise<void> {
  const user = requireUser()
  mutate((db) => {
    const product = db.products.find((p) => p.id === id)
    if (!product) return
    if (product.seller_id !== user.id && user.role !== 'owner') throw new ApiError('That listing is not yours.', 'forbidden')
    db.products = db.products.filter((p) => p.id !== id)
    db.reviews = db.reviews.filter((r) => r.product_id !== id)
    db.cart_items = db.cart_items.filter((c) => c.product_id !== id)
    db.wishlist_items = db.wishlist_items.filter((w) => w.product_id !== id)
  })
}

/* ---------------------------- discovery ---------------------------- */

export async function getFeaturedProducts(limit = 8): Promise<ProductView[]> {
  const db = getDb()
  const curated = db.settings.featured_product_ids
    .map((id) => db.products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p) && p!.status === 'active')
    .map(toProductView)
  if (curated.length >= 1) return curated.slice(0, limit)
  const fallback = visibleProducts()
    .map(toProductView)
    .sort((a, b) => b.rating_avg - a.rating_avg)
    .slice(0, limit)
  return fallback
}

export async function getNewArrivals(limit = 8): Promise<ProductView[]> {
  return visibleProducts()
    .map(toProductView)
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    .slice(0, limit)
}

export async function getRelatedProducts(product: ProductView, limit = 4): Promise<ProductView[]> {
  const all = visibleProducts().map(toProductView).filter((p) => p.id !== product.id)
  const scored = all
    .map((p) => {
      const sharedTags = p.tags.filter((tag) => product.tags.includes(tag)).length
      const sameCategory = p.category_id === product.category_id ? 1 : 0
      const sameShop = p.shop_id === product.shop_id ? 1 : 0
      const priceGap = Math.abs(p.price_cents - product.price_cents) / Math.max(product.price_cents, 1)
      const proximity = priceGap < 0.35 ? 1 : 0
      return { p, score: sharedTags * 2 + sameCategory * 3 + sameShop + proximity }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.p.rating_avg - a.p.rating_avg)
  const result = scored.slice(0, limit).map((s) => s.p)
  if (result.length >= limit) return result
  const fill = all
    .filter((p) => !result.some((r) => r.id === p.id))
    .sort((a, b) => b.rating_avg - a.rating_avg)
    .slice(0, limit - result.length)
  return [...result, ...fill]
}

export async function getMoreFromShop(product: ProductView, limit = 4): Promise<ProductView[]> {
  return visibleProducts()
    .filter((p) => p.shop_id === product.shop_id && p.id !== product.id)
    .map(toProductView)
    .sort((a, b) => b.rating_avg - a.rating_avg)
    .slice(0, limit)
}

export interface RecommendationContext {
  categoryIds: string[]
  basisLabel: string
}

export async function getRecommendations(context: RecommendationContext, limit = 4): Promise<ProductView[]> {
  const all = visibleProducts().map(toProductView)
  if (context.categoryIds.length) {
    const matching = all
      .filter((p) => context.categoryIds.includes(p.category_id))
      .sort((a, b) => b.rating_avg - a.rating_avg || b.review_count - a.review_count)
    if (matching.length >= limit) return matching.slice(0, limit)
    const rest = all.filter((p) => !context.categoryIds.includes(p.category_id)).sort((a, b) => b.rating_avg - a.rating_avg)
    return [...matching, ...rest].slice(0, limit)
  }
  return all.sort((a, b) => b.rating_avg - a.rating_avg).slice(0, limit)
}

export async function getMarketplaceStats() {
  const db = getDb()
  const shops = db.shops.filter((s) => !s.is_closed).length
  const listings = visibleProducts().length
  const rated = db.products.filter((p) => p.review_count > 0)
  const totalReviews = rated.reduce((sum, p) => sum + p.review_count, 0)
  const weighted = rated.reduce((sum, p) => sum + p.rating_avg * p.review_count, 0)
  return {
    shops,
    listings,
    averageRating: totalReviews ? Math.round((weighted / totalReviews) * 10) / 10 : 0,
    reviewCount: totalReviews,
  }
}

/* ------------------------------ reviews ------------------------------ */

export async function getProductReviews(
  productId: string,
  opts: { rating?: number; sort?: 'newest' | 'highest' | 'lowest' } = {},
): Promise<Review[]> {
  let items = getDb().reviews.filter((r) => r.product_id === productId)
  if (opts.rating) items = items.filter((r) => r.rating === opts.rating)
  const sort = opts.sort ?? 'newest'
  items = [...items].sort((a, b) => {
    if (sort === 'highest') return b.rating - a.rating || +new Date(b.created_at) - +new Date(a.created_at)
    if (sort === 'lowest') return a.rating - b.rating || +new Date(b.created_at) - +new Date(a.created_at)
    return +new Date(b.created_at) - +new Date(a.created_at)
  })
  await delay(40)
  return items
}

export async function getShopReviews(shopId: string): Promise<(Review & { product: Product })[]> {
  const db = getDb()
  const productIds = new Set(db.products.filter((p) => p.shop_id === shopId).map((p) => p.id))
  return db.reviews
    .filter((r) => productIds.has(r.product_id))
    .map((r) => ({ ...r, product: db.products.find((p) => p.id === r.product_id)! }))
    .filter((r) => Boolean(r.product))
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
}

export async function getSellerReviews(sellerId: string): Promise<(Review & { product: Product })[]> {
  const db = getDb()
  const productIds = new Set(db.products.filter((p) => p.seller_id === sellerId).map((p) => p.id))
  return db.reviews
    .filter((r) => productIds.has(r.product_id))
    .map((r) => ({ ...r, product: db.products.find((p) => p.id === r.product_id)! }))
    .filter((r) => Boolean(r.product))
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
}

export interface ReviewInput {
  product_id: string
  order_item_id: string
  rating: number
  title: string
  body: string
}

export async function createReview(input: ReviewInput): Promise<Review> {
  const user = requireUser()
  const db = getDb()
  if (input.rating < 1 || input.rating > 5) throw new ApiError('Choose a rating from 1 to 5.', 'invalid')
  if (input.title.trim().length < 3 || input.title.length > 80) throw new ApiError('Review title must be 3–80 characters.', 'invalid')
  if (input.body.trim().length < 10 || input.body.length > 1200) throw new ApiError('Review must be 10–1200 characters.', 'invalid')

  const item = db.order_items.find((i) => i.id === input.order_item_id)
  const order = db.orders.find((o) => o.id === item?.order_id)
  if (!item || !order || order.buyer_id !== user.id) throw new ApiError('That purchase is not on your account.', 'forbidden')
  if (item.fulfillment_status !== 'delivered') throw new ApiError('You can review this once it is delivered.', 'not_delivered')
  if (item.reviewed) throw new ApiError('You have already reviewed this purchase.', 'already_reviewed')

  return mutate(() => {
    const review: Review = {
      id: uid('rev'),
      product_id: input.product_id,
      order_item_id: input.order_item_id,
      buyer_id: user.id,
      author_name: user.display_name,
      rating: input.rating,
      title: input.title.trim(),
      body: input.body.trim(),
      seller_reply: null,
      seller_replied_at: null,
      created_at: nowIso(),
    }
    db.reviews.push(review)
    item.reviewed = true
    recalcProductRating(input.product_id)
    return review
  })
}

export async function replyToReview(reviewId: string, reply: string): Promise<Review> {
  const user = requireUser()
  const db = getDb()
  const review = db.reviews.find((r) => r.id === reviewId)
  if (!review) throw new ApiError('Review not found.', 'not_found')
  const product = db.products.find((p) => p.id === review.product_id)
  const shop = product ? db.shops.find((s) => s.id === product.shop_id) : undefined
  if (!shop || (shop.owner_id !== user.id && user.role !== 'owner')) throw new ApiError('That review is not on your shop.', 'forbidden')
  if (reply.length > 500) throw new ApiError('Replies are limited to 500 characters.', 'invalid')
  return mutate(() => {
    review.seller_reply = reply.trim()
    review.seller_replied_at = nowIso()
    return { ...review }
  })
}

export async function getReviewableItems(userId: string) {
  const db = getDb()
  const orders = db.orders.filter((o) => o.buyer_id === userId)
  const orderIds = new Set(orders.map((o) => o.id))
  return db.order_items.filter((i) => orderIds.has(i.order_id) && i.fulfillment_status === 'delivered' && !i.reviewed)
}
