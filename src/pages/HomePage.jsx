import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiHeart,
  FiPause,
  FiPlay,
  FiRefreshCw,
  FiShield,
  FiShoppingBag,
  FiTruck,
} from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ProductCard from '../components/ProductCard'
import SponsoredCampaignCard from '../components/SponsoredCampaignCard'
import { sellerStorefrontPath } from '../utils/sellerStorefront'
import { getProductCardImageUrl } from '../utils/productImage'
import Loader from '../components/Loader'
import { getHomepagePromotions, getProducts } from '../api'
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
        {sponsored ? campaigns.map(campaign => <SponsoredCampaignCard key={campaign.id} campaign={campaign} />)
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

const categoryTiles = [
  {
    name: 'Skincare',
    note: 'Barrier, glow, SPF',
    image: 'https://images.pexels.com/photos/6724440/pexels-photo-6724440.jpeg?auto=compress&cs=tinysrgb&w=720',
    imagePosition: 'center 38%',
  },
  {
    name: 'Makeup',
    note: 'Complexion to lip',
    image: 'https://images.pexels.com/photos/2688991/pexels-photo-2688991.jpeg?auto=compress&cs=tinysrgb&w=720',
    imagePosition: 'center 48%',
  },
  {
    name: 'Haircare',
    note: 'Wash day ready',
    image: 'https://images.pexels.com/photos/3993449/pexels-photo-3993449.jpeg?auto=compress&cs=tinysrgb&w=720',
    imagePosition: 'center 42%',
  },
  {
    name: 'Nails',
    note: 'Salon finish',
    image: 'https://images.pexels.com/photos/3997391/pexels-photo-3997391.jpeg?auto=compress&cs=tinysrgb&w=720',
    imagePosition: 'center 48%',
  },
  {
    name: 'Lashes',
    note: 'Soft to dramatic',
    image: 'https://images.pexels.com/photos/3373738/pexels-photo-3373738.jpeg?auto=compress&cs=tinysrgb&w=720',
    imagePosition: 'center 34%',
  },
  {
    name: 'Fragrance',
    note: 'Signature scents',
    image: 'https://images.pexels.com/photos/965989/pexels-photo-965989.jpeg?auto=compress&cs=tinysrgb&w=720',
    imagePosition: 'center 50%',
  },
]

const ukDepartments = [
  {
    name: 'Skincare',
    image: '/images/home/uk-beauty-gallery/uk-skincare-ritual.webp',
    imagePosition: 'center 59%',
  },
  {
    name: 'Makeup',
    image: '/images/home/uk-beauty-gallery/uk-makeup-colour.webp',
    imagePosition: 'center 49%',
  },
  {
    name: 'Haircare',
    image: '/images/home/uk-beauty-gallery/uk-haircare-texture.webp',
    imagePosition: 'center 36%',
  },
]

const marketSectionContent = {
  GB: {
    departmentLayout: 'category-strip',
    departmentTitle: 'Shop by category',
    departmentNames: ['Skincare', 'Makeup', 'Haircare'],
    newInEyebrow: 'New to the UK edit',
    newInTitle: 'The latest on the shelf.',
    newInCopy: 'New independent labels, everyday essentials and colour worth a second look.',
    newInLabel: 'Shop the UK edit'
  },
  US: {
    departmentLayout: 'studio',
    departmentEyebrow: 'The colour studio',
    departmentTitle: 'Expression starts here.',
    departmentNames: ['Makeup', 'Haircare', 'Nails', 'Lashes'],
    newInEyebrow: 'Trending in the US',
    newInTitle: 'The beauty conversation, now.',
    newInCopy: 'A quick read on the newest independent products, textures and colour stories.',
    newInLabel: 'View the US edit'
  },
  CA: {
    departmentLayout: 'seasonal',
    departmentEyebrow: 'The Canadian ritual',
    departmentTitle: 'Care for every season.',
    departmentNames: ['Skincare', 'Haircare', 'Fragrance'],
    newInEyebrow: 'New in Canada',
    newInTitle: 'A softer kind of new.',
    newInCopy: 'Considered skincare, haircare and small luxuries from independent Canadian sellers.',
    newInLabel: 'Discover Canada'
  }
}

const HOME_PRODUCT_LIMIT = 12

const editorialStories = [
  {
    title: 'The skin barrier edit',
    copy: 'Cleansers, treatment and protective layers that support your skin without asking it to be anything else.',
    label: 'Skincare',
    category: 'Skincare',
    image: 'https://images.pexels.com/photos/6724440/pexels-photo-6724440.jpeg?auto=compress&cs=tinysrgb&w=1200',
    imagePosition: 'center 38%',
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

const getProductTime = (product) => {
  const time = new Date(product.createdAt || product.updatedAt || 0).getTime()
  return Number.isNaN(time) ? 0 : time
}

const HeroSlideMedia = ({ slide, isActive, playMotion, onReady }) => {
  const className = `glory-home-stage-image ${isActive ? 'is-active' : ''}`
  const style = { objectPosition: slide.imagePosition, '--glory-stage-mobile-position': slide.mobilePosition }
  if (slide.mediaType === 'video' && playMotion) {
    return (
      <video className={className} style={style} poster={slide.poster} muted loop playsInline autoPlay preload='none' aria-hidden='true'>
        <source src={slide.media} type='video/mp4' />
      </video>
    )
  }

  const photo = slide.mediaType === 'video' ? slide.poster : slide.media
  if (!photo) return null
  const mobilePhoto = photo.startsWith('/images/home/') && photo.endsWith('-hero.webp')
    ? photo.replace(/\.webp$/, '-mobile.webp')
    : null
  return (
    <picture>
      {mobilePhoto && <source media='(max-width: 760px)' srcSet={mobilePhoto} />}
      <img
        className={className}
        src={photo}
        alt=''
        aria-hidden='true'
        width='1440'
        height='720'
        style={style}
        fetchPriority={isActive ? 'high' : 'low'}
        onLoad={onReady}
        onError={onReady}
      />
    </picture>
  )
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
  const [sponsoredResult, setSponsoredResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [catalogError, setCatalogError] = useState('')
  const [activeSlide, setActiveSlide] = useState(0)
  const [readyHeroMedia, setReadyHeroMedia] = useState(() => new Set())
  const [heroPaused, setHeroPaused] = useState(false)
  const [heroMotionPaused, setHeroMotionPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const catalogueRequest = useRef(null)
  const heroSwipeStartX = useRef(null)
  const heroSwiped = useRef(false)
  const heroActionPath = useRef('')
  const regionalContent = marketSectionContent[market.code] || marketSectionContent.GB
  const regionalDepartments = useMemo(() => categoryTiles.filter((category) => (
    regionalContent.departmentNames.includes(category.name)
  )), [regionalContent])
  const sponsoredCampaigns = sponsoredResult?.marketCode === market.code ? sponsoredResult.items : emptyRail
  const rowCampaigns = useMemo(() => sponsoredCampaigns.filter(item => item.placement !== 'homepage_hero'), [sponsoredCampaigns])
  const sponsoredHero = sponsoredCampaigns.find(item => item.placement === 'homepage_hero' && item.creative?.mediaUrl)
  const advertisingPath = `/advertise?market=${market.code}`

  const heroSlides = useMemo(() => {
    const organicSlides = [{
      ...market.hero,
      primaryPath: market.hero.primaryPath || '/products',
      secondaryPath: market.hero.secondaryPath || '/sell-on-glory'
    }, ...(market.hero.slides || []), {
      id: `${market.slug}-fragrance-film`,
      eyebrow: `Glory fragrance · ${market.name}`,
      title: 'Find a scent that feels like you.',
      copy: 'Explore personal fragrance from independent beauty sellers, from everyday favourites to something for a special occasion.',
      media: `/images/home/${market.slug}-fragrance-film.mp4?v=hd`,
      poster: '/images/home/fragrance-film-poster.webp',
      mediaType: 'video',
      imagePosition: '70% center',
      primaryLabel: 'Explore fragrance',
      primaryPath: '/products?category=Fragrance',
      secondaryLabel: 'Start selling',
      secondaryPath: '/sell-on-glory',
      tone: 'dark'
    }]
    if (!sponsoredHero?.creative?.mediaUrl || !sponsoredHero.listing) return organicSlides

    const brandName = sponsoredHero.listing.seller?.sellerProfile?.storeName
      || sponsoredHero.listing.brand
      || 'this beauty brand'
    const brandPath = sellerStorefrontPath(sponsoredHero.listing, market.code)
    const sponsoredSlide = {
      id: `sponsored-${sponsoredHero.id}`,
      tone: 'sponsored',
      eyebrow: `Ad · ${brandName}`,
      title: sponsoredHero.creative.headline || brandName,
      copy: sponsoredHero.creative.copy || `Discover the latest from ${brandName}.`,
      media: sponsoredHero.creative.mediaUrl,
      mediaType: sponsoredHero.creative.type === 'image' ? 'image' : 'video',
      poster: getProductCardImageUrl(sponsoredHero.listing) || market.hero.media,
      imagePosition: 'center',
      primaryLabel: `Shop ${brandName}`,
      primaryPath: brandPath,
      storefrontLabel: `Visit ${brandName} storefront`
    }

    // Glory opens the carousel; a single approved sponsor follows the first two organic slides.
    return [...organicSlides.slice(0, 2), sponsoredSlide, ...organicSlides.slice(2)]
  }, [market, sponsoredHero])
  const nextHeroSlide = (activeSlide + 1) % heroSlides.length
  const activeIsVideo = heroSlides[activeSlide]?.mediaType === 'video'
  const activeHeroReady = activeIsVideo || readyHeroMedia.has(heroSlides[activeSlide]?.media)
  const nextHeroReady = heroSlides[nextHeroSlide]?.mediaType === 'video' || readyHeroMedia.has(heroSlides[nextHeroSlide]?.media)
  const noteHeroMediaReady = (media) => {
    setReadyHeroMedia(current => current.has(media) ? current : new Set([...current, media]))
  }

  useEffect(() => {
    setActiveSlide(0)
  }, [market.code, sponsoredHero?.id])

  const loadProducts = useCallback(async () => {
    catalogueRequest.current?.abort()
    const controller = new AbortController()
    catalogueRequest.current = controller
    setLoading(true)
    try {
      const params = { market: market.code, limit: 48 }
      const options = { timeout: 12000, signal: controller.signal }
      const { data } = await getProducts(params, options)
      const listings = new Map((Array.isArray(data) ? data : (data.items || [])).map(product => [product._id, product]))
      for (let page = 2; page <= data.pagination?.pages; page++) {
        const result = await getProducts({ ...params, page }, options)
        for (const product of result.data.items || []) listings.set(product._id, product)
      }
      if (controller.signal.aborted) return
      setProducts([...listings.values()])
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
    const controller = new AbortController()
    getHomepagePromotions({ market: market.code }, controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return
        const items = Array.isArray(data?.items) ? data.items : emptyRail
        setSponsoredResult({
          marketCode: market.code,
          items: items.filter(item => item?.listing).map(item => ({ ...item, marketCode: market.code }))
        })
      })
      .catch(() => {
        if (!controller.signal.aborted) setSponsoredResult(null)
      })
    return () => controller.abort()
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

  const moveHeroSlide = useCallback((direction) => {
    setActiveSlide((current) => (current + direction + heroSlides.length) % heroSlides.length)
  }, [heroSlides.length])

  useEffect(() => {
    if (heroPaused || heroMotionPaused || reducedMotion || !activeHeroReady || !nextHeroReady) return undefined
    const timer = window.setTimeout(() => {
      moveHeroSlide(1)
    }, activeIsVideo ? 6500 : 1650)
    return () => window.clearTimeout(timer)
  }, [activeSlide, activeHeroReady, activeIsVideo, heroPaused, heroMotionPaused, moveHeroSlide, nextHeroReady, reducedMotion])

  const handleHeroPointerDown = (event) => {
    heroSwipeStartX.current = event.clientX
    heroSwiped.current = false
    setHeroPaused(true)
  }

  const handleHeroPointerUp = (event) => {
    const startX = heroSwipeStartX.current
    heroSwipeStartX.current = null
    setHeroPaused(false)

    if (startX == null || Math.abs(event.clientX - startX) < 44) return
    heroSwiped.current = true
    moveHeroSlide(event.clientX > startX ? -1 : 1)
  }

  const handleHeroPointerCancel = () => {
    heroSwipeStartX.current = null
    heroActionPath.current = ''
    setHeroPaused(false)
  }

  const captureHeroAction = (path) => {
    heroActionPath.current = path
    setHeroPaused(true)
  }

  const runHeroAction = (event, fallbackPath) => {
    const path = heroActionPath.current || fallbackPath
    heroActionPath.current = ''
    if (event.detail > 0 && heroSwiped.current) return
    navigate(path)
  }

  const sortedProducts = useMemo(
    () => products.slice().sort((a, b) => getProductTime(b) - getProductTime(a)),
    [products],
  )

  const categoryCounts = useMemo(() => sortedProducts.reduce((counts, product) => {
    if (!product.category) return counts
    counts[product.category] = (counts[product.category] || 0) + 1
    return counts
  }, {}), [sortedProducts])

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

  const selectedHero = heroSlides[activeSlide] || heroSlides[0]

  return (
    <div className='glory-page glory-home-page glory-home-v3' data-market={market.code.toLowerCase()}>
      <Navbar />

      <main>
        <section
          className={`glory-home-stage is-${selectedHero.tone}${selectedHero.groupComposition ? ' is-group' : ''}${selectedHero.wallPlaque ? ' has-plaque' : ''}`}
          data-art={selectedHero.artDirection}
          data-panels={selectedHero.artworkPanels ? '' : undefined}
          aria-roledescription='carousel'
          aria-label='Featured Glory beauty collections'
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          onFocus={() => setHeroPaused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setHeroPaused(false)
          }}
          onPointerDown={handleHeroPointerDown}
          onPointerUp={handleHeroPointerUp}
          onPointerCancel={handleHeroPointerCancel}
        >
          <div className='glory-home-shell-v3'>
            <div className='glory-home-stage-frame'>
              {heroSlides.map((slide, index) => {
                const isActive = slide === selectedHero
                const isNext = index === nextHeroSlide && activeHeroReady && !heroMotionPaused && !reducedMotion
                if (!isActive && (slide.mediaType === 'video' || (!isNext && !readyHeroMedia.has(slide.media)))) return null
                return (
                  <HeroSlideMedia
                    key={slide.id}
                    slide={slide}
                    isActive={isActive}
                    playMotion={!heroMotionPaused && !reducedMotion}
                    onReady={() => noteHeroMediaReady(slide.media)}
                  />
                )
              })}

              {selectedHero.storefrontLabel && (
                <Link
                  className='glory-home-stage-ad-link'
                  to={selectedHero.primaryPath}
                  aria-label={selectedHero.storefrontLabel}
                  draggable={false}
                  onClick={event => { if (event.detail > 0 && heroSwiped.current) event.preventDefault() }}
                />
              )}

              <div className='glory-home-stage-copy'>
                <span className='glory-home-kicker'>{selectedHero.eyebrow}</span>
                <h1>{selectedHero.title}</h1>
                <p>{selectedHero.copy}</p>
                <div key={selectedHero.id} className='glory-home-stage-actions'>
                  <button
                    type='button'
                    className='is-primary'
                    onPointerDown={() => captureHeroAction(selectedHero.primaryPath)}
                    onClick={event => runHeroAction(event, selectedHero.primaryPath)}
                  >
                    <FiShoppingBag size={17} aria-hidden='true' />
                    {selectedHero.primaryLabel}
                  </button>
                  {selectedHero.secondaryPath && (
                    <button
                      type='button'
                      className='is-secondary'
                      onPointerDown={() => captureHeroAction(selectedHero.secondaryPath)}
                      onClick={event => runHeroAction(event, selectedHero.secondaryPath)}
                    >
                      {selectedHero.secondaryLabel}
                      <FiArrowRight size={17} aria-hidden='true' />
                    </button>
                  )}
                </div>
              </div>

              <div className='glory-home-stage-controls'>
                <div className='glory-home-stage-arrows'>
                  <button
                    type='button'
                    className='glory-home-round-button'
                    aria-label='Previous featured collection'
                    onClick={() => moveHeroSlide(-1)}
                  >
                    <FiArrowLeft size={18} aria-hidden='true' />
                  </button>
                  <button
                    type='button'
                    className='glory-home-round-button'
                    aria-label='Next featured collection'
                    onClick={() => moveHeroSlide(1)}
                  >
                    <FiArrowRight size={18} aria-hidden='true' />
                  </button>
                  {!reducedMotion && (
                    <button
                      type='button'
                      className='glory-home-round-button'
                      aria-label={heroMotionPaused ? 'Resume hero motion' : 'Pause hero motion'}
                      onClick={() => setHeroMotionPaused(paused => !paused)}
                    >
                      {heroMotionPaused ? <FiPlay size={17} aria-hidden='true' /> : <FiPause size={17} aria-hidden='true' />}
                    </button>
                  )}
                </div>

                <div className='glory-home-stage-dots' role='tablist' aria-label='Choose featured collection'>
                  {heroSlides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type='button'
                      role='tab'
                      aria-selected={activeSlide === index}
                      aria-label={`Show ${slide.title}`}
                      className={activeSlide === index ? 'is-active' : ''}
                      onClick={() => setActiveSlide(index)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className='glory-home-section-v3 glory-home-product-section glory-home-sponsored' aria-labelledby='glory-sponsored-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3'>
              <div>
                <h2 id='glory-sponsored-title'>{rowCampaigns.length ? 'Sponsored storefronts' : 'Feature your storefront'}</h2>
                {!rowCampaigns.length && <p>Glory sellers can book a placement in the hero carousel or in this sponsored row.</p>}
              </div>
              <Link className='glory-home-text-link' to={advertisingPath}>Explore advertising <FiArrowRight aria-hidden='true' size={16} /></Link>
            </div>
            {rowCampaigns.length > 0 && <HomeProductRail key={market.code} campaigns={rowCampaigns} />}
          </div>
        </section>

        <section className={`glory-home-section-v3 glory-home-departments is-${regionalContent.departmentLayout}`} aria-labelledby='glory-departments-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3'>
              <div>
                {regionalContent.departmentEyebrow && <span className='glory-home-kicker'>{regionalContent.departmentEyebrow}</span>}
                <h2 id='glory-departments-title'>{regionalContent.departmentTitle}</h2>
              </div>
              <button type='button' className='glory-home-text-link' onClick={() => navigate('/products')}>
                {market.code === 'GB' ? 'Shop all' : 'Shop everything'}
                <FiArrowRight size={16} aria-hidden='true' />
              </button>
            </div>

            {market.code === 'GB' ? (
              <div className='glory-uk-category-strip'>
                {ukDepartments.map((category) => (
                  <Link
                    key={category.name}
                    className='glory-uk-category-tile'
                    to={`/products?category=${encodeURIComponent(category.name)}`}
                    aria-label={`Shop ${category.name}`}
                  >
                    <img
                      src={category.image}
                      alt=''
                      loading='lazy'
                      width='768'
                      height='1152'
                      style={{ objectPosition: category.imagePosition }}
                    />
                    <span className='glory-uk-category-label'>
                      <strong>{category.name}</strong>
                      <FiArrowRight size={17} aria-hidden='true' />
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className='glory-home-department-rail'>
                {regionalDepartments.map((category) => (
                  <button
                    key={category.name}
                    type='button'
                    className='glory-home-department'
                    onClick={() => shopCategory(category.name)}
                    aria-label={`Shop ${category.name}`}
                  >
                    <span className='glory-home-department-image'>
                      <img
                        src={category.image}
                        alt=''
                        loading='lazy'
                        width='480'
                        height='480'
                        style={{ objectPosition: category.imagePosition }}
                      />
                    </span>
                    <strong>{category.name}</strong>
                    <small>{categoryCounts[category.name] ? `${categoryCounts[category.name]} products` : category.note}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className={`glory-home-section-v3 glory-home-product-section glory-home-new-in is-${market.code.toLowerCase()}`} aria-labelledby='glory-new-in-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3'>
              <div>
                <span className='glory-home-kicker'>{regionalContent.newInEyebrow}</span>
                <h2 id='glory-new-in-title'>{regionalContent.newInTitle}</h2>
                <p>{sortedProducts.length > 0 && sortedProducts.every(product => product.catalogueReferenceId)
                  ? 'Browse the Glory catalogue while local stock is being confirmed.' : regionalContent.newInCopy}</p>
              </div>
              <button type='button' className='glory-home-text-link' onClick={() => navigate('/products')}>
                {regionalContent.newInLabel}
                <FiArrowRight size={16} aria-hidden='true' />
              </button>
            </div>

            {renderCatalogState(
              sortedProducts,
              `New listings for ${market.name} are being prepared.`,
              market.code
            )}
          </div>
        </section>

        <section className='glory-home-section-v3 glory-home-stories' aria-labelledby='glory-stories-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3 is-compact'>
              <div>
                <span className='glory-home-kicker'>Make it yours</span>
                <h2 id='glory-stories-title'>Small rituals, big feeling.</h2>
              </div>
              <button type='button' className='glory-home-text-link glory-home-story-all' onClick={() => navigate('/products')}>
                Shop everything
                <FiArrowRight size={18} aria-hidden='true' />
              </button>
            </div>
            <div className='glory-home-story-grid'>
              {editorialStories.map((story) => (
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
            <SkincareFilm poster={market.hero.media} reducedMotion={reducedMotion} />
            <div className='glory-home-motion-copy'>
              <span className='glory-home-kicker'>Glory in motion</span>
              <h2 id='glory-motion-title'>Take your time with it.</h2>
              <p>Beauty is personal. Discover products, people and routines with room to linger.</p>
              <button type='button' onClick={() => navigate('/products?category=Skincare')}>
                Explore skincare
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

        <section className='glory-home-section-v3 glory-home-seller-feature' aria-labelledby='glory-seller-feature-title'>
          <div className='glory-home-shell-v3 glory-editorial-split'>
            <div className='glory-editorial-copy'>
              <h2 id='glory-seller-feature-title'>Build your next chapter on Glory.</h2>
              <p>Open your storefront, submit products for review and reach beauty shoppers in {market.name}.</p>
              <div className='glory-editorial-actions'>
                <Link className='glory-editorial-action' to='/sell-on-glory'>Sell on Glory <FiArrowRight size={17} aria-hidden='true' /></Link>
                <Link className='glory-editorial-action is-secondary' to={advertisingPath}>Advertise on Glory <FiArrowRight size={16} aria-hidden='true' /></Link>
              </div>
            </div>
            <div className='glory-home-seller-photo'>
              <img className='glory-editorial-photo' src='/images/editorial/seller-studio.webp' alt='' width='960' height='720' loading='lazy' />
            </div>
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
