import type { OrderStatus, PlatformSettings, Profile, Role, UserStatus } from '@/types'
import { delay, getDb, mutate, nowIso } from './db'
import { requireUser } from './auth'
import { ApiError, findProfile, toProductView, visibleProducts } from './shared'

const DAY_MS = 86_400_000

export async function getSettings(): Promise<PlatformSettings> {
  return { ...getDb().settings }
}

export async function updateSettings(patch: Partial<PlatformSettings>): Promise<PlatformSettings> {
  const user = requireUser()
  if (user.role !== 'owner') throw new ApiError('Only the marketplace owner can change settings.', 'forbidden')
  if (patch.site_name !== undefined && !patch.site_name.trim()) throw new ApiError('Site name cannot be empty.', 'invalid')
  if (patch.support_email !== undefined && patch.support_email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(patch.support_email)) {
    throw new ApiError('Enter a valid support email.', 'invalid')
  }
  const updated = mutate((db) => {
    db.settings = { ...db.settings, ...patch, updated_at: nowIso() }
    return { ...db.settings }
  })
  await delay(80)
  return updated
}

export interface AdminUserRow extends Profile {
  listing_count: number
  order_count: number
}

export async function listUsers(): Promise<AdminUserRow[]> {
  const user = requireUser()
  if (user.role !== 'owner') throw new ApiError('Only the marketplace owner can manage users.', 'forbidden')
  const db = getDb()
  await delay(50)
  return db.profiles.map((profile) => ({
    ...profile,
    listing_count: db.products.filter((p) => p.seller_id === profile.id).length,
    order_count: db.orders.filter((o) => o.buyer_id === profile.id).length,
  }))
}

export async function setUserRole(userId: string, role: Role): Promise<void> {
  const actor = requireUser()
  if (actor.role !== 'owner') throw new ApiError('Only the marketplace owner can change roles.', 'forbidden')
  if (actor.id === userId) throw new ApiError('You cannot change your own role.', 'self')
  mutate((db) => {
    const profile = db.profiles.find((p) => p.id === userId)
    if (!profile) throw new ApiError('User not found.', 'not_found')
    profile.role = role
  })
}

export async function setUserStatus(userId: string, status: UserStatus, _reason?: string): Promise<void> {
  const actor = requireUser()
  if (actor.role !== 'owner') throw new ApiError('Only the marketplace owner can suspend accounts.', 'forbidden')
  if (actor.id === userId) throw new ApiError('You cannot suspend your own account.', 'self')
  mutate((db) => {
    const profile = db.profiles.find((p) => p.id === userId)
    if (!profile) throw new ApiError('User not found.', 'not_found')
    profile.status = status
  })
}

export interface AdminStats {
  gmv_cents: number
  gmv_prev_cents: number
  order_count: number
  order_count_prev: number
  active_listings: number
  listings_prev: number
  users: number
  users_prev: number
  revenue_trend: { label: string; revenue: number }[]
  orders_by_category: { name: string; orders: number }[]
  top_shops: { id: string; name: string; slug: string; revenue_cents: number; orders: number; rating: number }[]
  top_products: { id: string; title: string; image: string; units: number; revenue_cents: number }[]
  activity: { id: string; kind: 'listing' | 'order' | 'signup'; label: string; detail: string; at: string }[]
  low_stock: { id: string; title: string; stock: number; slug: string }[]
}

export async function getAdminStats(): Promise<AdminStats> {
  const user = requireUser()
  if (user.role !== 'owner') throw new ApiError('Only the marketplace owner can see platform analytics.', 'forbidden')
  const db = getDb()
  const now = Date.now()
  const active = db.orders.filter((o) => o.status !== 'cancelled')
  const within = (iso: string, from: number, to: number) => {
    const age = (now - new Date(iso).getTime()) / DAY_MS
    return age >= from && age < to
  }

  const gmv_cents = active.reduce((sum, o) => sum + o.total_cents, 0)
  const gmv_prev_cents = active.filter((o) => within(o.placed_at, 30, 60)).reduce((sum, o) => sum + o.total_cents, 0)
  const order_count = active.length
  const order_count_prev = active.filter((o) => within(o.placed_at, 30, 60)).length
  const live = visibleProducts()

  const revenue_trend: { label: string; revenue: number }[] = []
  for (let w = 11; w >= 0; w -= 1) {
    const start = now - (w + 1) * 7 * DAY_MS
    const end = now - w * 7 * DAY_MS
    const total = active.reduce((acc, o) => {
      const placed = new Date(o.placed_at).getTime()
      return placed >= start && placed < end ? acc + o.total_cents : acc
    }, 0)
    revenue_trend.push({
      label: new Date(end).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue: total / 100,
    })
  }

  const categoryOrders = new Map<string, Set<string>>()
  db.order_items.forEach((item) => {
    const product = db.products.find((p) => p.id === item.product_id)
    const category = db.categories.find((c) => c.id === product?.category_id)
    if (!category) return
    const set = categoryOrders.get(category.name) ?? new Set<string>()
    set.add(item.order_id)
    categoryOrders.set(category.name, set)
  })

  const shopRows = db.shops.map((shop) => {
    const items = db.order_items.filter((i) => i.shop_id === shop.id)
    const orderIds = new Set(items.map((i) => i.id && i.order_id))
    const revenue = items
      .filter((i) => db.orders.find((o) => o.id === i.order_id)?.status !== 'cancelled')
      .reduce((sum, i) => sum + i.unit_price_cents * i.quantity, 0)
    const products = db.products.filter((p) => p.shop_id === shop.id && p.review_count > 0)
    const reviews = products.reduce((sum, p) => sum + p.review_count, 0)
    const rating = reviews
      ? Math.round((products.reduce((sum, p) => sum + p.rating_avg * p.review_count, 0) / reviews) * 10) / 10
      : 0
    return { id: shop.id, name: shop.name, slug: shop.slug, revenue_cents: revenue, orders: orderIds.size, rating }
  })

  const productTotals = new Map<string, { units: number; revenue_cents: number }>()
  db.order_items.forEach((item) => {
    const order = db.orders.find((o) => o.id === item.order_id)
    if (!order || order.status === 'cancelled') return
    const entry = productTotals.get(item.product_id) ?? { units: 0, revenue_cents: 0 }
    entry.units += item.quantity
    entry.revenue_cents += item.unit_price_cents * item.quantity
    productTotals.set(item.product_id, entry)
  })

  const activity: AdminStats['activity'] = [
    ...db.products.slice(-6).map((p) => ({
      id: `act_p_${p.id}`,
      kind: 'listing' as const,
      label: 'New listing',
      detail: `${p.title} · ${db.shops.find((s) => s.id === p.shop_id)?.name ?? 'Shop'}`,
      at: p.created_at,
    })),
    ...db.orders.slice(-6).map((o) => ({
      id: `act_o_${o.id}`,
      kind: 'order' as const,
      label: `Order ${o.order_number}`,
      detail: `${findProfile(o.buyer_id)?.display_name ?? 'Buyer'} · ${(o.total_cents / 100).toFixed(2)} USD`,
      at: o.placed_at,
    })),
    ...db.profiles.slice(-6).map((p) => ({
      id: `act_u_${p.id}`,
      kind: 'signup' as const,
      label: 'New account',
      detail: `${p.display_name} · ${p.role}`,
      at: p.created_at,
    })),
  ]
    .sort((a, b) => +new Date(b.at) - +new Date(a.at))
    .slice(0, 10)

  await delay(70)

  return {
    gmv_cents,
    gmv_prev_cents,
    order_count,
    order_count_prev,
    active_listings: live.length,
    listings_prev: Math.max(0, live.length - 3),
    users: db.profiles.length,
    users_prev: Math.max(0, db.profiles.length - 2),
    revenue_trend,
    orders_by_category: db.categories.map((c) => ({ name: c.name, orders: categoryOrders.get(c.name)?.size ?? 0 })),
    top_shops: shopRows.sort((a, b) => b.revenue_cents - a.revenue_cents).slice(0, 5),
    top_products: [...productTotals.entries()]
      .map(([id, totals]) => {
        const product = db.products.find((p) => p.id === id)
        return product
          ? { id, title: product.title, image: product.images[0] ?? '', units: totals.units, revenue_cents: totals.revenue_cents }
          : null
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .sort((a, b) => b.revenue_cents - a.revenue_cents)
      .slice(0, 5),
    activity,
    low_stock: live
      .filter((p) => p.stock <= 2)
      .map((p) => ({ id: p.id, title: p.title, stock: p.stock, slug: p.slug }))
      .slice(0, 6),
  }
}

export async function getAdminOrders(): Promise<{ id: string; number: string; buyer: string; total_cents: number; status: OrderStatus; placed_at: string }[]> {
  const user = requireUser()
  if (user.role !== 'owner') throw new ApiError('Only the marketplace owner can see orders.', 'forbidden')
  return getDb()
    .orders.map((o) => ({
      id: o.id,
      number: o.order_number,
      buyer: findProfile(o.buyer_id)?.display_name ?? 'Buyer',
      total_cents: o.total_cents,
      status: o.status,
      placed_at: o.placed_at,
    }))
    .sort((a, b) => +new Date(b.placed_at) - +new Date(a.placed_at))
}

export async function getTopRatedProducts(limit = 4) {
  return visibleProducts()
    .map(toProductView)
    .sort((a, b) => b.rating_avg - a.rating_avg || b.review_count - a.review_count)
    .slice(0, limit)
}
