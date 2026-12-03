import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Heart, Package, Shield, Store } from 'lucide-react'
import type { Address } from '@/types'
import { updateProfile } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { roleLabel } from '@/lib/format'
import { Seo } from '@/components/layout/Seo'
import { Avatar, Badge, Button, Field, Input, Textarea } from '@/components/ui/primitives'

export default function Account() {
  const { profile, refresh, isOwner, isSeller } = useAuth()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    display_name: profile?.display_name ?? '',
    bio: profile?.bio ?? '',
    name: profile?.default_address?.name ?? '',
    line1: profile?.default_address?.line1 ?? '',
    line2: profile?.default_address?.line2 ?? '',
    city: profile?.default_address?.city ?? '',
    region: profile?.default_address?.region ?? '',
    postal: profile?.default_address?.postal ?? '',
    country: profile?.default_address?.country ?? '',
  })

  useEffect(() => {
    if (!profile) return
    setForm({
      display_name: profile.display_name,
      bio: profile.bio ?? '',
      name: profile.default_address?.name ?? '',
      line1: profile.default_address?.line1 ?? '',
      line2: profile.default_address?.line2 ?? '',
      city: profile.default_address?.city ?? '',
      region: profile.default_address?.region ?? '',
      postal: profile.default_address?.postal ?? '',
      country: profile.default_address?.country ?? '',
    })
  }, [profile])

  if (!profile) return null

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    const address: Address | null = form.line1
      ? {
          name: form.name || profile.display_name,
          line1: form.line1,
          line2: form.line2 || undefined,
          city: form.city,
          region: form.region,
          postal: form.postal,
          country: form.country,
        }
      : null
    try {
      await updateProfile({ display_name: form.display_name, bio: form.bio, default_address: address })
      refresh()
      toast('Your profile has been saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  const shortcuts = [
    { to: '/account/orders', label: 'Orders', description: 'History, tracking and reviews', icon: <Package size={16} /> },
    { to: '/account/wishlist', label: 'Wishlist', description: 'Everything you have saved', icon: <Heart size={16} /> },
    ...(isSeller ? [{ to: '/seller', label: 'Seller console', description: 'Products, orders and reviews', icon: <Store size={16} /> }] : [{ to: '/sell', label: 'Open a shop', description: 'Start selling in three minutes', icon: <Store size={16} /> }]),
    ...(isOwner ? [{ to: '/admin', label: 'Owner console', description: 'Platform analytics and settings', icon: <Shield size={16} /> }] : []),
  ]

  return (
    <>
      <Seo title="Your account" description="Manage your profile, address and order history." />
      <div className="container-page py-10 sm:py-14">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={profile.display_name} size={56} />
          <div>
            <h1 className="text-h1">{profile.display_name}</h1>
            <p className="text-small text-muted">{profile.email}</p>
          </div>
          <Badge tone={profile.role === 'owner' ? 'accent' : profile.role === 'seller' ? 'olive' : 'neutral'} className="ml-1">
            {roleLabel[profile.role]}
          </Badge>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <form onSubmit={save} className="space-y-6" noValidate>
            <section>
              <h2 className="text-h3">Profile</h2>
              <div className="mt-4 space-y-4">
                <Field label="Display name" htmlFor="account-name" hint="2–60 characters. Shown on reviews and orders.">
                  <Input
                    id="account-name"
                    value={form.display_name}
                    onChange={(event) => setForm((prev) => ({ ...prev, display_name: event.target.value }))}
                  />
                </Field>
                <Field label="Email" htmlFor="account-email" hint="Email is read-only. It is your only credential.">
                  <Input id="account-email" value={profile.email} readOnly className="bg-surface-2 text-muted" />
                </Field>
                <Field label="Bio" htmlFor="account-bio" hint="Up to 300 characters.">
                  <Textarea
                    id="account-bio"
                    maxLength={300}
                    value={form.bio}
                    onChange={(event) => setForm((prev) => ({ ...prev, bio: event.target.value }))}
                    placeholder="What you shoot, what you collect."
                  />
                </Field>
              </div>
            </section>

            <section>
              <h2 className="text-h3">Default shipping address</h2>
              <p className="mt-1 text-small text-muted">Used to prefill checkout. Leave blank to fill it in each time.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="addr-name" className="sm:col-span-2">
                  <Input id="addr-name" value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
                </Field>
                <Field label="Address line 1" htmlFor="addr-line1" className="sm:col-span-2">
                  <Input id="addr-line1" value={form.line1} onChange={(event) => setForm((prev) => ({ ...prev, line1: event.target.value }))} />
                </Field>
                <Field label="Address line 2" htmlFor="addr-line2" className="sm:col-span-2">
                  <Input id="addr-line2" value={form.line2} onChange={(event) => setForm((prev) => ({ ...prev, line2: event.target.value }))} />
                </Field>
                <Field label="City" htmlFor="addr-city">
                  <Input id="addr-city" value={form.city} onChange={(event) => setForm((prev) => ({ ...prev, city: event.target.value }))} />
                </Field>
                <Field label="State / region" htmlFor="addr-region">
                  <Input id="addr-region" value={form.region} onChange={(event) => setForm((prev) => ({ ...prev, region: event.target.value }))} />
                </Field>
                <Field label="Postal code" htmlFor="addr-postal">
                  <Input id="addr-postal" value={form.postal} onChange={(event) => setForm((prev) => ({ ...prev, postal: event.target.value }))} />
                </Field>
                <Field label="Country" htmlFor="addr-country">
                  <Input id="addr-country" value={form.country} onChange={(event) => setForm((prev) => ({ ...prev, country: event.target.value }))} />
                </Field>
              </div>
            </section>

            {error && <p className="text-small text-danger" role="alert">{error}</p>}
            <Button type="submit" loading={saving}>Save changes</Button>
          </form>

          <aside className="space-y-3">
            <p className="eyebrow">Shortcuts</p>
            {shortcuts.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-center gap-3 rounded-md border border-line bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-surface-2 text-muted">{item.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-small font-medium">{item.label}</p>
                  <p className="text-caption text-muted">{item.description}</p>
                </div>
                <ArrowRight size={14} className="text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </aside>
        </div>
      </div>
    </>
  )
}
