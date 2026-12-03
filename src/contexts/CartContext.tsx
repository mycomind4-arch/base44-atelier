import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { CartLine } from '@/types'
import {
  addToCart, clearCart, getCart, getProductById, mergeCart, removeFromCart, setCartQuantity, subscribeToData,
} from '@/lib/api'
import { useAuth } from './AuthContext'
import { useSettings } from './SettingsContext'

interface GuestLine {
  product_id: string
  quantity: number
  unit_price_cents: number
}

interface CartValue {
  lines: CartLine[]
  count: number
  subtotal_cents: number
  shipping_cents: number
  total_cents: number
  loading: boolean
  add: (productId: string, quantity?: number) => Promise<void>
  setQty: (productId: string, quantity: number) => Promise<void>
  remove: (productId: string) => Promise<void>
  clear: () => Promise<void>
  refresh: () => Promise<void>
}

const CartContext = createContext<CartValue | null>(null)
const GUEST_KEY = 'atelier.market.cart.guest'

function readGuest(): GuestLine[] {
  try {
    const raw = localStorage.getItem(GUEST_KEY)
    const parsed = raw ? (JSON.parse(raw) as GuestLine[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeGuest(lines: GuestLine[]) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(lines))
  } catch {
    /* ignore */
  }
}

async function buildGuestLines(guest: GuestLine[]): Promise<CartLine[]> {
  const views = await Promise.all(guest.map((line) => getProductById(line.product_id)))
  return guest
    .map((line, index) => {
      const product = views[index]
      if (!product) return null
      const quantity = Math.max(1, Math.min(line.quantity, product.stock))
      return {
        product,
        quantity,
        line_total_cents: product.price_cents * quantity,
        price_changed: line.unit_price_cents !== product.price_cents,
        previous_unit_price_cents: line.unit_price_cents,
      } satisfies CartLine
    })
    .filter((line): line is CartLine => Boolean(line))
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const { settings } = useSettings()
  const [lines, setLines] = useState<CartLine[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (profile) {
      const server = await getCart(profile.id)
      setLines(server)
    } else {
      setLines(await buildGuestLines(readGuest()))
    }
    setLoading(false)
  }, [profile])

  // Merge a guest cart into the account cart the moment someone signs in.
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      const guest = readGuest()
      if (profile && guest.length) {
        await mergeCart(profile.id, guest.map((line) => ({ product_id: line.product_id, quantity: line.quantity })))
        writeGuest([])
      }
      if (!cancelled) await load()
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [profile, load])

  useEffect(() => subscribeToData(() => {
    void load()
  }), [load])

  const add = useCallback(
    async (productId: string, quantity = 1) => {
      if (profile) {
        await addToCart(profile.id, productId, quantity)
        await load()
        return
      }
      const product = await getProductById(productId)
      if (!product) return
      const guest = readGuest()
      const existing = guest.find((line) => line.product_id === productId)
      if (existing) existing.quantity = Math.min(existing.quantity + quantity, product.stock)
      else guest.push({ product_id: productId, quantity: Math.min(quantity, product.stock), unit_price_cents: product.price_cents })
      writeGuest(guest)
      await load()
    },
    [profile, load],
  )

  const setQty = useCallback(
    async (productId: string, quantity: number) => {
      if (profile) {
        await setCartQuantity(profile.id, productId, quantity)
        await load()
        return
      }
      const guest = readGuest().map((line) =>
        line.product_id === productId ? { ...line, quantity: Math.max(0, quantity) } : line,
      )
      writeGuest(guest.filter((line) => line.quantity > 0))
      await load()
    },
    [profile, load],
  )

  const remove = useCallback(
    async (productId: string) => {
      if (profile) {
        await removeFromCart(profile.id, productId)
        await load()
        return
      }
      writeGuest(readGuest().filter((line) => line.product_id !== productId))
      await load()
    },
    [profile, load],
  )

  const clear = useCallback(async () => {
    if (profile) {
      await clearCart(profile.id)
    } else {
      writeGuest([])
    }
    await load()
  }, [profile, load])

  const subtotal_cents = lines.reduce((sum, line) => sum + line.line_total_cents, 0)
  const allFree = lines.length > 0 && lines.every((line) => line.product.free_shipping)
  const shipping_cents =
    lines.length === 0 || allFree || subtotal_cents >= settings.free_shipping_threshold_cents ? 0 : settings.flat_shipping_cents

  const value = useMemo<CartValue>(
    () => ({
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal_cents,
      shipping_cents,
      total_cents: subtotal_cents + shipping_cents,
      loading,
      add,
      setQty,
      remove,
      clear,
      refresh: load,
    }),
    [lines, subtotal_cents, shipping_cents, loading, add, setQty, remove, clear, load],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
