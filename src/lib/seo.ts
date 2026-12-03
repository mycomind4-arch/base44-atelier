interface SeoInput {
  title: string
  description?: string
  image?: string
  jsonLd?: Record<string, unknown>
  siteName?: string
}

function setMeta(attr: 'name' | 'property', key: string, content?: string) {
  if (!content) return
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

export function applySeo({ title, description, image, jsonLd, siteName = 'Atelier Market' }: SeoInput) {
  document.title = `${title} · ${siteName}`
  setMeta('name', 'description', description)
  setMeta('property', 'og:title', `${title} · ${siteName}`)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:type', 'website')
  setMeta('property', 'og:site_name', siteName)
  if (image) setMeta('property', 'og:image', image)
  setMeta('name', 'twitter:card', 'summary_large_image')

  const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  const href = window.location.origin + window.location.pathname
  if (canonical) canonical.href = href
  else {
    const link = document.createElement('link')
    link.rel = 'canonical'
    link.href = href
    document.head.appendChild(link)
  }

  document.querySelectorAll('script[data-atelier-jsonld]').forEach((node) => node.remove())
  if (jsonLd) {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.atelierJsonld = 'true'
    script.textContent = JSON.stringify(jsonLd)
    document.head.appendChild(script)
  }
}

export function productJsonLd(input: {
  name: string
  description: string
  image: string
  brand?: string | null
  sku: string
  price: number
  currency: string
  inStock: boolean
  rating?: number
  reviewCount?: number
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.name,
    description: input.description.slice(0, 300),
    image: [input.image],
    brand: input.brand ? { '@type': 'Brand', name: input.brand } : undefined,
    sku: input.sku,
    offers: {
      '@type': 'Offer',
      priceCurrency: input.currency,
      price: input.price.toFixed(2),
      availability: input.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating:
      input.rating && input.reviewCount
        ? { '@type': 'AggregateRating', ratingValue: input.rating, reviewCount: input.reviewCount }
        : undefined,
  }
}
