import { useId, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { FiArrowLeft, FiArrowRight, FiChevronDown, FiSearch } from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SponsoredCampaignCard from '../components/SponsoredCampaignCard'
import { useMarket } from '../context/MarketContext'
import useHomepageCampaigns from '../context/useHomepageCampaigns'
import { loadMarketCatalogue } from '../utils/marketCatalogue'
import { getProductCardImageUrls } from '../utils/productImage'
import useCampaignClock from '../context/useCampaignClock'
import { activeStorefront, sellerStorefrontPath } from '../utils/sellerStorefront'
import '../components/BrandTiles.css'
import './BrandsPage.css'

const previewBrands = [
  { name: 'Ann', product: 'Rosé French Tip Press-On Nails' },
  { name: 'Michelle', product: 'Amber Veil Eau de Parfum' },
  { name: 'Enore', product: 'Soft Wave Lace-Front Wig' },
  { name: 'Sofia', product: 'Mulberry Lip Colour' },
  { name: 'Maya', product: 'Golden Hour Oat Body Lotion' },
  { name: 'Jules', product: 'Studio Brush Set' },
  { name: 'Nia', product: 'Soft Wave Clip-In Extensions' },
  { name: 'Rowan', product: 'Cedar Grove Eau de Parfum' },
]

const nigeriaBrandPreviews = [
  { name: 'Enore', product: 'Haircare', photo: 'brand-hair' },
  { name: 'Ann', product: 'Skincare', photo: 'brand-skin' },
  { name: 'Michelle', product: 'Nails & Feet', photo: 'brand-nails' },
  { name: 'Ife', product: 'Fragrance', photo: 'brand-scent' },
]

function PreviewBrandCard({ brand, index }) {
  return (
    <article className='glory-brand-preview-card'>
      <Link to={brand.name === 'Enore' ? '/storefront/enore' : '/brands-coming-soon'}
        aria-label={brand.name === 'Enore' ? 'Enore, example storefront' : brand.name + ', ' + brand.product + ', storefront preview, coming soon'}>
        {brand.photo ? (
          <div className='glory-brand-preview-photo glory-tile-photo has-portrait'>
            <img src={'/images/home/nigeria/' + brand.photo + '.webp'} width='640' height='800' alt='' loading='lazy' />
            <span className='glory-featured-brand-ad'>Preview</span>
          </div>
        ) : <div className={'glory-brand-preview-photo glory-tile-photo is-preview-' + index} aria-hidden='true' />}
        <h2 className='glory-featured-brand-name glory-tile-label'>{brand.name} <FiArrowRight aria-hidden='true' /></h2>
      </Link>
    </article>
  )
}

const collectBrands = (products, market, now) => {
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
    if (market.code === 'NG' && product.catalogueReferenceId) continue
    const seller = product.seller
    const id = seller?._id || seller
    const name = seller?.sellerProfile?.storeName?.trim() || seller?.sellerProfile?.brandName?.trim()
    const hasStore = activeStorefront(seller?.sellerProfile, market.code, now) && !product.catalogueReferenceId && seller?.sellerProfile?.storefrontPublished === true && typeof id === 'string' && id.length > 0 && Boolean(name)
    if (hasStore) addProduct(stores, id, name, sellerStorefrontPath(product, market.code), 'Visit storefront', product)
    if (market.code !== 'NG' && product.brand && (!hasStore || product.brand.toLocaleLowerCase(market.locale) !== name.toLocaleLowerCase(market.locale))) {
      const brand = product.brand.toLocaleLowerCase(market.locale)
      const href = '/products?' + new URLSearchParams({ brand: product.brand })
      addProduct(catalogue, brand, product.brand, href, 'Browse products', product)
    }
  }
  const byName = (left, right) => left.name.localeCompare(right.name, market.locale)
  return { stores: [...stores.values()].sort(byName), catalogue: [...catalogue.values()].sort(byName) }
}

function BrandCard({ store, featured = false }) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const photo = [...store.photos][photoIndex]
  return (
    <article className={featured ? 'glory-brand-card is-featured' : 'glory-brand-card'}>
      <Link to={store.href} aria-label={store.name + ', ' + store.action}>
        <div className='glory-brand-card-photo glory-tile-photo'>
          {photo
            ? <img src={photo} alt='' loading='lazy' onError={() => setPhotoIndex(index => index + 1)} />
            : <span aria-hidden='true'>{store.name.trim().charAt(0)}</span>}
        </div>
        <h3 className='glory-tile-label'>{store.name} <FiArrowRight aria-hidden='true' /></h3>
      </Link>
    </article>
  )
}

function CategoryFilter({ categories, value, onChange }) {
  const id = useId()
  const root = useRef(null)
  const menu = useRef(null)
  const [active, setActive] = useState(null)
  const options = ['', ...categories]
  const open = active !== null
  const selected = options.indexOf(value)

  useEffect(() => {
    if (!open) return
    menu.current.scrollIntoView({ block: 'nearest' })
    const dismiss = event => {
      if (!root.current.contains(event.target)) setActive(null)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  useEffect(() => {
    if (open) menu.current.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const choose = index => {
    onChange(options[index])
    setActive(null)
  }

  const handleKey = event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setActive(null)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive(open ? Math.max(0, Math.min(options.length - 1, active + step)) : selected)
    } else if (open && ['Home', 'End'].includes(event.key)) {
      event.preventDefault()
      setActive(event.key === 'Home' ? 0 : options.length - 1)
    } else if (open && ['Enter', ' '].includes(event.key)) {
      event.preventDefault()
      choose(active)
    }
  }

  return (
    <div className='glory-brands-category-filter' ref={root} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setActive(null)
    }}>
      <span id={id + '-label'}>Beauty category</span>
      <div className='glory-brands-select'>
        <button type='button' role='combobox' aria-labelledby={id + '-label'} aria-expanded={open}
          aria-controls={open ? id : undefined} aria-activedescendant={open ? id + '-' + active : undefined}
          onClick={() => setActive(open ? null : selected)} onKeyDown={handleKey}>
          {value || 'All categories'}
        </button>
        <FiChevronDown size={17} aria-hidden='true' />
        {open && (
          <ul ref={menu} id={id} role='listbox' aria-labelledby={id + '-label'}>
            {options.map((item, index) => (
              <li key={item} id={id + '-' + index} role='option' aria-selected={item === value}
                className={index === active ? 'is-active' : ''}
                onPointerDown={event => event.preventDefault()} onClick={() => choose(index)}>
                {item || 'All categories'}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function BrandGrid({ entries, market }) {
  return (
    <div className='glory-brands-grid glory-brand-tiles'>
      {entries.map(store => <BrandCard store={store} key={market + ':' + store.id} />)}
    </div>
  )
}

function BrandCarousel({ children, title = 'Sponsored storefronts', category }) {
  const headingId = useId()
  const label = category ? category + ' brands' : 'sponsored storefront'
  const trackRef = useRef(null)
  const [edges, setEdges] = useState({ previous: false, next: false })

  useEffect(() => {
    const track = trackRef.current
    const updateEdges = () => setEdges({
      previous: track.scrollLeft > 2,
      next: track.scrollLeft < track.scrollWidth - track.clientWidth - 2
    })
    const resize = new ResizeObserver(updateEdges)
    resize.observe(track)
    track.addEventListener('scroll', updateEdges, { passive: true })
    updateEdges()
    return () => {
      resize.disconnect()
      track.removeEventListener('scroll', updateEdges)
    }
  }, [children.length])

  const scroll = (direction) => {
    const track = trackRef.current
    const gap = Number.parseFloat(getComputedStyle(track).columnGap)
    const distance = track.firstElementChild.getBoundingClientRect().width + gap
    track.scrollBy({
      left: distance * direction,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    })
  }

  return (
    <section
      className={category ? 'glory-brands-category-band' : 'glory-brands-sponsor-band'}
      aria-labelledby={headingId}
    >
      <div className='glory-brands-section glory-brands-sponsor-heading'>
        <h2 id={headingId}>{title}</h2>
        {(edges.previous || edges.next) && (
          <div className='glory-brands-ad-actions'>
            <button type='button' onClick={() => scroll(-1)} disabled={!edges.previous} aria-label={'Previous ' + label}>
              <FiArrowLeft size={18} aria-hidden='true' />
            </button>
            <button type='button' onClick={() => scroll(1)} disabled={!edges.next} aria-label={'Next ' + label}>
              <FiArrowRight size={18} aria-hidden='true' />
            </button>
          </div>
        )}
      </div>
      <div
        className={category ? 'glory-brands-ad-track glory-brands-category-track glory-brand-tiles' : 'glory-brands-ad-track'}
        ref={trackRef}
        role='group'
        aria-labelledby={headingId}
        tabIndex={0}
      >
        {children}
      </div>
    </section>
  )
}

export default function BrandsPage() {
  const { market } = useMarket()
  const isNigeria = market.code === 'NG'
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const campaigns = useHomepageCampaigns(market.code)
  const paidCards = [...campaigns.filter(campaign => campaign.placement === 'homepage_hero'),
    ...campaigns.filter(campaign => campaign.placement !== 'homepage_hero')]
  const previews = isNigeria ? nigeriaBrandPreviews : previewBrands
  const featured = paidCards.slice(0, previews.length)
  const promoted = paidCards.slice(previews.length)
  const current = result?.marketCode === market.code ? result : null
  const now = useCampaignClock(current?.items?.reduce((next, product) => {
    const time = Date.parse(product.seller?.sellerProfile?.storefrontExpiresAt)
    return time > Date.now() && time < next ? time : next
  }, Infinity))
  const { stores, catalogue } = useMemo(() => collectBrands(current?.items || [], market, now), [current, market, now])
  const featuredSellerIds = new Set(featured.map(campaign => campaign.listing.seller?._id || campaign.listing.seller))
  const featuredStores = stores.filter(store => !featuredSellerIds.has(store.id)).slice(0, Math.max(0, previews.length - featured.length))
  const categories = [...new Set([...stores, ...catalogue].flatMap(store => [...store.categories]))].sort()
  const categoryRows = categories.map(name => ({
    name, entries: stores.filter(store => store.categories.has(name))
  })).filter(row => row.entries.length > 0)
    .sort((a, b) => b.entries.length - a.entries.length).slice(0, 3)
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
    <div className='glory-page glory-brands-page' data-market={market.code.toLowerCase()}>
      <Navbar />
      <main>
        <section className='glory-brands-feature-section' aria-labelledby='brands-hero-title'>
          <h1 id='brands-hero-title' className='sr-only'>{isNigeria ? 'Shop Nigerian brands' : 'Shop Brands'}</h1>
          {((current && !current.error) || featured.length > 0) && (
            <div className='glory-brands-feature-track glory-brand-tiles' role='group' aria-label='Featured storefronts' tabIndex={0}>
              {featured.map(campaign => <SponsoredCampaignCard key={campaign.id} campaign={campaign} featured />)}
              {featuredStores.map(store => <BrandCard key={store.id} store={store} featured />)}
              {!stores.length && !featured.length && previews.map((brand, index) => (
                <PreviewBrandCard key={brand.name} brand={brand} index={index} />
              ))}
            </div>
          )}
        </section>

        {categoryRows.map(row => (
          <BrandCarousel key={market.code + row.name} category={row.name} title={row.name + ' brands'}>
            {row.entries.map(store => <BrandCard key={store.id} store={store} />)}
          </BrandCarousel>
        ))}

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
            <CategoryFilter categories={categories} value={selectedCategory} onChange={setCategory} />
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
                <p role='status'>{stores.length || catalogue.length ? 'No brands match your search.' : isNigeria ? 'No Nigerian storefronts are open yet.' : 'No brands are listed in this market yet.'}</p>
              )}
            </>
          )}
        </section>

        {promoted.length > 0 && (
          <BrandCarousel key={market.code}>
            {promoted.map(campaign => <SponsoredCampaignCard key={campaign.id} campaign={campaign} />)}
          </BrandCarousel>
        )}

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
