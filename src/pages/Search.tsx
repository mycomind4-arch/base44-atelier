import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BrowseView } from '@/components/product/BrowseView'
import { Seo } from '@/components/layout/Seo'

export default function Search() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const query = (params.get('q') ?? '').trim()

  useEffect(() => {
    if (!query || query.length < 2) navigate('/browse', { replace: true })
  }, [query, navigate])

  return (
    <>
      <Seo
        title={query ? `Search: ${query}` : 'Search listings'}
        description={`Listings matching “${query}” across titles, descriptions, tags and shops.`}
      />
      <BrowseView mode="search" heading={query ? `Results for “${query}”` : 'Search'} />
    </>
  )
}
