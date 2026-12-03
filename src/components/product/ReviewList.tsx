import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, MessageSquare } from 'lucide-react'
import type { Product, Review } from '@/types'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/format'
import { Avatar, Badge, Button, EmptyState, Rating, Select } from '@/components/ui/primitives'

interface Props {
  reviews: (Review & { product?: Product })[]
  canWrite?: boolean
  writeHint?: string
  onWrite?: () => void
  showProduct?: boolean
  paginate?: boolean
}

const PAGE_SIZE = 5

export function ReviewSummary({ reviews }: { reviews: Review[] }) {
  const total = reviews.length
  const average = total ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }))
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
      <div className="text-center sm:text-left">
        <p className="font-display text-[2.5rem] leading-none">{average.toFixed(1)}</p>
        <div className="mt-2 flex justify-center sm:justify-start"><Rating value={average} size={15} /></div>
        <p className="mt-1.5 text-caption text-muted">{total} review{total === 1 ? '' : 's'}</p>
      </div>
      <div className="flex-1 space-y-1.5">
        {distribution.map((row) => (
          <div key={row.star} className="flex items-center gap-2.5 text-caption text-muted">
            <span className="w-6 text-right">{row.star}★</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-pill bg-surface-2">
              <div className="h-full rounded-pill bg-accent" style={{ width: total ? `${(row.count / total) * 100}%` : '0%' }} />
            </div>
            <span className="w-6">{row.count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ReviewList({ reviews, canWrite, writeHint, onWrite, showProduct, paginate = true }: Props) {
  const [ratingFilter, setRatingFilter] = useState(0)
  const [sort, setSort] = useState<'newest' | 'highest' | 'lowest'>('newest')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const list = reviews.filter((review) => (ratingFilter ? review.rating === ratingFilter : true))
    return [...list].sort((a, b) => {
      if (sort === 'highest') return b.rating - a.rating || +new Date(b.created_at) - +new Date(a.created_at)
      if (sort === 'lowest') return a.rating - b.rating || +new Date(b.created_at) - +new Date(a.created_at)
      return +new Date(b.created_at) - +new Date(a.created_at)
    })
  }, [reviews, ratingFilter, sort])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = paginate ? filtered.slice((Math.min(page, pageCount) - 1) * PAGE_SIZE, Math.min(page, pageCount) * PAGE_SIZE) : filtered

  if (reviews.length === 0) {
    return (
      <EmptyState
        title="No reviews yet"
        description="Reviews come from buyers after a delivered purchase. Be the first to write one."
        icon={<MessageSquare size={20} strokeWidth={1.5} />}
      />
    )
  }

  return (
    <div>
      <ReviewSummary reviews={reviews} />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
        <div className="flex items-center gap-2">
          <label htmlFor="review-filter" className="text-caption text-muted">Filter</label>
          <Select
            id="review-filter"
            value={String(ratingFilter)}
            onChange={(event) => { setRatingFilter(Number(event.target.value)); setPage(1) }}
            className="h-9 w-32 text-small"
          >
            <option value="0">All ratings</option>
            {[5, 4, 3, 2, 1].map((star) => <option key={star} value={star}>{star} stars</option>)}
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="review-sort" className="text-caption text-muted">Sort</label>
          <Select
            id="review-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as typeof sort)}
            className="h-9 w-36 text-small"
          >
            <option value="newest">Newest</option>
            <option value="highest">Highest rated</option>
            <option value="lowest">Lowest rated</option>
          </Select>
        </div>
      </div>

      <ul className="divide-y divide-line">
        {visible.map((review) => (
          <li key={review.id} className="py-6">
            <div className="flex items-start gap-3">
              <Avatar name={review.author_name} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-small font-medium">{review.author_name}</p>
                  <Rating value={review.rating} size={12} />
                  <span className="text-caption text-muted">{formatDate(review.created_at)}</span>
                  {review.order_item_id && (
                    <span className="inline-flex items-center gap-1 text-caption text-success">
                      <CheckCircle2 size={12} /> Verified purchase
                    </span>
                  )}
                </div>
                {showProduct && review.product && (
                  <Link to={`/product/${review.product.slug}`} className="mt-1 block text-caption text-accent hover:underline">
                    {review.product.title}
                  </Link>
                )}
                <p className="mt-2 text-small font-medium">{review.title}</p>
                <p className="mt-1 text-small text-ink/80">{review.body}</p>
                {review.seller_reply && (
                  <div className="mt-3 rounded-sm border-l-2 border-accent bg-surface-2 px-3.5 py-2.5">
                    <p className="text-caption font-medium uppercase tracking-[0.08em] text-accent">Seller response</p>
                    <p className="mt-1 text-small text-ink/85">{review.seller_reply}</p>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {paginate && pageCount > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {Array.from({ length: pageCount }).map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setPage(index + 1)}
              aria-current={page === index + 1 ? 'page' : undefined}
              className={cn(
                'h-8 min-w-8 rounded-sm px-2 text-caption transition-colors',
                page === index + 1 ? 'bg-ink text-bg' : 'border border-line hover:bg-surface-2',
              )}
            >
              {index + 1}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {canWrite ? (
          <Button onClick={onWrite}>Write a review</Button>
        ) : writeHint ? (
          <p className="text-caption text-muted">{writeHint}</p>
        ) : null}
      </div>
    </div>
  )
}

export function RatingBadge({ value }: { value: number }) {
  return <Badge tone="olive">{value.toFixed(1)} ★</Badge>
}
