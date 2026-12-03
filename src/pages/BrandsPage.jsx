import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiSearch } from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SponsoredBrandFeature from '../components/SponsoredBrandFeature'
import SponsoredCampaignCard from '../components/SponsoredCampaignCard'
import { useMarket } from '../context/MarketContext'
import useHomepageCampaigns from '../context/useHomepageCampaigns'
import { loadMarketCatalogue } from '../utils/marketCatalogue'
import { getProductCardImageUrls } from '../utils/productImage'
import { sellerStorefrontPath } from '../utils/sellerStorefront'
import './BrandsPage.css'

const collectBrands = (products, market) => {
  const stores = new Map()
  const catalogue = new Map()
  const addProduct = (entries, key, name, href, action, product) => {
    if (!entries.has(key)) {
      entries.set(key, { id: key, name, href, action, categories: new Set(), brands: new Set(), photos: new Set() })
    }
    const store = entries.get(key)
    if (product.category) store.categories.add(product.category)
    if (product.brand) store.brands.add(product.brand)
    for (const image of getProductCardImageUrls(product)) store.photos.add(image)
  }

  for (const product of products) {
    const seller = product.seller
    const id = seller?._id || seller
    const name = seller?.sellerProfile?.storeName || seller?.sellerProfile?.brandName || product.brand
    const hasStore = typeof id === 'string' && id.length > 0 && Boolean(name)
    if (hasStore) addProduct(stores, id, name, sellerStorefrontPath(product, market.code), 'Visit storefront', product)
    if (product.brand && (!hasStore || product.brand.toLocaleLowerCase(market.locale) !== name.toLocaleLowerCase(market.locale))) {
      const brand = product.brand.toLocaleLowerCase(market.locale)
      const href = '/products?' + new URLSearchParams({ brand: product.brand })
      addProduct(catalogue, brand, product.brand, href, 'Browse products', product)
    }
  }
  const byName = (left, right) => left.name.localeCompare(right.name, market.locale)
  return { stores: [...stores.values()].sort(byName), catalogue: [...catalogue.values()].sort(byName) }
}

function BrandCard({ store }) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const photo = [...store.photos][photoIndex]
  return (
    <article className='glory-brand-card'>
      <Link to={store.href}>
        <div className='glory-brand-card-photo'>
          {photo
            ? <img src={photo} alt='' loading='lazy' onError={() => setPhotoIndex(index => index + 1)} />
            : <span aria-hidden='true'>{store.name.trim().charAt(0)}</span>}
        </div>
        <div className='glory-brand-card-copy'>
          <h3>{store.name}</h3>
          {store.categories.size > 0 && <p>{[...store.categories].slice(0, 3).join(' · ')}</p>}
          <span>{store.action} <FiArrowRight aria-hidden='true' /></span>
        </div>
      </Link>
    </article>
  )
}

function BrandGrid({ entries, market }) {
  return (
    <div className='glory-brands-grid'>
      {entries.map(store => <BrandCard store={store} key={market + ':' + store.id} />)}
    </div>
  )
}

export default function BrandsPage() {
  const { market } = useMarket()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const campaigns = useHomepageCampaigns(market.code)
  const feature = campaigns.find(campaign => campaign.placement === 'homepage_hero' && campaign.creative?.mediaUrl)
  const promoted = campaigns.filter(campaign => campaign.placement !== 'homepage_hero')
  const current = result?.marketCode === market.code ? result : null
  const { stores, catalogue } = useMemo(() => collectBrands(current?.items || [], market), [current, market])
  const categories = [...new Set([...stores, ...catalogue].flatMap(store => [...store.categories]))].sort()
  const selectedCategory = categories.includes(category) ? category : ''
  const phrase = search.trim().toLocaleLowerCase(market.locale)
  const matchesFilters = store => (
    (!selectedCategory || store.categories.has(selectedCategory)) &&
    [store.name, ...store.brands].some(name => name.toLocaleLowerCase(market.locale).includes(phrase))
  )
  const visibleStores = stores.filter(matchesFilters)
  const visibleCatalogue = catalogue.filter(matchesFilters)

  useEffect(() => {
    const controller = new AbortController()
    loadMarketCatalogue(market.code, controller.signal)
      .then(items => {
        if (!controller.signal.aborted) setResult({ marketCode: market.code, items })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ marketCode: market.code, error: true })
      })
    return () => controller.abort()
  }, [market.code, attempt])

  return (
    <div className='glory-page glory-brands-page'>
      <Navbar />
      <main>
        <header className='glory-brands-intro'>
          <div className='glory-brands-intro-copy'>
            <p>{market.name}</p>
            <h1>Shop Brands</h1>
            <p>Discover independent beauty brands and explore their storefronts on Glory.</p>
            <a href='#brand-directory'>Browse brands <FiArrowRight aria-hidden='true' /></a>
          </div>
          <img src='/images/editorial/seller-studio.webp' alt='' width='960' height='720' fetchPriority='high' />
        </header>

        {(feature || promoted.length > 0) && (
          <section className='glory-brands-section' aria-labelledby='brands-sponsored-title'>
            <h2 id='brands-sponsored-title'>Sponsored storefronts</h2>
            {feature && <SponsoredBrandFeature campaign={feature} market={market} />}
            {promoted.length > 0 && (
              <div className='glory-brands-ad-track' role='group' aria-label='More sponsored storefronts' tabIndex={0}>
                {promoted.map(campaign => <SponsoredCampaignCard key={campaign.id} campaign={campaign} />)}
              </div>
            )}
          </section>
        )}

        <section className='glory-brands-section' id='brand-directory' aria-labelledby='brand-directory-title'>
          <div className='glory-brands-directory-heading'>
            <h2 id='brand-directory-title'>Brand directory</h2>
            <Link to='/products'>Browse all products <FiArrowRight aria-hidden='true' /></Link>
          </div>
          <div className='glory-brands-filters'>
            <label>
              <span>Find a brand</span>
              <span className='glory-brands-search'><FiSearch aria-hidden='true' /><input type='search' value={search} onChange={event => setSearch(event.target.value)} placeholder='Search by brand or storefront' /></span>
            </label>
            <label>
              <span>Beauty category</span>
              <select value={selectedCategory} onChange={event => setCategory(event.target.value)}>
                <option value=''>All categories</option>
                {categories.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div>
          {!current ? <p role='status'>Loading storefronts…</p> : current.error ? (
            <p role='alert'>The brand directory could not load. <button type='button' onClick={() => { setResult(null); setAttempt(value => value + 1) }}>Try again</button></p>
          ) : (
            <>
              {visibleStores.length > 0 && <BrandGrid entries={visibleStores} market={market.code} />}
              {visibleCatalogue.length > 0 && (
                <section className='glory-brands-catalogue' aria-labelledby='catalogue-brands-title'>
                  <h2 id='catalogue-brands-title'>Brands in the catalogue</h2>
                  <p>Browse product ranges from these brands in the catalogue.</p>
                  <BrandGrid entries={visibleCatalogue} market={market.code} />
                </section>
              )}
              {!visibleStores.length && !visibleCatalogue.length && (
                <p role='status'>{stores.length || catalogue.length ? 'No brands match your search.' : 'No brands are listed in this market yet.'}</p>
              )}
            </>
          )}
        </section>

        <section className='glory-brands-sell'>
          <div className='glory-brands-section'>
            <h2>Have a beauty brand?</h2>
            <Link to={'/advertise?market=' + market.code}>Advertise your storefront <FiArrowRight aria-hidden='true' /></Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
