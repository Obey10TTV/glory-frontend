import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { ACTIVE_MARKETS } from '../src/data/markets.js'
import { canonicalFor, missingPage, productMetadata, routeMetadata, shareUrl, siteOrigin, sitePages, storefrontMetadata } from '../src/data/siteMetadata.js'

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char])

const meta = (attr, key, value) => `<meta ${attr}="${key}" content="${escape(value)}">`
const objectId = /^[a-f0-9]{24}$/i

export const pageHtml = (template, data, canonical) => {
  const tags = [
    `<title>${escape(data.title)}</title>`,
    meta('name', 'description', data.description),
    meta('name', 'robots', data.robots || 'index,follow'),
    meta('property', 'og:title', data.title),
    meta('property', 'og:description', data.description),
    meta('property', 'og:type', data.type || 'website'),
    meta('property', 'og:image', shareUrl(data.image)),
    meta('name', 'twitter:card', 'summary_large_image')
  ]
  if (canonical) tags.push(meta('property', 'og:url', canonical), `<link rel="canonical" href="${escape(canonical)}">`)
  return template.replace('<!-- glory-page-metadata -->', () => tags.join('\n    '))
}

async function marketProducts(market) {
  const products = []
  try {
    for (let page = 1; page <= 20; page++) {
      const url = new URL('/api/products', siteOrigin)
      url.search = new URLSearchParams({ market, page: String(page), limit: '48' })
      const response = await fetch(url, { signal: AbortSignal.timeout(4500) })
      if (!response.ok) throw Error(`HTTP ${response.status}`)
      const data = await response.json()
      if (!Array.isArray(data.items)) throw Error('unexpected catalogue response')
      products.push(...data.items)
      if (page >= (data.pagination?.pages || 1)) break
    }
  } catch (error) {
    console.warn(`[glory SEO] ${market} catalogue metadata incomplete: ${error.message}`)
  }
  return products
}

export default function staticSite() {
  return {
    name: 'glory-static-pages',
    apply: 'build',
    async closeBundle() {
      const output = 'dist'
      const template = await readFile(join(output, 'index.html'), 'utf8')
      const pages = new Map(Object.entries(sitePages).map(([path, data]) => [path, { data, canonical: canonicalFor(path) }]))
      const storefrontUrls = new Set()
      const products = process.env.GLORY_STATIC_CATALOGUE === 'off'
        ? [] : (await Promise.all(Object.keys(ACTIVE_MARKETS).map(marketProducts))).flat()
      for (const product of products) {
        if (!objectId.test(product._id || '')) continue
        const path = '/products/' + product._id
        pages.set(path, { data: productMetadata(product), canonical: canonicalFor(path) })
        const seller = product.seller
        if (!seller?.sellerProfile?.storefrontPublished || !objectId.test(seller._id || '') || !Object.hasOwn(ACTIVE_MARKETS, product.marketCode)) continue
        const storePath = '/storefront/' + seller._id
        const canonical = canonicalFor(storePath, 'market=' + product.marketCode)
        storefrontUrls.add(canonical)
        if (!pages.has(storePath)) {
          pages.set(storePath, {
            data: storefrontMetadata(seller.sellerProfile?.storeName || seller.sellerProfile?.brandName || product.brand || 'Independent seller'),
            canonical
          })
        }
      }
      const sitemapUrls = [...pages.entries()]
        .filter(([path, { data }]) => !data.robots && !path.startsWith('/storefront/'))
        .map(([, { canonical }]) => canonical)
      sitemapUrls.push(...storefrontUrls)

      pages.set('/404', { data: missingPage })
      pages.set('/product-fallback', { data: routeMetadata('/products/listing') })
      pages.set('/storefront-fallback', { data: routeMetadata('/storefront/shop') })
      pages.set('/brand-fallback', { data: routeMetadata('/brands/beauty') })
      pages.set('/market-fallback', { data: routeMetadata('/coming-soon/market') })
      await Promise.all([...pages].map(async ([path, { data, canonical }]) => {
        const file = join(output, path === '/' ? 'index.html' : path.slice(1) + '.html')
        await mkdir(dirname(file), { recursive: true })
        const homeCode = { "/ca": "CA", "/us": "US", "/gb": "GB", "/ng": "NG" }[path]
        const html = pageHtml(template, data, canonical)
        const regionalHtml = homeCode
          ? html.replace("</head>", meta("name", "glory-home-market", homeCode) + "</head>")
          : html
        await writeFile(file, path === '/404'
          ? html.replace('<div id="root"></div>', '<div id="root"><main class="glory-status-page"><h1>Page not found</h1><p>This page may have moved.</p><a href="/products">Browse beauty products</a></main></div>')
          : regionalHtml)
      }))
      await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n'
        + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + [...new Set(sitemapUrls)].map(url => `  <url><loc>${escape(url)}</loc></url>`).join('\n')
        + '\n</urlset>\n')
    }
  }
}
