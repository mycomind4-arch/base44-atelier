import type { ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useSettings } from '@/contexts/SettingsContext'

export interface ConsoleNavItem {
  to: string
  label: string
  end?: boolean
}

export function ConsoleShell({
  title, subtitle, nav, children, storefrontLink,
}: {
  title: string
  subtitle?: string
  nav: ConsoleNavItem[]
  children: ReactNode
  storefrontLink?: string
}) {
  const { settings } = useSettings()
  const location = useLocation()
  const navigate = useNavigate()
  const active = [...nav].reverse().find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)))

  return (
    <div className="min-h-[70vh] border-t border-line bg-bg">
      <div className="container-page flex flex-col gap-8 py-8 lg:flex-row lg:gap-12 lg:py-12">
        <aside className="lg:w-56 lg:shrink-0">
          <div className="mb-4 hidden lg:block">
            <p className="eyebrow">{title}</p>
            {subtitle && <p className="mt-1 text-small text-muted">{subtitle}</p>}
          </div>

          {/* Mobile: select menu */}
          <div className="lg:hidden">
            <label htmlFor="console-nav" className="field-label">{title}</label>
            <select
              id="console-nav"
              value={active?.to ?? nav[0]?.to}
              onChange={(event) => navigate(event.target.value)}
              className="h-11 w-full rounded-sm border border-line bg-surface px-3 text-small"
            >
              {nav.map((item) => (
                <option key={item.to} value={item.to}>{item.label}</option>
              ))}
            </select>
          </div>

          <nav className="hidden flex-col gap-0.5 lg:flex" aria-label={title}>
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-sm px-3 py-2 text-small transition-colors',
                    isActive ? 'bg-surface text-ink shadow-card' : 'text-muted hover:bg-surface-2 hover:text-ink',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-6 hidden border-t border-line pt-4 lg:block">
            <Link to={storefrontLink ?? '/'} className="inline-flex items-center gap-1 text-caption text-muted transition-colors hover:text-ink">
              View storefront <ArrowUpRight size={12} />
            </Link>
            <p className="mt-4 text-caption text-muted/70">{settings.site_name}</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}
