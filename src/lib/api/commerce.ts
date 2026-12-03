import type {
  Address, CartLine, FulfillmentStatus, Order, OrderItem, OrderView, Product, WishlistItem,
} from '@/types'
import { delay, getDb, mutate, nowIso, uid } from './db'
import { requireUser } from './auth'
import { ApiError, deriveOrderStatus, findProfile, toProductView } from './shared'

/* -------------------------------- cart -------------------------------- */

function buildLines(userId: string): CartLine[] {
  const db = getDb()
  return db.cart_items
    .filter((c) => c.user_id === userId)
    .map((item) => {
      const product = db.products.find((p) => p.id === item.product_id)
      if (!product) return null
      const view = toProductView(product)
      const quantity = Math.min(item.quantity, Math.max(product.stock, 0))
      return {
        product: view,
        quantity: Math.max(1, quantity),
        line_total_cents: product.price_cents * Math.max(1, quantity),
        price_changed: item.unit_price_cents !== product.price_cents,
        previous_unit_price_cents: item.unit_price_cents,
      } satisfies CartLine
    })
    .filter((line): line is CartLine => Boolean(line))
}

export async function getCart(userId: string): Promise<CartLine[]> {
  await delay(40)
  return buildLines(userId)
}

export function getCartCount(userId: string): number {
  return getDb().cart_items.filter((c) => c.user_id === userId).reduce((sum, c) => sum + c.quantity, 0)
}

export async function addToCart(userId: string, productId: string, quantity = 1): Promise<void> {
  const db = getDb()
  const product = db.products.find((p) => p.id === productId)
  if (!product) throw new ApiError('That listing no longer exists.', 'not_found')
  if (product.status !== 'active') throw new ApiError('That listing is not available.', 'unavailable')
  if (product.stock <= 0) throw new ApiError('That listing is sold out.', 'sold_out')

  mutate(() => {
    const existing = db.cart_items.find((c) => c.user_id === userId && c.product_id === productId)
    if (existing) {
      existing.quantity = Math.min(existing.quantity + quantity, product.stock)
      existing.unit_price_cents = product.price_cents
    } else {
      db.cart_items.push({
        id: uid('cart'),
        user_id: userId,
        product_id: productId,
        quantity: Math.min(quantity, product.stock),
        unit_price_cents: product.price_cents,
        created_at: nowIso(),
      })
    }
  })
}

export async function setCartQuantity(userId: string, productId: string, quantity: number): Promise<void> {
  const db = getDb()
  const product = db.products.find((p) => p.id === productId)
  mutate(() => {
    const item = db.cart_items.find((c) => c.user_id === userId && c.product_id === productId)
    if (!item) return
    if (quantity <= 0) {
      db.cart_items = db.cart_items.filter((c) => c.id !== item.id)
      return
    }
    item.quantity = Math.min(quantity, product?.stock ?? quantity)
  })
}

export async function removeFromCart(userId: string, productId: string): Promise<void> {
  mutate((db) => {
    db.cart_items = db.cart_items.filter((c) => !(c.user_id === userId && c.product_id === productId))
  })
}

export async function clearCart(userId: string): Promise<void> {
  mutate((db) => {
    db.cart_items = db.cart_items.filter((c) => c.user_id !== userId)
  })
}

export async function mergeCart(userId: string, lines: { product_id: string; quantity: number }[]): Promise<void> {
  if (!lines.length) return
  mutate((db) => {
    lines.forEach((line) => {
      const product = db.products.find((p) => p.id === line.product_id)
      if (!product || product.stock <= 0) return
      const existing = db.cart_items.find((c) => c.user_id === userId && c.product_id === line.product_id)
      if (existing) {
        existing.quantity = Math.min(existing.quantity + line.quantity, product.stock)
        existing.unit_price_cents = product.price_cents
      } else {
        db.cart_items.push({
          id: uid('cart'),
          user_id: userId,
          product_id: line.product_id,
          quantity: Math.min(line.quantity, product.stock),
          unit_price_cents: product.price_cents,
          created_at: nowIso(),
        })
      }
    })
  })
}

/* ------------------------------ wishlist ------------------------------ */

export async function getWishlist(userId: string): Promise<WishlistItem[]> {
  await delay(30)
  return getDb().wishlist_items.filter((w) => w.user_id === userId)
}

export function getWishlistIds(userId: string): string[] {
  return getDb().wishlist_items.filter((w) => w.user_id === userId).map((w) => w.product_id)
}

export async function toggleWishlist(userId: string, productId: string): Promise<boolean> {
  return mutate((db) => {
    const existing = db.wishlist_items.find((w) => w.user_id === userId && w.product_id === productId)
    if (existing) {
      db.wishlist_items = db.wishlist_items.filter((w) => w.id !== existing.id)
      return false
    }
    db.wishlist_items.push({ id: uid('wish'), user_id: userId, product_id: productId, created_at: nowIso() })
    return true
  })
}

/* ------------------------------- orders ------------------------------- */

export interface CheckoutInput {
  shipping_address: Address
  note?: string
  card_last4: string
  items: { product_id: string; quantity: number }[]
}

export interface PlaceOrderOptions {
  declined?: boolean
}

export async function placeOrder(input: CheckoutInput, options: PlaceOrderOptions = {}): Promise<Order> {
  const user = requireUser()
  const db = getDb()
  if (!input.items.length) throw new ApiError('Your cart is empty.', 'empty_cart')

  // Server-side validation of stock and totals. The client never decides the price.
  const resolved: { product: Product; quantity: number }[] = []
  for (const line of input.items) {
    const product = db.products.find((p) => p.id === line.product_id)
    if (!product || product.status !== 'active') throw new ApiError('A listing in your cart is no longer available.', 'unavailable')
    if (product.stock < line.quantity) {
      throw new ApiError(`${product.title} has only ${product.stock} left.`, 'out_of_stock')
    }
    resolved.push({ product, quantity: line.quantity })
  }

  await delay(1500)

  if (options.declined) {
    throw new ApiError('Payment declined by issuer. Try the success card.', 'declined')
  }

  return mutate(() => {
    const subtotal = resolved.reduce((sum, line) => sum + line.product.price_cents * line.quantity, 0)
    const allFree = resolved.every((line) => line.product.free_shipping)
    const shipping = allFree || subtotal >= db.settings.free_shipping_threshold_cents ? 0 : db.settings.flat_shipping_cents
    const numbers = db.orders.map((o) => Number(o.order_number.replace('AM-', ''))).filter((n) => Number.isFinite(n))
    const nextNumber = (numbers.length ? Math.max(...numbers) : 1041) + 1
    const placed = nowIso()
    const orderId = uid('ord')

    const order: Order = {
      id: orderId,
      order_number: `AM-${nextNumber}`,
      buyer_id: user.id,
      status: 'processing',
      subtotal_cents: subtotal,
      shipping_cents: shipping,
      total_cents: subtotal + shipping,
      currency: 'USD',
      shipping_address: input.shipping_address,
      note: input.note ?? null,
      payment_status: 'simulated_paid',
      card_last4: input.card_last4.slice(-4),
      placed_at: placed,
      timeline: [{ status: 'paid', at: placed }, { status: 'processing', at: placed }],
    }
    db.orders.push(order)

    resolved.forEach((line, index) => {
      const item: OrderItem = {
        id: `${orderId}_item_${index + 1}`,
        order_id: orderId,
        product_id: line.product.id,
        seller_id: line.product.seller_id,
        shop_id: line.product.shop_id,
        title_snapshot: line.product.title,
        image_snapshot: line.product.images[0] ?? '',
        unit_price_cents: line.product.price_cents,
        quantity: line.quantity,
        fulfillment_status: 'processing',
        reviewed: false,
      }
      db.order_items.push(item)
      // Transactional stock decrement inside the same mutation.
      line.product.stock = Math.max(0, line.product.stock - line.quantity)
    })

    db.cart_items = db.cart_items.filter((c) => c.user_id !== user.id)
    return { ...order }
  })
}

function orderViews(orders: Order[], filterItems?: (item: OrderItem) => boolean): OrderView[] {
  const db = getDb()
  return orders.map((order) => {
    const items = db.order_items
      .filter((i) => i.order_id === order.id && (!filterItems || filterItems(i)))
      .map((i) => ({ ...i, product: db.products.find((p) => p.id === i.product_id) }))
    return { ...order, items, buyer: findProfile(order.buyer_id) }
  })
}

export async function getBuyerOrders(userId: string): Promise<OrderView[]> {
  const db = getDb()
  await delay(50)
  return orderViews(db.orders.filter((o) => o.buyer_id === userId)).sort(
    (a, b) => +new Date(b.placed_at) - +new Date(a.placed_at),
  )
}

export async function getOrderDetail(orderId: string): Promise<OrderView> {
  const user = requireUser()
  const db = getDb()
  const order = db.orders.find((o) => o.id === orderId)
  if (!order) throw new ApiError('Order not found.', 'not_found')
  const items = db.order_items.filter((i) => i.order_id === orderId)
  const isBuyer = order.buyer_id === user.id
  const isSeller = items.some((i) => i.seller_id === user.id)
  if (!isBuyer && !isSeller && user.role !== 'owner') throw new ApiError('That order is not on your account.', 'forbidden')
  const visible = isBuyer || user.role === 'owner' ? items : items.filter((i) => i.seller_id === user.id)
  return {
    ...order,
    items: visible.map((i) => ({ ...i, product: db.products.find((p) => p.id === i.product_id) })),
    buyer: findProfile(order.buyer_id),
  }
}

export async function getSellerOrders(sellerId: string): Promise<OrderView[]> {
  const db = getDb()
  const own = db.order_items.filter((i) => i.seller_id === sellerId)
  const orderIds = new Set(own.map((i) => i.order_id))
  await delay(50)
  return orderViews(
    db.orders.filter((o) => orderIds.has(o.id)),
    (item) => item.seller_id === sellerId,
  ).sort((a, b) => +new Date(b.placed_at) - +new Date(a.placed_at))
}

export async function updateOrderItemStatus(
  itemId: string,
  status: FulfillmentStatus,
  trackingNote?: string,
): Promise<void> {
  const user = requireUser()
  mutate((db) => {
    const item = db.order_items.find((i) => i.id === itemId)
    if (!item) throw new ApiError('Order item not found.', 'not_found')
    if (item.seller_id !== user.id && user.role !== 'owner') throw new ApiError('That item is not yours to fulfil.', 'forbidden')
    if (status === 'cancelled' && user.role !== 'owner') throw new ApiError('Only the marketplace owner can cancel an order.', 'forbidden')
    item.fulfillment_status = status
    if (trackingNote !== undefined) item.tracking_note = trackingNote
    const order = db.orders.find((o) => o.id === item.order_id)!
    const items = db.order_items.filter((i) => i.order_id === item.order_id)
    const next = deriveOrderStatus(items)
    if (next !== order.status) {
      order.status = next
      order.timeline = [...order.timeline, { status: next, at: nowIso() }]
    }
  })
}

export async function cancelOrder(orderId: string): Promise<void> {
  const user = requireUser()
  if (user.role !== 'owner') throw new ApiError('Only the marketplace owner can cancel an order.', 'forbidden')
  mutate((db) => {
    const order = db.orders.find((o) => o.id === orderId)
    if (!order) throw new ApiError('Order not found.', 'not_found')
    if (order.status === 'cancelled') return
    db.order_items
      .filter((i) => i.order_id === orderId)
      .forEach((item) => {
        item.fulfillment_status = 'cancelled'
        const product = db.products.find((p) => p.id === item.product_id)
        if (product) product.stock += item.quantity
      })
    order.status = 'cancelled'
    order.timeline = [...order.timeline, { status: 'cancelled', at: nowIso() }]
  })
}

/* --------------------------- seller metrics --------------------------- */

export interface SellerMetrics {
  revenue_cents: number
  revenue_prev_cents: number
  order_count: number
  order_count_prev: number
  average_rating: number
  active_listings: number
  weekly: { label: string; revenue: number }[]
  top_products: { product: Product; units: number; revenue_cents: number }[]
  recent_orders: OrderView[]
  review_count: number
}

const DAY_MS = 86_400_000

export async function getSellerMetrics(sellerId: string, weeks = 8): Promise<SellerMetrics> {
  const db = getDb()
  const items = db.order_items.filter((i) => i.seller_id === sellerId)
  const orderById = new Map(db.orders.map((o) => [o.id, o]))
  const now = Date.now()
  const inWindow = (days: number, offset = 0) =>
    items.filter((i) => {
      const order = orderById.get(i.order_id)
      if (!order || order.status === 'cancelled') return false
      const age = (now - new Date(order.placed_at).getTime()) / DAY_MS
      return age >= offset && age < offset + days
    })

  const sum = (list: OrderItem[]) => list.reduce((total, i) => total + i.unit_price_cents * i.quantity, 0)

  const weekly: { label: string; revenue: number }[] = []
  for (let w = weeks - 1; w >= 0; w -= 1) {
    const start = now - (w + 1) * 7 * DAY_MS
    const end = now - w * 7 * DAY_MS
    const total = items.reduce((acc, item) => {
      const order = orderById.get(item.order_id)
      if (!order || order.status === 'cancelled') return acc
      const placed = new Date(order.placed_at).getTime()
      return placed >= start && placed < end ? acc + item.unit_price_cents * item.quantity : acc
    }, 0)
    weekly.push({ label: new Date(end).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), revenue: total / 100 })
  }

  const productTotals = new Map<string, { units: number; revenue_cents: number }>()
  items.forEach((item) => {
    const order = orderById.get(item.order_id)
    if (!order || order.status === 'cancelled') return
    const entry = productTotals.get(item.product_id) ?? { units: 0, revenue_cents: 0 }
    entry.units += item.quantity
    entry.revenue_cents += item.unit_price_cents * item.quantity
    productTotals.set(item.product_id, entry)
  })

  const top_products = [...productTotals.entries()]
    .map(([productId, totals]) => ({ product: db.products.find((p) => p.id === productId), ...totals }))
    .filter((entry): entry is { product: Product; units: number; revenue_cents: number } => Boolean(entry.product))
    .sort((a, b) => b.revenue_cents - a.revenue_cents)
    .slice(0, 5)

  const ownProducts = db.products.filter((p) => p.seller_id === sellerId)
  const reviews = db.reviews.filter((r) => ownProducts.some((p) => p.id === r.product_id))
  const average_rating = reviews.length
    ? Math.round((reviews.reduce((sum2, r) => sum2 + r.rating, 0) / reviews.length) * 10) / 10
    : 0

  const orderIds = new Set(items.map((i) => i.order_id))
  const recent_orders = orderViews(
    db.orders.filter((o) => orderIds.has(o.id)).sort((a, b) => +new Date(b.placed_at) - +new Date(a.placed_at)).slice(0, 5),
    (item) => item.seller_id === sellerId,
  )

  await delay(60)

  return {
    revenue_cents: sum(items.filter((i) => orderById.get(i.order_id)?.status !== 'cancelled')),
    revenue_prev_cents: sum(inWindow(30, 30)),
    order_count: new Set(items.filter((i) => orderById.get(i.order_id)?.status !== 'cancelled').map((i) => i.order_id)).size,
    order_count_prev: new Set(inWindow(30, 30).map((i) => i.order_id)).size,
    average_rating,
    active_listings: ownProducts.filter((p) => p.status === 'active').length,
    weekly,
    top_products,
    recent_orders,
    review_count: reviews.length,
  }
}

export function hasSellerData(sellerId: string): boolean {
  const db = getDb()
  const items = db.order_items.filter((i) => i.seller_id === sellerId)
  return new Set(items.map((i) => i.order_id)).size >= 3
}
