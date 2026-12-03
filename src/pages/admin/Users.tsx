import { useMemo, useState } from 'react'
import { Search, ShieldOff, ShieldCheck } from 'lucide-react'
import type { AdminUserRow } from '@/lib/api'
import { listUsers, setUserRole, setUserStatus } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDate, roleLabel } from '@/lib/format'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Avatar, Badge, Button, EmptyState, Field, Input, Select, Skeleton, Textarea } from '@/components/ui/primitives'
import { Modal } from '@/components/ui/overlays'
import { ADMIN_NAV } from '../seller/nav'

export default function AdminUsers() {
  const { profile } = useAuth()
  const { toast } = useToast()
  const { data, loading, reload } = useAsync(() => listUsers(), [])
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [banTarget, setBanTarget] = useState<AdminUserRow | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const users = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (data ?? []).filter((user) => {
      if (term && !`${user.display_name} ${user.email}`.toLowerCase().includes(term)) return false
      if (role !== 'all' && user.role !== role) return false
      if (status !== 'all' && user.status !== status) return false
      return true
    })
  }, [data, query, role, status])

  const changeRole = async (user: AdminUserRow, next: 'buyer' | 'seller' | 'owner') => {
    try {
      await setUserRole(user.id, next)
      toast(`${user.display_name} is now a ${next}.`)
      reload()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not change the role.', { variant: 'error' })
    }
  }

  const toggleStatus = async (user: AdminUserRow) => {
    if (user.status === 'active') {
      setBanTarget(user)
      setReason('')
      return
    }
    try {
      await setUserStatus(user.id, 'active')
      toast(`${user.display_name} can sign in again.`)
      reload()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not restore access.', { variant: 'error' })
    }
  }

  const confirmBan = async () => {
    if (!banTarget) return
    setBusy(true)
    try {
      await setUserStatus(banTarget.id, 'banned', reason)
      toast(`${banTarget.display_name} has been suspended.`)
      setBanTarget(null)
      reload()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not suspend the account.', { variant: 'error' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Seo title="Users" description="Manage roles and account status." />
      <ConsoleShell title="Owner console" nav={ADMIN_NAV}>
        <div>
          <p className="eyebrow">Users</p>
          <h1 className="mt-1.5 text-h2">Accounts</h1>
          <p className="mt-1 text-small text-muted">You cannot change your own role or suspend your own account.</p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email" aria-label="Search users" className="pl-9" />
          </div>
          <Select value={role} onChange={(event) => setRole(event.target.value)} aria-label="Filter by role" className="w-36">
            <option value="all">All roles</option>
            <option value="buyer">Buyers</option>
            <option value="seller">Sellers</option>
            <option value="owner">Owners</option>
          </Select>
          <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status" className="w-36">
            <option value="all">Any status</option>
            <option value="active">Active</option>
            <option value="banned">Suspended</option>
          </Select>
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-md" />)}</div>
          ) : users.length === 0 ? (
            <EmptyState title="No accounts match" description="Try a different search or filter." />
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-md border border-line bg-surface lg:block">
                <table className="w-full text-left text-small">
                  <thead className="border-b border-line bg-surface-2 text-caption uppercase tracking-[0.06em] text-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">User</th>
                      <th className="px-4 py-2.5 font-medium">Role</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium">Joined</th>
                      <th className="px-4 py-2.5 font-medium">Listings</th>
                      <th className="px-4 py-2.5 font-medium">Orders</th>
                      <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {users.map((user) => {
                      const isSelf = user.id === profile?.id
                      return (
                        <tr key={user.id} className="hover:bg-surface-2/50">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <Avatar name={user.display_name} size={30} />
                              <div>
                                <p className="font-medium">{user.display_name}{isSelf && <span className="ml-1.5 text-caption text-muted">(you)</span>}</p>
                                <p className="text-caption text-muted">{user.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <Select
                              value={user.role}
                              disabled={isSelf}
                              onChange={(event) => changeRole(user, event.target.value as 'buyer' | 'seller' | 'owner')}
                              aria-label={`Role for ${user.display_name}`}
                              className="h-8 w-28 text-caption"
                            >
                              <option value="buyer">Buyer</option>
                              <option value="seller">Seller</option>
                              <option value="owner">Owner</option>
                            </Select>
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge tone={user.status === 'banned' ? 'danger' : 'success'}>{user.status === 'banned' ? 'Suspended' : 'Active'}</Badge>
                          </td>
                          <td className="px-4 py-2.5 text-caption text-muted">{formatDate(user.created_at)}</td>
                          <td className="px-4 py-2.5">{user.listing_count}</td>
                          <td className="px-4 py-2.5">{user.order_count}</td>
                          <td className="px-4 py-2.5 text-right">
                            <Button
                              size="sm"
                              variant={user.status === 'banned' ? 'secondary' : 'destructive'}
                              disabled={isSelf}
                              onClick={() => toggleStatus(user)}
                            >
                              {user.status === 'banned' ? <><ShieldCheck size={13} /> Unban</> : <><ShieldOff size={13} /> Ban</>}
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="space-y-3 lg:hidden">
                {users.map((user) => {
                  const isSelf = user.id === profile?.id
                  return (
                    <li key={user.id} className="rounded-md border border-line bg-surface p-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={user.display_name} size={32} />
                        <div className="min-w-0 flex-1">
                          <p className="clamp-1 text-small font-medium">{user.display_name}</p>
                          <p className="clamp-1 text-caption text-muted">{user.email}</p>
                        </div>
                        <Badge tone={user.status === 'banned' ? 'danger' : 'success'}>{user.status === 'banned' ? 'Suspended' : 'Active'}</Badge>
                      </div>
                      <p className="mt-2 text-caption text-muted">{roleLabel[user.role]} · joined {formatDate(user.created_at)} · {user.listing_count} listings · {user.order_count} orders</p>
                      <div className="mt-3 flex items-center gap-2">
                        <Select value={user.role} disabled={isSelf} onChange={(event) => changeRole(user, event.target.value as 'buyer' | 'seller' | 'owner')} aria-label={`Role for ${user.display_name}`} className="h-8 w-28 text-caption">
                          <option value="buyer">Buyer</option>
                          <option value="seller">Seller</option>
                          <option value="owner">Owner</option>
                        </Select>
                        <Button size="sm" variant={user.status === 'banned' ? 'secondary' : 'destructive'} disabled={isSelf} onClick={() => toggleStatus(user)}>
                          {user.status === 'banned' ? 'Unban' : 'Ban'}
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      </ConsoleShell>

      <Modal
        open={Boolean(banTarget)}
        onClose={() => setBanTarget(null)}
        title="Suspend this account?"
        description={banTarget ? `${banTarget.display_name} will be signed out and cannot browse, buy or sell.` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setBanTarget(null)} disabled={busy}>Cancel</Button>
            <Button variant="destructive" onClick={confirmBan} loading={busy}>Suspend account</Button>
          </>
        }
      >
        <Field label="Reason (internal)" htmlFor="ban-reason" hint="Recorded for your own reference. Not shown to the user.">
          <Textarea id="ban-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Repeated non-delivery of paid orders." />
        </Field>
      </Modal>
    </>
  )
}
