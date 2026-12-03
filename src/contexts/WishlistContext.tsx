import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getWishlistIds, subscribeToData, toggleWishlist } from '@/lib/api'
import { useAuth } from './AuthContext'

interface WishlistValue {
  ids: string[]
  count: number
  has: (productId: string) => boolean
  toggle: (productId: string) => Promise<boolean>
  refresh: () => void
}

const WishlistContext = createContext<WishlistValue | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const [ids, setIds] = useState<string[]>([])

  const refresh = useCallback(() => {
    setIds(profile ? getWishlistIds(profile.id) : [])
  }, [profile])

  useEffect(() => {
    refresh()
    return subscribeToData(refresh)
  }, [refresh])

  const toggle = useCallback(
    async (productId: string) => {
      if (!profile) throw new Error('sign-in-required')
      const saved = await toggleWishlist(profile.id, productId)
      refresh()
      return saved
    },
    [profile, refresh],
  )

  const value = useMemo<WishlistValue>(
    () => ({
      ids,
      count: ids.length,
      has: (productId: string) => ids.includes(productId),
      toggle,
      refresh,
    }),
    [ids, toggle, refresh],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider')
  return ctx
}
