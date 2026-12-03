import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Lock } from 'lucide-react'
import type { Role } from '@/types'
import { useAuth } from '@/contexts/AuthContext'
import { useSettings } from '@/contexts/SettingsContext'
import { Button, Spinner } from '@/components/ui/primitives'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { profile, loading, banned } = useAuth()
  const location = useLocation()
  if (loading) return <div className="container-page py-24"><Spinner label="Checking your session" /></div>
  if (!profile) return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (banned) return <BlockedScreen />
  return <>{children}</>
}

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { profile, loading, banned } = useAuth()
  const location = useLocation()
  if (loading) return <div className="container-page py-24"><Spinner label="Checking your session" /></div>
  if (!profile) return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (banned) return <BlockedScreen />
  if (!roles.includes(profile.role)) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
        <div className="card max-w-md p-8 text-center">
          <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-pill bg-surface-2 text-muted">
            <Lock size={18} strokeWidth={1.5} />
          </span>
          <h1 className="text-h3">Not available for your account</h1>
          <p className="mt-2 text-small text-muted">
            This area is reserved for {roles.includes('owner') ? 'the marketplace owner' : 'shop owners'}. You are signed in as a{' '}
            {profile.role}.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/"><Button variant="primary">Back to storefront</Button></Link>
            <Link to="/sell"><Button variant="secondary">Open a shop</Button></Link>
          </div>
        </div>
      </div>
    )
  }
  return <>{children}</>
}

export function BlockedScreen() {
  const { settings } = useSettings()
  const { signOut } = useAuth()
  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
      <div className="card max-w-md p-8 text-center">
        <h1 className="text-h2">Access suspended</h1>
        <p className="mt-3 text-small text-muted">
          This account has been suspended and can no longer browse, buy or sell on {settings.site_name}. If you believe this is a
          mistake, write to <a className="link-underline text-ink" href={`mailto:${settings.support_email}`}>{settings.support_email}</a>.
        </p>
        <Button className="mt-6" variant="secondary" onClick={signOut}>Sign out</Button>
      </div>
    </div>
  )
}
