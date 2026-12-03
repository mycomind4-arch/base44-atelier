import { useSearchParams } from 'react-router-dom'
import { BrowseView } from '@/components/product/BrowseView'
import { Seo } from '@/components/layout/Seo'

export default function Browse() {
  const [params] = useSearchParams()
  const category = params.get('category')
  const label = category
    ? category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : undefined
  return (
    <>
      <Seo
        title={label ? `${label} for sale` : 'Browse vintage camera & studio gear'}
        description="Filter vintage camera bodies, lenses, broadcast equipment and darkroom supplies by condition, price, shop and rating."
      />
      <BrowseView
        heading={label ? label : 'The collection'}
        description="Every listing is graded on the same four-point scale, photographed under the same light, and sold by a shop you can inspect before you buy."
      />
    </>
  )
}
