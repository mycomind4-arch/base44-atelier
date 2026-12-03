import type { Category, Order, OrderItem, Product, ProductView, Shop } from '@/types'
import { getDb } from './db'

export class ApiError extends Error {
  code: string
  constructor(message: string, code = 'error') {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

export function findProfile(id: string | null | undefined) {
  if (!id) return undefined
  return getDb().profiles.find((p) => p.id === id)
}

export function toProductView(product: Product): ProductView {
  const db = getDb()
  const shop = db.shops.find((s) => s.id === product.shop_id) ?? fallbackShop(product.shop_id)
  const category = db.categories.find((c) => c.id === product.category_id) ?? fallbackCategory(product.category_id)
  return { ...product, shop, category }
}

function fallbackShop(id: string): Shop {
  return {
    id,
    owner_id: null,
    name: 'Unknown shop',
    slug: 'unknown-shop',
    tagline: '',
    description: '',
    logo_url: '',
    banner_url: '',
    accent_color: '#A9722F',
    location: '',
    dispatch_window: 'Ships in 2–3 business days',
    returns_policy: '',
    is_demo: true,
    created_at: new Date().toISOString(),
  }
}

function fallbackCategory(id: string): Category {
  return { id, name: 'Uncategorised', slug: 'uncategorised', description: '', image_url: '', sort_order: 99, is_active: true }
}

export function visibleProducts(): Product[] {
  const db = getDb()
  const closedShops = new Set(db.shops.filter((s) => s.is_closed).map((s) => s.id))
  return db.products.filter((p) => p.status === 'active' && !closedShops.has(p.shop_id))
}

export function deriveOrderStatus(items: OrderItem[]): Order['status'] {
  if (items.length === 0) return 'paid'
  if (items.every((i) => i.fulfillment_status === 'cancelled')) return 'cancelled'
  if (items.every((i) => i.fulfillment_status === 'delivered')) return 'delivered'
  if (items.some((i) => i.fulfillment_status === 'shipped')) return 'shipped'
  if (items.some((i) => i.fulfillment_status === 'processing')) return 'processing'
  return 'paid'
}

export function recalcProductRating(productId: string) {
  const db = getDb()
  const product = db.products.find((p) => p.id === productId)
  if (!product) return
  const reviews = db.reviews.filter((r) => r.product_id === productId)
  const avg = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0
  product.rating_avg = Math.round(avg * 10) / 10
  product.review_count = reviews.length
  product.updated_at = new Date().toISOString()
}

export function syncOrderStatus(orderId: string) {
  const db = getDb()
  const order = db.orders.find((o) => o.id === orderId)
  if (!order) return
  const items = db.order_items.filter((i) => i.order_id === orderId)
  const next = deriveOrderStatus(items)
  if (next !== order.status) {
    order.status = next
    order.timeline = [...order.timeline, { status: next, at: new Date().toISOString() }]
  }
}

export function uniqueSlug(base: string, existing: string[]): string {
  if (!existing.includes(base)) return base
  let n = 2
  while (existing.includes(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}
