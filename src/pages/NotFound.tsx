import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAsync } from '@/lib/hooks'
import { listCategories } from '@/lib/api'
import { Seo } from '@/components/layout/Seo'
import { Button, Skeleton } from '@/components/ui/primitives'

export default function NotFound() {
  const { data: categories, loading } = useAsync(() => listCategories(), [])
  return (
    <>
      <Seo title="Page not found" description="That page is not on the shelf. Browse the collection instead." />
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-2 max-w-xl text-h1 text-balance">That page is not on the shelf</h1>
        <p className="mt-3 max-w-md text-small text-muted">
          The listing may have sold, or the link may have a typo. Here is the rest of the catalog.
        </p>
        <form action="/search" method="get" className="mt-6 flex w-full max-w-sm gap-2">
          <input
            type="search"
            name="q"
            placeholder="Search listings"
            aria-label="Search listings"
            className="h-11 w-full rounded-sm border border-line bg-surface px-3 text-small"
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
        <div className="mt-8 w-full max-w-2xl">
          <p className="eyebrow mb-3">Browse by category</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {loading
              ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12" />)
              : categories?.map((category) => (
                  <Link
                    key={category.id}
                    to={`/browse?category=${category.slug}`}
                    className="group flex items-center justify-between rounded-sm border border-line bg-surface px-4 py-3 text-small transition-colors hover:border-accent"
                  >
                    {category.name}
                    <ArrowRight size={14} className="text-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
          </div>
        </div>
        <Link to="/" className="mt-8"><Button>Back to the storefront</Button></Link>
      </div>
    </>
  )
}
