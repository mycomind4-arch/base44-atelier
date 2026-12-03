import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Category } from '@/types'
import { browseProducts, deleteCategory, listAllCategories, reorderCategories, saveCategory } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useToast } from '@/contexts/ToastContext'
import { slugify } from '@/data/seed'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Badge, Button, Field, ImageFrame, Input, Select, Skeleton, Textarea } from '@/components/ui/primitives'
import { ConfirmDialog, Modal } from '@/components/ui/overlays'
import { ADMIN_NAV } from '../seller/nav'

interface Draft {
  id?: string
  name: string
  slug: string
  description: string
  image_url: string
  sort_order: number
  is_active: boolean
}

const empty: Draft = { name: '', slug: '', description: '', image_url: '', sort_order: 1, is_active: true }

export default function AdminCategories() {
  const { toast } = useToast()
  const { data, loading, reload } = useAsync(() => listAllCategories(), [])
  const counts = useAsync(() => browseProducts({ perPage: 200 }), [])
  const [editing, setEditing] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const [reassignTo, setReassignTo] = useState('')
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [slugEdited, setSlugEdited] = useState(false)

  useEffect(() => {
    if (editing && !slugEdited && editing.name) {
      setEditing((prev) => (prev ? { ...prev, slug: slugify(prev.name) } : prev))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.name])

  const countFor = (slug: string) => counts.data?.categoryCounts.find((c) => c.slug === slug)?.count ?? 0

  const save = async () => {
    if (!editing) return
    setSaving(true)
    setError(null)
    try {
      await saveCategory(editing)
      toast(editing.id ? 'Category updated.' : 'Category created.')
      setEditing(null)
      setSlugEdited(false)
      reload()
      counts.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the category.')
    } finally {
      setSaving(false)
    }
  }

  const move = async (index: number, direction: -1 | 1) => {
    if (!data) return
    const next = [...data]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    try {
      await reorderCategories(next.map((category) => category.id))
      reload()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not reorder.', { variant: 'error' })
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeletingBusy(true)
    try {
      await deleteCategory(deleting.id, reassignTo || undefined)
      toast('Category deleted.')
      setDeleting(null)
      setReassignTo('')
      reload()
      counts.reload()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete the category.', { variant: 'error' })
    } finally {
      setDeletingBusy(false)
    }
  }

  return (
    <>
      <Seo title="Categories" description="Manage the marketplace shelves." />
      <ConsoleShell title="Owner console" nav={ADMIN_NAV}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Categories</p>
            <h1 className="mt-1.5 text-h2">The shelves</h1>
          </div>
          <Button size="sm" onClick={() => { setEditing({ ...empty, sort_order: (data?.length ?? 0) + 1 }); setSlugEdited(false) }}>
            <Plus size={14} /> New category
          </Button>
        </div>

        <div className="mt-6 overflow-hidden rounded-md border border-line bg-surface">
          {loading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : (
            <table className="w-full text-left text-small">
              <thead className="border-b border-line bg-surface-2 text-caption uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="w-16 px-3 py-2.5 font-medium">Order</th>
                  <th className="px-3 py-2.5 font-medium">Category</th>
                  <th className="px-3 py-2.5 font-medium">Slug</th>
                  <th className="px-3 py-2.5 font-medium">Listings</th>
                  <th className="px-3 py-2.5 font-medium">Active</th>
                  <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data?.map((category, index) => (
                  <tr key={category.id} className="hover:bg-surface-2/50">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-0.5">
                        <button type="button" onClick={() => move(index, -1)} aria-label={`Move ${category.name} up`} className="rounded-sm p-1 text-muted hover:text-ink"><ChevronUp size={14} /></button>
                        <button type="button" onClick={() => move(index, 1)} aria-label={`Move ${category.name} down`} className="rounded-sm p-1 text-muted hover:text-ink"><ChevronDown size={14} /></button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 shrink-0"><ImageFrame src={category.image_url} alt="" ratio="aspect-square" /></div>
                        <div>
                          <p className="font-medium">{category.name}</p>
                          <p className="clamp-1 max-w-72 text-caption text-muted">{category.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-caption text-muted">{category.slug}</td>
                    <td className="px-3 py-2.5">{countFor(category.slug)}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={category.is_active ? 'success' : 'outline'}>{category.is_active ? 'Active' : 'Hidden'}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => { setEditing({ ...category }); setSlugEdited(true) }}
                          aria-label={`Edit ${category.name}`}
                          className="rounded-sm p-1.5 text-muted hover:text-ink"
                        >
                          <Pencil size={14} />
                        </button>
                        <button type="button" onClick={() => { setDeleting(category); setReassignTo('') }} aria-label={`Delete ${category.name}`} className="rounded-sm p-1.5 text-muted hover:text-danger">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </ConsoleShell>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit category' : 'New category'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
            <Button onClick={save} loading={saving}>Save category</Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <Field label="Name" htmlFor="c-name" required>
              <Input id="c-name" value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
            </Field>
            <Field label="Slug" htmlFor="c-slug" hint="Used in /browse?category=…">
              <Input
                id="c-slug"
                value={editing.slug}
                onChange={(event) => { setSlugEdited(true); setEditing({ ...editing, slug: slugify(event.target.value) }) }}
              />
            </Field>
            <Field label="Description" htmlFor="c-description">
              <Textarea id="c-description" value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} />
            </Field>
            <Field label="Image URL" htmlFor="c-image" hint="4:5 works best.">
              <Input id="c-image" value={editing.image_url} onChange={(event) => setEditing({ ...editing, image_url: event.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Sort order" htmlFor="c-sort">
                <Input id="c-sort" inputMode="numeric" value={String(editing.sort_order)} onChange={(event) => setEditing({ ...editing, sort_order: Number(event.target.value.replace(/\D/g, '')) || 1 })} />
              </Field>
              <div className="flex items-end pb-3">
                <label className="flex items-center gap-2.5 text-small">
                  <input type="checkbox" checked={editing.is_active} onChange={(event) => setEditing({ ...editing, is_active: event.target.checked })} className="h-4 w-4 accent-accent" />
                  Visible on the storefront
                </label>
              </div>
            </div>
            {error && <p className="field-error" role="alert">{error}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete this category?"
        description="A category with listings must be reassigned first, so no listing is orphaned."
        confirmLabel="Delete category"
        destructive
        loading={deletingBusy}
      >
        {deleting && (
          <div className="space-y-4">
            <p className="text-small text-muted">{deleting.name} currently holds {countFor(deleting.slug)} active listings.</p>
            {countFor(deleting.slug) > 0 && (
              <Field label="Reassign listings to" htmlFor="reassign">
                <Select id="reassign" value={reassignTo} onChange={(event) => setReassignTo(event.target.value)}>
                  <option value="">Choose a category…</option>
                  {data?.filter((category) => category.id !== deleting.id).map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </Select>
              </Field>
            )}
          </div>
        )}
      </ConfirmDialog>
    </>
  )
}
