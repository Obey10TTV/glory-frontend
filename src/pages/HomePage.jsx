import './HomeSellerBand.css'
import './HomePlacements.css'
import './NigeriaMarket.css'
import HomeHero from './HomeHero'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiHeart,
  FiRefreshCw,
  FiShield,
  FiTruck,
} from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ProductCard from '../components/ProductCard'
import SponsoredCampaignCard from '../components/SponsoredCampaignCard'
import Loader from '../components/Loader'
import useHomepageCampaigns from '../context/useHomepageCampaigns'
import { loadMarketCatalogue } from '../utils/marketCatalogue'
import { useMarket } from '../context/MarketContext'

const emptyRail = []

const HomeProductRail = ({ products = emptyRail, campaigns = emptyRail }) => {
  const sponsored = campaigns.length > 0
  const trackRef = useRef(null)
  const trackId = useId()
  const [edges, setEdges] = useState({ previous: false, next: false })

  useEffect(() => {
    const track = trackRef.current
    const updateEdges = () => setEdges({
      previous: track.scrollLeft > 2,
      next: track.scrollLeft + track.clientWidth < track.scrollWidth - 2,
    })
    const resize = new ResizeObserver(updateEdges)
    resize.observe(track)
    Array.from(track.children).forEach(card => resize.observe(card))
    track.addEventListener('scroll', updateEdges, { passive: true })
    updateEdges()
    return () => {
      resize.disconnect()
      track.removeEventListener('scroll', updateEdges)
    }
  }, [products, campaigns])

  const move = (direction) => {
    const track = trackRef.current
    const [first, second] = track.children
    const step = second ? second.offsetLeft - first.offsetLeft : track.clientWidth
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollBy({ left: direction * step, behavior: reduceMotion ? 'instant' : 'smooth' })
  }

  return (
    <div className='glory-home-product-rail'>
      <div className={`glory-home-product-track${sponsored ? ' glory-sponsored-track' : ''}`} id={trackId} ref={trackRef} tabIndex={0} role='group' aria-label={sponsored ? 'Scrollable sponsored promotions' : 'Scrollable products'}>
        {sponsored ? campaigns.map(campaign => <SponsoredCampaignCard key={campaign.id} campaign={campaign} featured />)
          : products.map(product => <ProductCard key={product._id} product={product} compact />)}
      </div>
      {(edges.previous || edges.next) && (
        <div className='glory-home-product-controls'>
          <button type='button' aria-label='Previous products' aria-controls={trackId} disabled={!edges.previous} onClick={() => move(-1)}>
            <FiArrowLeft size={19} aria-hidden='true' />
          </button>
          <button type='button' aria-label='Next products' aria-controls={trackId} disabled={!edges.next} onClick={() => move(1)}>
            <FiArrowRight size={19} aria-hidden='true' />
          </button>
        </div>
      )}
    </div>
  )
}

const categoryTiles = {
  wigs: { name: 'Wigs', category: 'Haircare', query: 'wig', art: 'wig' },
  lashes: { name: 'Lashes', category: 'Lashes', image: '/images/products/illustrations/magnetic-lash-kit.webp' },
  creams: { name: 'Creams', category: 'Body Care', query: 'cream', image: '/images/products/illustrations/shea-butter-body-cream.webp' },
  haircare: {
    name: 'Haircare',
    category: 'Haircare',
    image: '/images/home/uk-beauty-gallery/uk-haircare-texture.webp',
    regionalImages: { US: '/images/home/us-haircare-hero.webp', CA: '/images/home/canada-haircare-hero.webp' },
  },
  skincare: { name: 'Skincare', category: 'Skincare', image: '/images/home/uk-beauty-gallery/uk-skincare-ritual.webp' },
  nails: { name: 'Nails & Feet Care', category: 'Nails', image: '/images/editorial/nails-feet-spa.webp' },
  fragrance: { name: 'Fragrance', category: 'Fragrance', art: 'fragrance' },
  makeup: { name: 'Makeup', category: 'Makeup' },
  jewellery: { name: 'Jewellery', category: 'Jewellery' },
}

const nigeriaEditorial = '/images/home/nigeria/'
// Real photography for the Nigeria catalogue and editorial sections, licensed by Pexels.
const nigeriaCategoryArt = { haircare: 'hair', skincare: 'skin', nails: 'nails', fragrance: 'scent', makeup: 'makeup', jewellery: 'jewellery' }

const categoryLayouts = {
  NG: { layout: 'nigeria', order: ['haircare', 'skincare', 'nails', 'fragrance', 'makeup', 'jewellery'] },
  GB: { layout: 'gallery', order: ['skincare', 'nails', 'wigs', 'lashes', 'creams', 'haircare', 'fragrance'] },
  US: { layout: 'studio', order: ['haircare', 'nails', 'fragrance', 'lashes', 'skincare', 'creams', 'wigs'] },
  CA: { layout: 'seasonal', order: ['skincare', 'nails', 'haircare', 'wigs', 'fragrance', 'creams', 'lashes'] },
}

const categoryPath = ({ category, type, query }) => '/products?' + new URLSearchParams({
  category, ...(type && { productType: type }), ...(query && { q: query }),
})

const HOME_PRODUCT_LIMIT = 12

const editorialStories = [
  {
    title: 'Find your signature scent',
    copy: 'Explore fragrances for everyday wear and special occasions.',
    label: 'Fragrance',
    category: 'Fragrance',
    image: 'https://images.pexels.com/photos/965989/pexels-photo-965989.jpeg?auto=compress&cs=tinysrgb&w=1200',
    imagePosition: 'center',
    tone: 'paper',
  },
  {
    title: 'Texture has a story',
    copy: 'Haircare for wash days, protective styles and the little rituals that make a good day better.',
    label: 'Haircare',
    category: 'Haircare',
    image: 'https://images.pexels.com/photos/3993449/pexels-photo-3993449.jpeg?auto=compress&cs=tinysrgb&w=1200',
    imagePosition: 'center 42%',
    tone: 'ink',
  },
]

const nigeriaStories = [
  { title: 'Wash day to braid day', copy: 'Haircare for coils, braids and everything in between.', label: 'Haircare', category: 'Haircare', image: nigeriaEditorial + 'photo-edit-hair.webp', imagePosition: 'center 34%', tone: 'paper' },
  { title: 'Smell good, feel good', copy: 'Find a scent for everyday and for stepping out.', label: 'Fragrance', category: 'Fragrance', image: nigeriaEditorial + 'photo-edit-scent.webp', imagePosition: 'center 56%', tone: 'ink' },
]

const getProductTime = (product) => {
  const time = new Date(product.createdAt || product.updatedAt || 0).getTime()
  return Number.isNaN(time) ? 0 : time
}

const SkincareFilm = ({ poster, reducedMotion }) => {
  const mediaRef = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (reducedMotion || !mediaRef.current || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(mediaRef.current)
    return () => observer.disconnect()
  }, [reducedMotion])

  return (
    <div className='glory-home-motion-media' ref={mediaRef}>
      {visible && !reducedMotion ? (
        <video muted loop playsInline autoPlay preload='none' poster={poster} aria-label='A woman practising a skincare ritual'>
          <source src='https://videos.pexels.com/video-files/8154464/8154464-sd_960_506_25fps.mp4' type='video/mp4' />
        </video>
      ) : <img src={poster} alt='' loading='lazy' width='1440' height='720' />}
    </div>
  )
}

const HomePage = () => {
  const navigate = useNavigate()
  const { market } = useMarket()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [catalogError, setCatalogError] = useState('')
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const catalogueRequest = useRef(null)
  const categoryLayout = categoryLayouts[market.code] || categoryLayouts.GB
  const sponsoredCampaigns = useHomepageCampaigns(market.code)
  const heroCampaigns = sponsoredCampaigns.filter(item => item.placement === 'homepage_hero' && item.creative?.mediaUrl)
  const rowCampaigns = sponsoredCampaigns.filter(item => item.placement === 'homepage_featured' || item.placement === 'homepage_video')
  const advertisingPath = `/advertise?market=${market.code}`
  const isNigeria = market.code === 'NG'

  const loadProducts = useCallback(async () => {
    catalogueRequest.current?.abort()
    const controller = new AbortController()
    catalogueRequest.current = controller
    setLoading(true)
    try {
      const listings = await loadMarketCatalogue(market.code, controller.signal)
      if (controller.signal.aborted) return
      setProducts(listings)
      setCatalogError('')
    } catch {
      if (controller.signal.aborted) return
      setProducts([])
      setCatalogError('Live products are temporarily unavailable. The rest of Glory is still open to explore.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [market.code])

  useEffect(() => {
    loadProducts()
    return () => catalogueRequest.current?.abort()
  }, [loadProducts])

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotionPreference = () => setReducedMotion(motionQuery.matches)
    updateMotionPreference()
    motionQuery.addEventListener('change', updateMotionPreference)
    return () => motionQuery.removeEventListener('change', updateMotionPreference)
  }, [])

  const sortedProducts = useMemo(
    () => products.filter(product => product.category !== 'Jewellery').sort((a, b) => getProductTime(b) - getProductTime(a)),
    [products],
  )

  const bestsellerProducts = useMemo(() => sortedProducts
    .slice()
    .sort((a, b) => {
      const ratingScore = (b.rating || 0) - (a.rating || 0)
      if (ratingScore !== 0) return ratingScore
      const reviewScore = (b.numReviews || 0) - (a.numReviews || 0)
      if (reviewScore !== 0) return reviewScore
      return getProductTime(b) - getProductTime(a)
    })
    .slice(0, HOME_PRODUCT_LIMIT), [sortedProducts])

  const shopCategory = (category) => {
    navigate(`/products?category=${encodeURIComponent(category)}`)
  }

  const renderCatalogState = (items, emptyCopy, railKey) => {
    if (loading) return <Loader />

    if (catalogError) {
      return (
        <div className='glory-home-catalog-alert' role='status'>
          <FiRefreshCw size={20} aria-hidden='true' />
          <div>
            <strong>The live edit is taking a short pause.</strong>
            <span>{catalogError}</span>
          </div>
          <button type='button' onClick={loadProducts}>Try again</button>
        </div>
      )
    }

    if (items.length === 0) {
      return (
        <div className='glory-home-empty-v3'>
          <strong>{emptyCopy}</strong>
          <button type='button' onClick={() => navigate('/products')}>
            Explore all beauty
            <FiArrowRight size={16} aria-hidden='true' />
          </button>
        </div>
      )
    }

    return <HomeProductRail key={railKey} products={items} />
  }

  return (
    <div className='glory-page glory-home-page glory-home-v3' data-market={market.code.toLowerCase()}>
      <Navbar />

      <main>
        <HomeHero key={market.code} market={market} campaigns={heroCampaigns} />

        <section className='glory-home-section-v3 glory-home-product-section glory-home-sponsored' aria-labelledby='glory-sponsored-title'>
          {rowCampaigns.length ? (
            <div className='glory-home-shell-v3'>
              <div className='glory-home-section-heading-v3'>
                <h2 id='glory-sponsored-title'>Sponsored storefronts</h2>
                <Link className='glory-home-text-link' to={advertisingPath}>Explore advertising <FiArrowRight aria-hidden='true' size={16} /></Link>
              </div>
              <HomeProductRail key={market.code} campaigns={rowCampaigns} />
            </div>
          ) : (
            <div className='glory-home-ad-invitation'>
              <img src={isNigeria ? nigeriaEditorial + 'photo-feature.webp' : '/images/home/fragrance-film-poster.webp'} alt='' loading='lazy' />
              <div>
                <h2 id='glory-sponsored-title'>Feature your storefront</h2>
                <p>{isNigeria ? 'Explore the homepage and Shop Brands placements. Paid bookings are currently closed.' : 'Show your brand on the homepage and Shop Brands.'}</p>
                <Link to={advertisingPath}>Explore advertising <FiArrowRight aria-hidden='true' size={16} /></Link>
              </div>
            </div>
          )}
        </section>

        <section className={`glory-home-section-v3 glory-home-categories is-${categoryLayout.layout}`} aria-labelledby='glory-departments-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3'>
              <h2 id='glory-departments-title'>Shop by category</h2>
              <Link className='glory-home-text-link' to='/products'>Shop all <FiArrowRight size={16} aria-hidden='true' /></Link>
            </div>
          </div>
          <div className='glory-home-category-track' role='group' aria-label='Beauty categories' tabIndex={0} key={market.code}>
            {categoryLayout.order.map(category => {
              const tile = categoryTiles[category]
              const image = isNigeria ? nigeriaEditorial + 'photo-' + nigeriaCategoryArt[category] + '.webp' : tile.regionalImages?.[market.code] || tile.image
              return (
                <Link key={category} data-category={category} to={categoryPath(tile)} aria-label={'Shop ' + tile.name}>
                  <span className={'glory-home-category-media' + (!isNigeria && tile.art ? ' is-' + tile.art : '')}>
                    {image && <img src={image} alt='' loading='lazy' />}
                  </span>
                  <span className='glory-home-category-name'>
                    {tile.name}
                    <FiArrowRight size={15} aria-hidden='true' />
                  </span>
                </Link>
              )
            })}
          </div>
        </section>

        <section className={`glory-home-section-v3 glory-home-product-section glory-home-new-in is-${market.code.toLowerCase()}`} aria-labelledby='glory-new-in-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3'>
              <h2 id='glory-new-in-title'>New in</h2>
              <Link className='glory-home-text-link' to='/products'>
                Browse all
                <FiArrowRight size={16} aria-hidden='true' />
              </Link>
            </div>

            {renderCatalogState(
              sortedProducts,
              'New listings are on the way.',
              market.code
            )}
          </div>
        </section>

        <section className='glory-home-section-v3 glory-home-stories' aria-labelledby='glory-stories-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3 is-compact'>
              <div>
                {!isNigeria && <span className='glory-home-kicker'>Make it yours</span>}
                <h2 id='glory-stories-title'>{isNigeria ? 'Soft life, your way.' : 'Small rituals, big feeling.'}</h2>
              </div>
              <button type='button' className='glory-home-text-link glory-home-story-all' onClick={() => navigate('/products')}>
                Shop everything
                <FiArrowRight size={18} aria-hidden='true' />
              </button>
            </div>
            <div className='glory-home-story-grid'>
              {(isNigeria ? nigeriaStories : editorialStories).map((story) => (
                <button
                  key={story.title}
                  type='button'
                  className={`glory-home-story is-${story.tone}`}
                  onClick={() => shopCategory(story.category)}
                >
                  <img src={story.image} alt='' loading='lazy' width='1200' height='860' style={{ objectPosition: story.imagePosition }} />
                  <span className='glory-home-story-copy'>
                    <span>{story.label}</span>
                    <strong>{story.title}</strong>
                    <small>{story.copy}</small>
                    <b>
                      Shop {story.category}
                      <FiArrowRight size={16} aria-hidden='true' />
                    </b>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className='glory-home-motion' aria-labelledby='glory-motion-title'>
          <div className='glory-home-motion-frame'>
            {isNigeria ? <div className='glory-home-motion-media'><img src={market.hero.media} alt='' loading='lazy' width='1200' height='800' /></div>
              : <SkincareFilm poster={market.hero.media} reducedMotion={reducedMotion} />}
            <div className='glory-home-motion-copy'>
              {!isNigeria && <span className='glory-home-kicker'>Glory in motion</span>}
              <h2 id='glory-motion-title'>{isNigeria ? 'Take it easy.' : 'Take your time with it.'}</h2>
              <p>{isNigeria ? 'Find the skincare basics that work for your routine.' : 'Beauty is personal. Discover products, people and routines with room to linger.'}</p>
              <button type='button' onClick={() => isNigeria ? shopCategory('Skincare') : navigate('/products')}>
                {isNigeria ? 'Explore skincare' : 'Explore all beauty'}
                <FiArrowRight size={17} aria-hidden='true' />
              </button>
            </div>
          </div>
        </section>

        <section className='glory-home-section-v3 glory-home-product-section glory-home-most-loved' aria-labelledby='glory-most-loved-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3'>
              <div>
                <span className='glory-home-kicker'>The community edit</span>
                <h2 id='glory-most-loved-title'>Most wanted.</h2>
                <p>{bestsellerProducts.length > 0 && bestsellerProducts.every(product => product.catalogueReferenceId)
                  ? 'Product previews from the Glory catalogue.' : 'Top-rated pieces and current marketplace favourites.'}</p>
              </div>
              <button type='button' className='glory-home-text-link' onClick={() => navigate('/products')}>
                Shop the edit
                <FiArrowRight size={16} aria-hidden='true' />
              </button>
            </div>
            {renderCatalogState(bestsellerProducts, 'Community favourites are coming soon.', market.code)}
          </div>
        </section>

        <section className='glory-seller-band' aria-labelledby='glory-seller-band-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-seller-band-copy'>
              <h2 id='glory-seller-band-title'>Build your next chapter on Glory.</h2>
              <div className='glory-seller-band-actions'>
                <Link to={advertisingPath}>Advertise on Glory <FiArrowRight size={16} aria-hidden='true' /></Link>
              </div>
            </div>
          </div>
          <div className='glory-seller-band-photo'>
            <img src={isNigeria ? nigeriaEditorial + 'photo-seller.webp' : '/images/editorial/seller-studio.webp'} alt='' width='960' height='720' loading='lazy' />
          </div>
        </section>

        <section className='glory-home-trust-v3' aria-label='Why shop with Glory'>
          <div className='glory-home-shell-v3 glory-home-trust-grid-v3'>
            {[
              { Icon: FiCheckCircle, title: 'Reviewed listings', sub: 'Products are checked before going live' },
              { Icon: FiShield, title: 'Secure accounts', sub: 'Verification and optional 2FA protect your account' },
              { Icon: FiTruck, title: `${market.name}, connected`, sub: market.deliveryCopy },
              { Icon: FiHeart, title: 'Made for more of us', sub: 'Every shade, texture and tradition belongs here' },
            ].map((item) => (
              <div key={item.title} className='glory-home-trust-item-v3'>
                <item.Icon size={20} aria-hidden='true' />
                <div>
                  <strong>{item.title}</strong>
                  <small>{item.sub}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default HomePage
