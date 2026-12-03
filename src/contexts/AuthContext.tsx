import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Profile } from '@/types'
import { getCurrentUser, signOut as apiSignOut, subscribeToData } from '@/lib/api'

interface AuthValue {
  profile: Profile | null
  loading: boolean
  banned: boolean
  isOwner: boolean
  isSeller: boolean
  refresh: () => void
  signOut: () => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(() => {
    setProfile(getCurrentUser())
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
    return subscribeToData(() => {
      setProfile(getCurrentUser())
    })
  }, [refresh])

  const signOut = useCallback(() => {
    apiSignOut()
    setProfile(null)
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      profile,
      loading,
      banned: profile?.status === 'banned',
      isOwner: profile?.role === 'owner',
      isSeller: profile?.role === 'seller' || profile?.role === 'owner',
      refresh,
      signOut,
    }),
    [profile, loading, refresh, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
