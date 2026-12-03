import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Moon, Search, Shield, ShoppingBag, Store, Sun, User, X,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { useWishlist } from '@/contexts/WishlistContext'
import { useSettings } from '@/contexts/SettingsContext'
import { useTheme } from '@/contexts/ThemeContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { CURRENCIES } from '@/lib/currency'
import { cn } from '@/lib/cn'
import { Badge, IconButton } from '@/components/ui/primitives'
import { DropdownMenu, MenuItem } from '@/components/ui/overlays'

function Wordmark({ name, logo }: { name: string; logo?: string }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label={`${name} home`}>
      {logo ? (
        <img src={logo} alt="" className="h-8 w-8 rounded-sm object-cover" />
      ) : (
        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-ink text-bg">
          <span className="font-display text-[15px] leading-none">A</span>
        </span>
      )}
      <span className="font-display text-[19px] tracking-tight">{name}</span>
    </Link>
  )
}

export function AnnouncementBar() {
  const { settings } = useSettings()
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('atelier.announcement') === 'dismissed')
  if (!settings.announcement_enabled || !settings.announcement_text || dismissed) return null
  return (
    <div className="bg-ink text-bg">
      <div className="container-page flex items-center justify-center gap-3 py-2 text-caption">
        <p className="text-center tracking-[0.02em]">{settings.announcement_text}</p>
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            sessionStorage.setItem('atelier.announcement', 'dismissed')
            setDismissed(true)
          }}
          className="rounded-sm p-0.5 opacity-70 transition-opacity hover:opacity-100"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  )
}

function SearchField({ autoFocus, onSubmitted }: { autoFocus?: boolean; onSubmitted?: () => void }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName) || target?.isContentEditable
      if (!typing && (event.key === '/' || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'))) {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        const trimmed = query.trim()
        if (trimmed.length < 2) {
          navigate('/browse')
        } else {
          navigate(`/search?q=${encodeURIComponent(trimmed)}`)
        }
        onSubmitted?.()
      }}
      className="relative w-full"
    >
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input
        ref={inputRef}
        autoFocus={autoFocus}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        type="search"
        placeholder="Search bodies, lenses, studio gear"
        aria-label="Search listings"
        className="h-10 w-full rounded-sm border border-line bg-surface-2 pl-9 pr-14 text-small text-ink placeholder:text-muted/80 focus:border-accent focus:bg-surface focus:outline-none"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-sm border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted sm:block">
        ⌘K
      </kbd>
    </form>
  )
}

export function Header() {
  const { settings } = useSettings()
  const { profile, isOwner, isSeller, signOut } = useAuth()
  const { count: cartCount } = useCart()
  const { count: wishCount } = useWishlist()
  const { theme, toggle } = useTheme()
  const { currency, setCurrency, enabled } = useCurrency()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [mobileSearch, setMobileSearch] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
    setAccountOpen(false)
    setMobileSearch(false)
  }, [location.pathname, location.search])

  const navLink = ({ isActive }: { isActive: boolean }) =>
    cn('text-small transition-colors', isActive ? 'text-ink' : 'text-muted hover:text-ink')

  return (
    <>
      <AnnouncementBar />
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
        <div className="container-page flex h-16 items-center gap-4">
          <div className="flex items-center gap-2 lg:hidden">
            <IconButton label="Open menu" size="sm" onClick={() => setMenuOpen(true)}>
              <Menu size={19} />
            </IconButton>
          </div>

          <Wordmark name={settings.site_name} logo={settings.logo_url} />

          <nav className="ml-4 hidden items-center gap-6 lg:flex" aria-label="Primary">
            <NavLink to="/browse" className={navLink}>Browse</NavLink>
            <NavLink to="/shops" className={navLink}>Shops</NavLink>
            <NavLink to="/sell" className={navLink}>Sell</NavLink>
          </nav>

          <div className="ml-auto hidden max-w-xs flex-1 md:block lg:max-w-sm">
            <SearchField />
          </div>

          <div className="ml-auto flex items-center gap-0.5 md:ml-0">
            <IconButton label="Search" size="sm" className="md:hidden" onClick={() => setMobileSearch((prev) => !prev)}>
              <Search size={19} />
            </IconButton>

            <div className="hidden items-center gap-1 lg:flex">
              <label className="sr-only" htmlFor="currency-select">Display currency</label>
              <select
                id="currency-select"
                value={currency}
                onChange={(event) => setCurrency(event.target.value as typeof currency)}
                className="h-9 cursor-pointer rounded-sm border border-transparent bg-transparent px-1.5 text-caption font-medium text-muted transition-colors hover:border-line hover:text-ink"
              >
                {CURRENCIES.filter((c) => enabled.includes(c.code)).map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </div>

            <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} size="sm" onClick={toggle}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>

            <Link to="/account/wishlist" className="relative hidden sm:block" aria-label={`Wishlist, ${wishCount} saved`}>
              <IconButton label="Wishlist" size="sm" tabIndex={-1}>
                <Heart size={18} />
              </IconButton>
              {wishCount > 0 && (
                <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-pill bg-accent px-1 text-[10px] font-semibold text-accent-ink">
                  {wishCount}
                </span>
              )}
            </Link>

            <Link to="/cart" className="relative" aria-label={`Cart, ${cartCount} items`}>
              <IconButton label="Cart" size="sm" tabIndex={-1}>
                <ShoppingBag size={18} />
              </IconButton>
              {cartCount > 0 && (
                <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-pill bg-accent px-1 text-[10px] font-semibold text-accent-ink">
                  {cartCount}
                </span>
              )}
            </Link>

            <div className="relative">
              {profile ? (
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="flex h-9 items-center gap-1.5 rounded-sm px-2 text-small transition-colors hover:bg-surface-2"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-pill bg-surface-2 text-[11px] font-medium text-ink/70">
                    {profile.display_name.slice(0, 1).toUpperCase()}
                  </span>
                  <ChevronDown size={13} className="text-muted" />
                </button>
              ) : (
                <Link
                  to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`}
                  className="ml-1 inline-flex h-9 items-center rounded-sm px-3 text-small font-medium text-ink transition-colors hover:bg-surface-2"
                >
                  Sign in
                </Link>
              )}
              <DropdownMenu open={accountOpen} onClose={() => setAccountOpen(false)}>
                {profile && (
                  <div className="border-b border-line px-3 py-2">
                    <p className="truncate text-small font-medium">{profile.display_name}</p>
                    <p className="truncate text-caption text-muted">{profile.email}</p>
                    {isOwner && <Badge tone="accent" className="mt-1.5">Owner</Badge>}
                  </div>
                )}
                <MenuItem icon={<User size={15} />} onClick={() => navigate('/account')}>Account</MenuItem>
                <MenuItem icon={<ShoppingBag size={15} />} onClick={() => navigate('/account/orders')}>Orders</MenuItem>
                <MenuItem icon={<Heart size={15} />} onClick={() => navigate('/account/wishlist')}>Wishlist</MenuItem>
                {isSeller && (
                  <MenuItem icon={<Store size={15} />} onClick={() => navigate('/seller')}>Seller console</MenuItem>
                )}
                {isOwner && (
                  <MenuItem icon={<Shield size={15} />} onClick={() => navigate('/admin')}>Owner console</MenuItem>
                )}
                <div className="my-1 border-t border-line" />
                <MenuItem
                  icon={<LogOut size={15} />}
                  destructive
                  onClick={() => {
                    signOut()
                    navigate('/')
                  }}
                >
                  Sign out
                </MenuItem>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {mobileSearch && (
          <div className="border-t border-line bg-surface px-4 py-3 md:hidden">
            <SearchField autoFocus onSubmitted={() => setMobileSearch(false)} />
          </div>
        )}
      </header>

      {/* Mobile sheet */}
      {menuOpen && (
        <div className="fixed inset-0 z-[75] lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink/45" onClick={() => setMenuOpen(false)} aria-hidden />
          <div className="relative flex h-full w-[86%] max-w-sm flex-col bg-surface shadow-lift animate-fade-in" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="flex items-center justify-between border-b border-line px-4 py-4">
              <Wordmark name={settings.site_name} logo={settings.logo_url} />
              <IconButton label="Close menu" size="sm" onClick={() => setMenuOpen(false)}>
                <X size={19} />
              </IconButton>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              <div className="mb-4"><SearchField onSubmitted={() => setMenuOpen(false)} /></div>
              <nav className="flex flex-col gap-1" aria-label="Mobile">
                {[
                  { to: '/browse', label: 'Browse', icon: <Search size={16} /> },
                  { to: '/shops', label: 'Shops', icon: <Store size={16} /> },
                  { to: '/sell', label: 'Sell', icon: <Store size={16} /> },
                  { to: '/cart', label: `Cart${cartCount ? ` (${cartCount})` : ''}`, icon: <ShoppingBag size={16} /> },
                  { to: '/account/wishlist', label: `Wishlist${wishCount ? ` (${wishCount})` : ''}`, icon: <Heart size={16} /> },
                  { to: '/account', label: 'Account', icon: <User size={16} /> },
                  ...(isSeller ? [{ to: '/seller', label: 'Seller console', icon: <LayoutDashboard size={16} /> }] : []),
                  ...(isOwner ? [{ to: '/admin', label: 'Owner console', icon: <Shield size={16} /> }] : []),
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-3 rounded-sm px-3 py-3 text-body transition-colors hover:bg-surface-2"
                  >
                    <span className="text-muted">{item.icon}</span>
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="border-t border-line px-4 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconButton label="Toggle theme" size="sm" onClick={toggle}>
                    {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                  </IconButton>
                  <select
                    aria-label="Display currency"
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value as typeof currency)}
                    className="h-9 rounded-sm border border-line bg-surface px-2 text-caption"
                  >
                    {CURRENCIES.filter((c) => enabled.includes(c.code)).map((c) => (
                      <option key={c.code} value={c.code}>{c.code}</option>
                    ))}
                  </select>
                </div>
                {profile ? (
                  <button
                    type="button"
                    onClick={() => {
                      signOut()
                      setMenuOpen(false)
                      navigate('/')
                    }}
                    className="text-small text-danger"
                  >
                    Sign out
                  </button>
                ) : (
                  <Link to="/signin" className="text-small font-medium text-accent">Sign in</Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
