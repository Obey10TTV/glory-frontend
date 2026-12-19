import { useEffect, useLayoutEffect } from 'react'
import { useLocation } from 'react-router'
import { canonicalFor, nigeriaHomeMetadata, productMetadata, routeMetadata, shareUrl, storefrontMetadata } from '../data/siteMetadata'

const setMeta = (selector, attribute, value) => {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement('meta')
    const [key, rawValue] = attribute.split('=')
    element.setAttribute(key, rawValue)
    document.head.appendChild(element)
  }
  element.setAttribute('content', value)
}

const applySeo = ({ title, description, image, canonical, type = 'website', robots = 'index,follow' }) => {
  document.title = title
  setMeta('meta[name="description"]', 'name=description', description)
  setMeta('meta[name="robots"]', 'name=robots', robots)
  setMeta('meta[property="og:title"]', 'property=og:title', title)
  setMeta('meta[property="og:description"]', 'property=og:description', description)
  setMeta('meta[property="og:type"]', 'property=og:type', type)
  setMeta('meta[property="og:url"]', 'property=og:url', canonical)
  setMeta('meta[name="twitter:card"]', 'name=twitter:card', 'summary_large_image')
  setMeta('meta[property="og:image"]', 'property=og:image', shareUrl(image))
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = canonical
}

const SeoManager = ({ nigeriaOpen }) => {
  const location = useLocation()
  useLayoutEffect(() => {
    const { pathname, search } = location
    const metadata = pathname === '/ng' && nigeriaOpen ? nigeriaHomeMetadata : routeMetadata(pathname)
    applySeo({ ...metadata, canonical: canonicalFor(pathname, search) })
  }, [location.pathname, location.search, nigeriaOpen])
  return null
}

export const ProductSeo = ({ product }) => {
  useEffect(() => {
    if (!product) return undefined
    const canonical = canonicalFor('/products/' + product._id)
    applySeo({ ...productMetadata(product), canonical })
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.gloryProduct = product._id
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      image: [product.image, ...(product.images || [])].filter(Boolean),
      description: product.description,
      sku: product.sku || undefined,
      brand: { '@type': 'Brand', name: product.brand },
      aggregateRating: product.numReviews > 0 ? { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.numReviews } : undefined,
      offers: product.price == null ? undefined : {
        '@type': 'Offer',
        priceCurrency: product.currency || 'GBP',
        price: product.price,
        availability: product.countInStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: canonical
      }
    })
    document.head.appendChild(script)
    return () => script.remove()
  }, [product])
  return null
}

export const StorefrontSeo = ({ name }) => {
  const { pathname, search } = useLocation()
  useEffect(() => {
    if (name) applySeo({ ...storefrontMetadata(name), canonical: canonicalFor(pathname, search) })
  }, [name, pathname, search])
  return null
}

export default SeoManager
