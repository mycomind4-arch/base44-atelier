import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquare } from 'lucide-react'
import { getSellerReviews, replyToReview } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDate } from '@/lib/format'
import { Seo } from '@/components/layout/Seo'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Avatar, Badge, Button, EmptyState, Rating, Select, Skeleton, Textarea } from '@/components/ui/primitives'
import { ReviewSummary } from '@/components/product/ReviewList'
import { SELLER_NAV } from './nav'

export default function SellerReviews() {
  const { profile } = useAuth()
  const { toast } = useToast()
  const [ratingFilter, setRatingFilter] = useState(0)
  const [sort, setSort] = useState<'newest' | 'highest' | 'lowest'>('newest')
  const [composer, setComposer] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const { data, loading, reload } = useAsync(
    () => (profile ? getSellerReviews(profile.id) : Promise.resolve([])),
    [profile?.id],
  )

  const filtered = useMemo(() => {
    const list = (data ?? []).filter((review) => (ratingFilter ? review.rating === ratingFilter : true))
    return [...list].sort((a, b) => {
      if (sort === 'highest') return b.rating - a.rating
      if (sort === 'lowest') return a.rating - b.rating
      return +new Date(b.created_at) - +new Date(a.created_at)
    })
  }, [data, ratingFilter, sort])

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>()
    filtered.forEach((review) => {
      const key = review.product_id
      map.set(key, [...(map.get(key) ?? []), review])
    })
    return [...map.entries()]
  }, [filtered])

  const saveReply = async (reviewId: string) => {
    setSaving(true)
    try {
      await replyToReview(reviewId, draft)
      toast('Reply published.')
      setComposer(null)
      setDraft('')
      reload()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not publish the reply.', { variant: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Seo title="Seller reviews" description="Reviews on your listings and your public replies." />
      <ConsoleShell title="Seller console" nav={SELLER_NAV}>
        <div>
          <p className="eyebrow">Reviews</p>
          <h1 className="mt-1.5 text-h2">What buyers said</h1>
          <p className="mt-1 text-small text-muted">One reply per review, visible publicly under a “Seller response” label.</p>
        </div>

        {loading ? (
          <div className="mt-6 space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-md" />)}</div>
        ) : !data?.length ? (
          <div className="mt-6">
            <EmptyState
              icon={<MessageSquare size={20} strokeWidth={1.5} />}
              title="No reviews yet"
              description="Buyers can review a listing once an order for it has been delivered. Publish more listings to get the first one."
              action={<Link to="/seller/products"><Button>Manage products</Button></Link>}
            />
          </div>
        ) : (
          <>
            <div className="mt-6 rounded-md border border-line bg-surface p-5">
              <ReviewSummary reviews={data} />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="seller-review-filter" className="text-caption text-muted">Filter</label>
                <Select id="seller-review-filter" value={String(ratingFilter)} onChange={(event) => setRatingFilter(Number(event.target.value))} className="h-9 w-32 text-small">
                  <option value="0">All ratings</option>
                  {[5, 4, 3, 2, 1].map((star) => <option key={star} value={star}>{star} stars</option>)}
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="seller-review-sort" className="text-caption text-muted">Sort</label>
                <Select id="seller-review-sort" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} className="h-9 w-36 text-small">
                  <option value="newest">Newest</option>
                  <option value="highest">Highest rated</option>
                  <option value="lowest">Lowest rated</option>
                </Select>
              </div>
            </div>

            <div className="mt-5 space-y-6">
              {grouped.map(([productId, reviews]) => {
                const product = reviews[0].product
                return (
                  <section key={productId} className="rounded-md border border-line bg-surface">
                    <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
                      <Link to={`/product/${product.slug}`} className="text-small font-medium hover:text-accent">{product.title}</Link>
                      <span className="text-caption text-muted">{reviews.length} review{reviews.length === 1 ? '' : 's'}</span>
                    </div>
                    <ul className="divide-y divide-line">
                      {reviews.map((review) => (
                        <li key={review.id} className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <Avatar name={review.author_name} size={32} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <p className="text-small font-medium">{review.author_name}</p>
                                <Rating value={review.rating} size={12} />
                                <span className="text-caption text-muted">{formatDate(review.created_at)}</span>
                                {review.order_item_id && <Badge tone="success">Verified</Badge>}
                              </div>
                              <p className="mt-1.5 text-small font-medium">{review.title}</p>
                              <p className="mt-0.5 text-small text-ink/80">{review.body}</p>

                              {review.seller_reply && (
                                <div className="mt-2.5 rounded-sm border-l-2 border-accent bg-surface-2 px-3 py-2">
                                  <p className="text-caption uppercase tracking-[0.08em] text-accent">Your response</p>
                                  <p className="mt-0.5 text-small">{review.seller_reply}</p>
                                </div>
                              )}

                              {composer === review.id ? (
                                <div className="mt-3">
                                  <Textarea
                                    value={draft}
                                    onChange={(event) => setDraft(event.target.value.slice(0, 500))}
                                    maxLength={500}
                                    aria-label="Your reply"
                                    placeholder="Thank the buyer, explain what changed, or offer to make it right."
                                  />
                                  <div className="mt-2 flex items-center gap-2">
                                    <Button size="sm" onClick={() => saveReply(review.id)} loading={saving}>Publish reply</Button>
                                    <Button size="sm" variant="ghost" onClick={() => { setComposer(null); setDraft('') }}>Cancel</Button>
                                    <span className="ml-auto text-caption text-muted">{draft.length}/500</span>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => { setComposer(review.id); setDraft(review.seller_reply ?? '') }}
                                  className="mt-2 text-caption text-accent underline underline-offset-4"
                                >
                                  {review.seller_reply ? 'Edit reply' : 'Reply'}
                                </button>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                )
              })}
            </div>
          </>
        )}
      </ConsoleShell>
    </>
  )
}
