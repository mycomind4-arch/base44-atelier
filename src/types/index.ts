export type Role = 'buyer' | 'seller' | 'owner'
export type UserStatus = 'active' | 'banned'
export type Condition = 'mint' | 'excellent' | 'good' | 'fair'
export type ProductStatus = 'draft' | 'active' | 'archived'
export type FulfillmentStatus = 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type OrderStatus = 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type PaymentStatus = 'simulated_paid' | 'simulated_declined'
export type CurrencyCode = 'USD' | 'EUR' | 'GBP'

export interface Address {
  name: string
  line1: string
  line2?: string
  city: string
  region: string
  postal: string
  country: string
  phone?: string
}

export interface Profile {
  id: string
  email: string
  display_name: string
  avatar_url?: string | null
  bio?: string | null
  role: Role
  status: UserStatus
  default_address?: Address | null
  preferred_currency?: CurrencyCode | null
  created_at: string
}

export interface Shop {
  id: string
  owner_id: string | null
  name: string
  slug: string
  tagline: string
  description: string
  logo_url: string
  banner_url: string
  accent_color: string
  location: string
  dispatch_window: string
  returns_policy: string
  is_demo: boolean
  is_closed?: boolean
  created_at: string
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string
  image_url: string
  sort_order: number
  is_active: boolean
}

export interface Product {
  id: string
  shop_id: string
  seller_id: string | null
  title: string
  slug: string
  description: string
  price_cents: number
  compare_at_price_cents?: number | null
  currency: 'USD'
  category_id: string
  tags: string[]
  brand?: string | null
  condition: Condition
  year_estimate?: number | null
  included_accessories?: string | null
  stock: number
  images: string[]
  status: ProductStatus
  is_featured: boolean
  free_shipping: boolean
  rating_avg: number
  review_count: number
  created_at: string
  updated_at: string
}

export interface Review {
  id: string
  product_id: string
  order_item_id: string | null
  buyer_id: string
  author_name: string
  rating: number
  title: string
  body: string
  seller_reply?: string | null
  seller_replied_at?: string | null
  created_at: string
}

export interface Order {
  id: string
  order_number: string
  buyer_id: string
  status: OrderStatus
  subtotal_cents: number
  shipping_cents: number
  total_cents: number
  currency: 'USD'
  shipping_address: Address
  note?: string | null
  payment_status: PaymentStatus
  card_last4: string
  placed_at: string
  timeline: { status: OrderStatus; at: string }[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  seller_id: string | null
  shop_id: string
  title_snapshot: string
  image_snapshot: string
  unit_price_cents: number
  quantity: number
  fulfillment_status: FulfillmentStatus
  reviewed: boolean
  tracking_note?: string | null
}

export interface CartItem {
  id: string
  user_id: string
  product_id: string
  quantity: number
  /** Price at the moment the item was added, so a later price change can be flagged. */
  unit_price_cents: number
  created_at: string
}

export interface WishlistItem {
  id: string
  user_id: string
  product_id: string
  created_at: string
}

export interface PlatformSettings {
  site_name: string
  logo_url: string
  favicon_url: string
  accent_color: string
  accent_dark_color: string
  hero_eyebrow: string
  hero_title: string
  hero_subtitle: string
  hero_image_url: string
  primary_cta_label: string
  primary_cta_href: string
  secondary_cta_label: string
  secondary_cta_href: string
  announcement_text: string
  announcement_enabled: boolean
  featured_product_ids: string[]
  section_visibility: Record<string, boolean>
  free_shipping_threshold_cents: number
  flat_shipping_cents: number
  currency_rates: Record<'EUR' | 'GBP', number>
  enabled_currencies: CurrencyCode[]
  support_email: string
  default_returns_policy: string
  updated_at: string
}

/** A product joined with the display fields the storefront needs. */
export interface ProductView extends Product {
  shop: Shop
  category: Category
}

export interface ReviewView extends Review {
  product?: Product
}

export interface OrderItemView extends OrderItem {
  order: Order
  product?: Product
}

export interface CartLine {
  product: ProductView
  quantity: number
  line_total_cents: number
  price_changed: boolean
  previous_unit_price_cents: number
}

export interface OrderView extends Order {
  items: (OrderItem & { product?: Product })[]
  buyer?: Profile
}

export interface BrowseFilters {
  q?: string
  category?: string[]
  condition?: Condition[]
  minPrice?: number
  maxPrice?: number
  rating?: number
  shop?: string[]
  tags?: string[]
  inStock?: boolean
  onSale?: boolean
  sort?: SortKey
  page?: number
  perPage?: number
}

export type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'rating' | 'reviews'

export interface BrowseResult {
  items: ProductView[]
  total: number
  page: number
  perPage: number
  pageCount: number
  priceBounds: { min: number; max: number }
  categoryCounts: { slug: string; name: string; count: number }[]
  shopCounts: { slug: string; name: string; count: number }[]
  tagCounts: { tag: string; count: number }[]
}
