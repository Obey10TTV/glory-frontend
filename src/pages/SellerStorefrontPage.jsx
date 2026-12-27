import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { FiArrowDown, FiArrowLeft, FiArrowRight } from 'react-icons/fi'
import { getSellerStorefront } from '../api'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import StorefrontSections from '../components/StorefrontSections'
import { getProductReferenceImage } from '../utils/productImage'
import { loadMarketCatalogue } from '../utils/marketCatalogue'
import { StorefrontSeo } from '../components/Seo'
import useCampaignClock from '../context/useCampaignClock'
import { getMarket } from '../data/markets'
import { useMarket } from '../context/MarketContext'
import { sectionStyle, storefrontThemeClass } from '../utils/sellerStorefront'
import './SellerStorefrontPage.css'

const SellerStorefrontPage = () => {
  const { sellerId } = useParams()
  const [params, setParams] = useSearchParams()
  const { market: activeMarket } = useMarket()
  const demo = sellerId === 'enore'
  const market = activeMarket.code === 'NG' || !params.has('market') ? activeMarket : getMarket(params.get('market'))
  const page = Math.min(1000, Math.max(1, Number.parseInt(params.get('page'), 10) || 1))
  const requestKey = `${sellerId}:${market.code}:${page}`
  const [result, setResult] = useState(null)
  const current = result?.key === requestKey ? result : null
  const { store, items, pagination, error } = current || {}
  const expiresAt = Date.parse(store?.promotion?.endsAt)
  const storeExpiry = Date.parse(store?.expiresAt)
  const now = useCampaignClock(Math.min(expiresAt || Infinity, storeExpiry || Infinity))
  const expired = storeExpiry <= now
  const promotion = !store?.promotion?.endsAt || expiresAt > now ? store?.promotion : null

  useEffect(() => {
    const controller = new AbortController()
    const request = demo
      ? loadMarketCatalogue(market.code, controller.signal).then(products => {
        const sampleNames = ['Curl Defining Cream', 'Rosemary Mint Hair Growth Oil', 'Jamaican Black Castor Oil', 'Deep Moisture Hair Mask', 'African Black Soap Body Wash']
        const items = products.filter(item => sampleNames.includes(item.name) && getProductReferenceImage(item))
        return { data: {
          store: {
            name: 'Enore', theme: 'ivory', imageUrl: '/images/home/uk-haircare-hero.webp',
            motion: { hero: 'fade', picks: 'rise' },
            layouts: { hero: 'editorial', story: 'bold', picks: 'editorial', Haircare: 'bold' },
            rows: [...new Set(items.map(item => item.category))].map(category => ({
              category, items: items.filter(item => item.category === category)
            })),
            sections: ['picks', 'story', 'products'], featured: items.slice(0, 2),
            story: 'We started with wash day. A curl cream, a few drops of oil and a little time to yourself. Our body care edit brings that same ritual to the rest of your routine.'
          },
          items, pagination: { total: items.length, pages: 1 }
        } }
      })
      : getSellerStorefront(sellerId, { market: market.code, page }, controller.signal)
    request
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ ...data, key: requestKey })
      })
      .catch(requestError => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            error: requestError.response?.status === 404
              ? 'This storefront is unavailable.'
              : 'This storefront could not load. Try again shortly.'
          })
        }
      })
    return () => controller.abort()
  }, [sellerId, market.code, page, requestKey, demo])

  const scrollToProducts = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const target = document.getElementById('storefront-products')
    if (!target) return
    event.preventDefault()
    if (window.location.hash !== '#storefront-products') {
      window.history.pushState(window.history.state, '', '#storefront-products')
    }
    target.focus({ preventScroll: true })
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  const changePage = number => {
    setParams({ market: market.code, page: String(number) })
  }

  return (
    <div className='glory-page glory-seller-storefront'>
      <Navbar />
      <main>
        {!current && <p className='glory-storefront-feedback' role='status'>Loading storefront…</p>}
        {(error || expired) && (
          <div className='glory-storefront-feedback'>
            <p role='alert'>{error || 'This storefront is no longer open.'}</p>
            <Link to={'/' + market.slug}>Browse Glory {market.name}</Link>
          </div>
        )}

        {store && !expired && (
          <>
            {!demo && <StorefrontSeo name={store.name} />}
            <header className={`glory-storefront-banner ${sectionStyle(store, 'hero')} ${storefrontThemeClass(store.theme)}${promotion ? ' is-premium' : ''}${promotion?.mediaType === 'video' ? ' has-video' : ''}${promotion || store.imageUrl ? ' has-cover' : ''}`}>
              <div className='glory-storefront-intro'>
                <Link to='/brands'><FiArrowLeft aria-hidden='true' /> Shop Brands</Link>
                {demo && <span className='glory-storefront-sponsor-label'>Example storefront · Sample products only</span>}
                {promotion && <span className='glory-storefront-sponsor-label'>Ad · Premium storefront</span>}
                <h1>{store.name}</h1>
                <p>{pagination.total} {pagination.total === 1 ? 'product' : 'products'} · {market.name}</p>
                <a className='glory-storefront-shop' href='#storefront-products' onClick={scrollToProducts}>Shop products <FiArrowDown aria-hidden='true' /></a>
                {promotion?.featuredProductId && <Link className='glory-storefront-featured' to={`/products/${promotion.featuredProductId}`}>View featured product <FiArrowRight aria-hidden='true' /></Link>}
              </div>
              {(promotion || store.imageUrl) && (
                <div className='glory-storefront-creative'>
                  {promotion?.mediaType === 'video'
                    ? <video src={promotion.mediaUrl} controls playsInline muted preload='metadata' aria-label={`${store.name} campaign`} />
                    : <img src={promotion?.mediaUrl || store.imageUrl} alt='' fetchPriority='high' />}
                </div>
              )}
            </header>

            <StorefrontSections key={requestKey} sellerId={sellerId} store={store} items={items} demo={demo}>
              {pagination.pages > 1 && (
                <nav className='glory-storefront-pagination' aria-label='Storefront product pages'>
                  <button type='button' disabled={page <= 1} onClick={() => changePage(page - 1)}><FiArrowLeft aria-hidden='true' /> Previous</button>
                  <span>Page {page} of {pagination.pages}</span>
                  <button type='button' disabled={page >= pagination.pages} onClick={() => changePage(page + 1)}>Next <FiArrowRight aria-hidden='true' /></button>
                </nav>
              )}
            </StorefrontSections>
            <aside className='glory-storefront-support'>
              <div>
                <h2>Need help with a listing?</h2>
                <p>Glory support handles questions and reports.</p>
              </div>
              <Link to='/contact'>Contact Glory support <FiArrowRight aria-hidden='true' /></Link>
            </aside>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}

export default SellerStorefrontPage
