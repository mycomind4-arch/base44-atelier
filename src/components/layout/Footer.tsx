import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Moon, Sun } from 'lucide-react'
import { useSettings } from '@/contexts/SettingsContext'
import { useTheme } from '@/contexts/ThemeContext'
import { useToast } from '@/contexts/ToastContext'
import { emailValid } from '@/lib/validation'
import { Button, Input } from '@/components/ui/primitives'

const columns = [
  {
    title: 'Explore',
    links: [
      { label: 'Browse all listings', to: '/browse' },
      { label: 'Camera bodies', to: '/browse?category=camera-bodies' },
      { label: 'Lenses', to: '/browse?category=lenses' },
      { label: 'Broadcast & studio', to: '/browse?category=broadcast-studio' },
      { label: 'Film & darkroom', to: '/browse?category=film-darkroom' },
    ],
  },
  {
    title: 'Sell',
    links: [
      { label: 'Open a shop', to: '/sell' },
      { label: 'Seller console', to: '/seller' },
      { label: 'Shop directory', to: '/shops' },
      { label: 'How grading works', to: '/browse?condition=excellent' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Your orders', to: '/account/orders' },
      { label: 'Wishlist', to: '/account/wishlist' },
      { label: 'Returns policy', to: '/account' },
      { label: 'Contact', to: '/account' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'The marketplace', to: '/' },
      { label: 'Conditions & grading', to: '/browse' },
      { label: 'Owner console', to: '/admin' },
    ],
  },
]

export function Footer() {
  const { settings } = useSettings()
  const { theme, toggle } = useTheme()
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)

  const subscribe = (event: React.FormEvent) => {
    event.preventDefault()
    if (!emailValid(email)) {
      setError('Enter a valid email address.')
      return
    }
    setError(null)
    setEmail('')
    toast('You are on the list. We send one letter a month, no more.')
  }

  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_repeat(4,minmax(0,1fr))]">
          <div>
            <p className="font-display text-[22px] tracking-tight">{settings.site_name}</p>
            <p className="mt-2 max-w-xs text-small text-muted">
              A small marketplace for vintage camera, lens, broadcast and darkroom equipment, sold by people who use it.
            </p>
            {settings.section_visibility.newsletter && (
              <form onSubmit={subscribe} className="mt-6 max-w-sm" noValidate>
                <label htmlFor="newsletter-email" className="eyebrow">The monthly letter</label>
                <div className="mt-2 flex gap-2">
                  <Input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    invalid={Boolean(error)}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      if (error) setError(null)
                    }}
                    placeholder="you@example.com"
                    aria-describedby={error ? 'newsletter-error' : undefined}
                  />
                  <Button type="submit" variant="secondary" className="shrink-0">Join</Button>
                </div>
                {error ? (
                  <p id="newsletter-error" className="field-error">{error}</p>
                ) : (
                  <p className="field-hint">New listings and shop openings. No noise.</p>
                )}
              </form>
            )}
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="eyebrow">{column.title}</p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="group inline-flex items-center gap-1 text-small text-muted transition-colors hover:text-ink">
                      {link.label}
                      <ArrowUpRight size={12} className="opacity-0 transition-opacity group-hover:opacity-60" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-caption text-muted">
            © {new Date().getFullYear()} {settings.site_name}. A demonstration marketplace. Checkout is simulated.
          </p>
          <div className="flex items-center gap-4">
            <a href={`mailto:${settings.support_email}`} className="text-caption text-muted hover:text-ink">{settings.support_email}</a>
            <button
              type="button"
              onClick={toggle}
              className="inline-flex items-center gap-1.5 text-caption text-muted transition-colors hover:text-ink"
            >
              {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
              {theme === 'dark' ? 'Light' : 'Dark'} mode
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
