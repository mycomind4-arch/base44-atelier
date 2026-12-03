import { Link } from 'react-router-dom'
import { Store } from 'lucide-react'
import { listShops } from '@/lib/api'
import { useAsync } from '@/lib/hooks'
import { Seo } from '@/components/layout/Seo'
import { Button, EmptyState, Skeleton } from '@/components/ui/primitives'
import { ShopCard } from '@/components/product/ShopCard'

export default function Shops() {
  const { data, loading } = useAsync(() => listShops(), [])
  return (
    <>
      <Seo
        title="Shop directory"
        description="Independent dealers and collectors selling vintage camera, lens, broadcast and darkroom equipment."
      />
      <div className="container-page py-10 sm:py-14">
        <p className="eyebrow">The dealers</p>
        <h1 className="mt-1.5 text-h1 text-balance">Every shop on the market</h1>
        <p className="mt-2 max-w-2xl text-small text-muted">
          Each shop keeps its own inventory, dispatch window and returns policy. Follow the ones whose grading you trust.
        </p>

        <div className="mt-10">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-72 rounded-md" />)}
            </div>
          ) : !data?.length ? (
            <EmptyState
              icon={<Store size={20} strokeWidth={1.5} />}
              title="No shops yet"
              description="Be the first dealer on the market. Opening a shop takes about three minutes."
              action={<Link to="/sell"><Button>Open a shop</Button></Link>}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((shop) => <ShopCard key={shop.id} shop={shop} />)}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
