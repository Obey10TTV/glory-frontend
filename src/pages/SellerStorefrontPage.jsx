import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { FiArrowDown, FiArrowLeft, FiArrowRight } from 'react-icons/fi'
import { getSellerStorefront } from '../api'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ProductCard from '../components/ProductCard'
import { StorefrontSeo } from '../components/Seo'
import useCampaignClock from '../context/useCampaignClock'
import { getMarket } from '../data/markets'
import { useMarket } from '../context/MarketContext'
import { storefrontThemeClass } from '../utils/sellerStorefront'
import './SellerStorefrontPage.css'

const SellerStorefrontPage = () => {
  const { sellerId } = useParams()
  const [params, setParams] = useSearchParams()
  const { market: activeMarket } = useMarket()
  const market = activeMarket.code === 'NG' ? activeMarket : getMarket(params.get('market'))
  const page = Math.min(1000, Math.max(1, Number.parseInt(params.get('page'), 10) || 1))
  const requestKey = `${sellerId}:${market.code}:${page}`
  const [result, setResult] = useState(null)
  const current = result?.key === requestKey ? result : null
  const { store, items, pagination, error } = current || {}
  const expiresAt = Date.parse(store?.promotion?.endsAt)
  const now = useCampaignClock(expiresAt)
  const promotion = !store?.promotion?.endsAt || expiresAt > now ? store?.promotion : null

  useEffect(() => {
    const controller = new AbortController()
    getSellerStorefront(sellerId, { market: market.code, page }, controller.signal)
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
  }, [sellerId, market.code, page, requestKey])

  const changePage = number => {
    setParams({ market: market.code, page: String(number) })
  }

  return (
    <div className='glory-page glory-seller-storefront'>
      <Navbar />
      <main>
        {!current && <p className='glory-storefront-feedback' role='status'>Loading storefront…</p>}
        {error && (
          <div className='glory-storefront-feedback'>
            <p role='alert'>{error}</p>
            <Link to={'/' + market.slug}>Browse Glory {market.name}</Link>
          </div>
        )}

        {store && (
          <>
            <StorefrontSeo name={store.name} />
            <header className={`glory-storefront-banner ${storefrontThemeClass(store.theme)}${promotion ? ' is-premium' : ''}${promotion || store.imageUrl ? ' has-cover' : ''}`}>
              <div className='glory-storefront-intro'>
                <Link to={'/' + market.slug}><FiArrowLeft aria-hidden='true' /> Glory {market.name}</Link>
                {promotion && <span className='glory-storefront-sponsor-label'>Ad · Premium storefront</span>}
                <h1>{store.name}</h1>
                <p>{pagination.total} {pagination.total === 1 ? 'product' : 'products'} · {market.name}</p>
                <a className='glory-storefront-shop' href='#storefront-products'>Shop products <FiArrowDown aria-hidden='true' /></a>
                {promotion?.featuredProductId && <Link className='glory-storefront-featured' to={`/products/${promotion.featuredProductId}`}>View featured product <FiArrowRight aria-hidden='true' /></Link>}
              </div>
              {(promotion || store.imageUrl) && (
                <div className='glory-storefront-creative'>
                  {!store.imageUrl && promotion?.mediaType === 'video'
                    ? <video src={promotion.mediaUrl} controls playsInline muted preload='metadata' aria-label={`${store.name} campaign`} />
                    : <img src={store.imageUrl || promotion?.mediaUrl} alt='' fetchPriority='high' />}
                </div>
              )}
            </header>

            <section className='glory-storefront-products' id='storefront-products' aria-labelledby='storefront-products-title'>
              <h2 id='storefront-products-title'>Shop {store.name}</h2>
              {items.length > 0 ? (
                <div className='glory-storefront-grid'>
                  {items.map(product => <ProductCard key={product._id} product={product} compact showMarket />)}
                </div>
              ) : <p>No products on this page.</p>}
              {pagination.pages > 1 && (
                <nav className='glory-storefront-pagination' aria-label='Storefront product pages'>
                  <button type='button' disabled={page <= 1} onClick={() => changePage(page - 1)}><FiArrowLeft aria-hidden='true' /> Previous</button>
                  <span>Page {page} of {pagination.pages}</span>
                  <button type='button' disabled={page >= pagination.pages} onClick={() => changePage(page + 1)}>Next <FiArrowRight aria-hidden='true' /></button>
                </nav>
              )}
            </section>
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
