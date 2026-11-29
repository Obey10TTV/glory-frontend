import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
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
import Loader from '../components/Loader'
import { getHomepagePromotions, getProducts } from '../api'
import { useMarket } from '../context/MarketContext'
import { getProductCardImageUrl } from '../utils/productImage'

const HomeProductRail = ({ products }) => {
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
  }, [products])

  const move = (direction) => {
    const track = trackRef.current
    const [first, second] = track.children
    const step = second ? second.offsetLeft - first.offsetLeft : track.clientWidth
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollBy({ left: direction * step, behavior: reduceMotion ? 'instant' : 'smooth' })
  }

  return (
    <div className='glory-home-product-rail'>
      <div className='glory-home-product-track' id={trackId} ref={trackRef} tabIndex={0} role='group' aria-label='Scrollable products'>
        {products.map(product => <ProductCard key={product._id} product={product} compact />)}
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

const ukDepartmentGallery = [
  {
    name: 'Skincare',
    note: 'Thoughtful care for your everyday ritual.',
    eyebrow: 'The ritual edit',
    image: '/images/home/uk-beauty-gallery/uk-skincare-ritual.png',
    imagePosition: 'center 58%',
    tone: 'feature',
  },
  {
    name: 'Makeup',
    note: 'Colour, complexion and little details.',
    eyebrow: 'Colour study',
    image: '/images/home/uk-beauty-gallery/uk-makeup-colour.png',
    imagePosition: 'center',
    tone: 'makeup',
  },
  {
    name: 'Haircare',
    note: 'Texture-led care from wash day onward.',
    eyebrow: 'Texture, considered',
    image: '/images/home/uk-beauty-gallery/uk-haircare-texture.png',
    imagePosition: 'center 34%',
    tone: 'haircare',
  },
]

const marketSectionContent = {
  GB: {
    departmentLayout: 'editorial',
    departmentEyebrow: 'The British beauty edit',
    departmentTitle: 'A considered beauty shelf.',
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

const categoryOrder = [
  'Skincare',
  'Makeup',
  'Haircare',
  'Nails',
  'Lashes',
  'Fragrance',
  'Body Care',
  'Body Liquid',
  'Tools & Accessories',
]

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
  const [sponsoredProducts, setSponsoredProducts] = useState([])
  const [sponsoredVideos, setSponsoredVideos] = useState([])
  const [sponsoredHero, setSponsoredHero] = useState(null)
  const [loading, setLoading] = useState(true)
  const [catalogError, setCatalogError] = useState('')
  const [arrivalCategory, setArrivalCategory] = useState('All')
  const [activeSlide, setActiveSlide] = useState(0)
  const [readyHeroMedia, setReadyHeroMedia] = useState(() => new Set())
  const [heroPaused, setHeroPaused] = useState(false)
  const [heroMotionPaused, setHeroMotionPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const heroSwipeStartX = useRef(null)
  const heroActionPath = useRef('')
  const regionalContent = marketSectionContent[market.code] || marketSectionContent.GB
  const regionalDepartments = useMemo(() => categoryTiles.filter((category) => (
    regionalContent.departmentNames.includes(category.name)
  )), [regionalContent])
  const heroSlides = useMemo(() => {
    const organicSlides = [{
      ...market.hero,
      primaryPath: market.hero.primaryPath || '/products',
      secondaryPath: market.hero.secondaryPath || '/register?type=seller'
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
      secondaryPath: '/register?type=seller',
      tone: 'dark'
    }]
    if (!sponsoredHero?.creative?.mediaUrl || !sponsoredHero.listing) return organicSlides

    const brandName = sponsoredHero.listing.brand
      || sponsoredHero.listing.seller?.sellerProfile?.brandName
      || sponsoredHero.listing.seller?.sellerProfile?.storeName
      || 'this beauty brand'
    const brandPath = `/products?market=${encodeURIComponent(market.code)}&brand=${encodeURIComponent(brandName)}`
    const sponsoredSlide = {
      id: `sponsored-${sponsoredHero.id}`,
      tone: 'sponsored',
      eyebrow: `Sponsored · ${brandName}`,
      title: sponsoredHero.creative.headline || brandName,
      copy: sponsoredHero.creative.copy || `Discover the latest from ${brandName}.`,
      media: sponsoredHero.creative.mediaUrl,
      mediaType: sponsoredHero.creative.type === 'image' ? 'image' : 'video',
      poster: market.hero.media,
      imagePosition: 'center',
      primaryLabel: sponsoredHero.creative.ctaLabel || `Shop ${brandName}`,
      primaryPath: brandPath,
      secondaryLabel: 'View product',
      secondaryPath: `/products/${sponsoredHero.listing._id}`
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
    setLoading(true)
    try {
      const { data } = await getProducts({ market: market.code }, { timeout: 8000 })
      setProducts(Array.isArray(data) ? data : (data.items || []))
      setCatalogError('')
    } catch (error) {
      setProducts([])
      setCatalogError('Live products are temporarily unavailable. The rest of Glory is still open to explore.')
    } finally {
      setLoading(false)
    }
  }, [market.code])

  const loadSponsoredProducts = useCallback(async () => {
    try {
      const { data } = await getHomepagePromotions({ market: market.code })
      const items = Array.isArray(data?.items) ? data.items : []
      setSponsoredProducts(items
        .filter((item) => item?.listing && item.placement === 'homepage_featured')
        .map((item) => ({ ...item.listing, isSponsored: true, promotionEndsAt: item.endsAt })))
      setSponsoredVideos(items.filter((item) => item?.creative?.type === 'video' && item?.listing))
      setSponsoredHero(items.find((item) => item?.placement === 'homepage_hero' && item?.creative?.mediaUrl && item?.listing) || null)
    } catch (error) {
      setSponsoredProducts([])
      setSponsoredVideos([])
      setSponsoredHero(null)
    }
  }, [market.code])

  useEffect(() => {
    loadProducts()
    loadSponsoredProducts()
  }, [loadProducts, loadSponsoredProducts])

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
    setHeroPaused(true)
  }

  const handleHeroPointerUp = (event) => {
    const startX = heroSwipeStartX.current
    heroSwipeStartX.current = null
    setHeroPaused(false)

    if (startX == null || Math.abs(event.clientX - startX) < 44) return
    moveHeroSlide(event.clientX > startX ? -1 : 1)
  }

  const handleHeroPointerCancel = () => {
    heroSwipeStartX.current = null
    setHeroPaused(false)
  }

  const captureHeroAction = (path) => {
    heroActionPath.current = path
    setHeroPaused(true)
  }

  const runHeroAction = (fallbackPath) => {
    const path = heroActionPath.current || fallbackPath
    heroActionPath.current = ''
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

  const arrivalCategories = useMemo(() => [
    'All',
    ...categoryOrder.filter((category) => categoryCounts[category]),
    ...Object.keys(categoryCounts).filter((category) => !categoryOrder.includes(category)),
  ], [categoryCounts])

  const photographedProducts = useMemo(() => sortedProducts.filter(getProductCardImageUrl), [sortedProducts])

  const latestProducts = useMemo(() => photographedProducts
    .filter((product) => arrivalCategory === 'All' || product.category === arrivalCategory)
    .slice(0, 8), [arrivalCategory, photographedProducts])

  const bestsellerProducts = useMemo(() => photographedProducts
    .slice()
    .sort((a, b) => {
      const ratingScore = (b.rating || 0) - (a.rating || 0)
      if (ratingScore !== 0) return ratingScore
      const reviewScore = (b.numReviews || 0) - (a.numReviews || 0)
      if (reviewScore !== 0) return reviewScore
      return getProductTime(b) - getProductTime(a)
    })
    .slice(0, 4), [photographedProducts])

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

  const selectedHero = heroSlides[activeSlide]

  return (
    <div className='glory-page glory-home-page glory-home-v3' data-market={market.code.toLowerCase()}>
      <Navbar />

      <main>
        <section
          className={`glory-home-stage is-${selectedHero.tone}${selectedHero.groupComposition ? ' is-group' : ''}${selectedHero.wallPlaque ? ' has-plaque' : ''}`}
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
                const isActive = index === activeSlide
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

              <div className='glory-home-stage-copy'>
                <span className='glory-home-kicker'>{selectedHero.eyebrow}</span>
                <h1>{selectedHero.title}</h1>
                <p>{selectedHero.copy}</p>
                <div key={selectedHero.id} className='glory-home-stage-actions'>
                  <button
                    type='button'
                    className='is-primary'
                    onPointerDown={() => captureHeroAction(selectedHero.primaryPath)}
                    onClick={() => runHeroAction(selectedHero.primaryPath)}
                  >
                    <FiShoppingBag size={17} aria-hidden='true' />
                    {selectedHero.primaryLabel}
                  </button>
                  <button
                    type='button'
                    className='is-secondary'
                    onPointerDown={() => captureHeroAction(selectedHero.secondaryPath)}
                    onClick={() => runHeroAction(selectedHero.secondaryPath)}
                  >
                    {selectedHero.secondaryLabel}
                    <FiArrowRight size={17} aria-hidden='true' />
                  </button>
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

        <section className={`glory-home-section-v3 glory-home-departments is-${regionalContent.departmentLayout}`} aria-labelledby='glory-departments-title'>
          <div className='glory-home-shell-v3'>
            <div className='glory-home-section-heading-v3'>
              <div>
                <span className='glory-home-kicker'>{regionalContent.departmentEyebrow}</span>
                <h2 id='glory-departments-title'>{regionalContent.departmentTitle}</h2>
              </div>
              <button type='button' className='glory-home-text-link' onClick={() => navigate('/products')}>
                Shop everything
                <FiArrowRight size={16} aria-hidden='true' />
              </button>
            </div>

            {market.code === 'GB' ? (
              <div className='glory-home-uk-gallery'>
                {ukDepartmentGallery.map((category) => (
                  <button
                    key={category.name}
                    type='button'
                    className={`glory-home-uk-gallery-card is-${category.tone}`}
                    onClick={() => shopCategory(category.name)}
                    aria-label={`Shop ${category.name}`}
                  >
                    <span className='glory-home-uk-gallery-media'>
                      <img
                        src={category.image}
                        alt=''
                        loading='lazy'
                        width='1024'
                        height='1536'
                        style={{ objectPosition: category.imagePosition }}
                      />
                    </span>
                    <span className='glory-home-uk-gallery-copy'>
                      <span className='glory-home-uk-gallery-kicker'>{category.eyebrow}</span>
                      <strong>{category.name}</strong>
                      <small>{categoryCounts[category.name] ? `${categoryCounts[category.name]} products` : category.note}</small>
                      <span className='glory-home-uk-gallery-action'>
                        Shop {category.name}
                        <FiArrowRight size={16} aria-hidden='true' />
                      </span>
                    </span>
                  </button>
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
                <p>{regionalContent.newInCopy}</p>
              </div>
              <button type='button' className='glory-home-text-link' onClick={() => navigate('/products')}>
                {regionalContent.newInLabel}
                <FiArrowRight size={16} aria-hidden='true' />
              </button>
            </div>

            {arrivalCategories.length > 1 && (
              <div className='glory-home-filter-v3' aria-label='Filter new arrivals by category'>
                {arrivalCategories.map((category) => (
                  <button
                    key={category}
                    type='button'
                    className={arrivalCategory === category ? 'is-active' : ''}
                    onClick={() => setArrivalCategory(category)}
                    aria-pressed={arrivalCategory === category}
                  >
                    {category}
                    {category !== 'All' && <span>{categoryCounts[category]}</span>}
                  </button>
                ))}
              </div>
            )}

            {renderCatalogState(
              latestProducts,
              arrivalCategory === 'All'
                ? (sortedProducts.length ? 'Product photos are being prepared.' : `New listings for ${market.name} are being prepared.`)
                : `Browse the catalogue for ${arrivalCategory.toLowerCase()} listings.`,
              `${market.code}-${arrivalCategory}`
            )}
          </div>
        </section>

        {sponsoredProducts.length > 0 && (
          <section className='glory-home-section-v3 glory-home-product-section glory-home-sponsored' aria-labelledby='glory-sponsored-title'>
            <div className='glory-home-shell-v3'>
              <div className='glory-home-section-heading-v3'>
                <div>
                  <span className='glory-home-kicker'>Sponsored</span>
                  <h2 id='glory-sponsored-title'>Featured by beauty brands.</h2>
                  <p>Paid placements are always labelled and never change a seller&apos;s verification status.</p>
                </div>
                <button type='button' className='glory-home-text-link' onClick={() => navigate('/products')}>
                  Discover all beauty
                  <FiArrowRight size={16} aria-hidden='true' />
                </button>
              </div>
              <HomeProductRail key={market.code} products={sponsoredProducts} />
            </div>
          </section>
        )}

        {sponsoredVideos.length > 0 && sponsoredVideos.slice(0, 1).map((campaign) => (
          <section className='glory-home-campaign' key={campaign.id} aria-label='Sponsored beauty campaign'>
            <div className='glory-home-campaign-media'>
              <video muted loop playsInline autoPlay={!reducedMotion} preload='metadata' aria-label={`Sponsored campaign from ${campaign.listing.brand}`}>
                <source src={campaign.creative.mediaUrl} type='video/mp4' />
              </video>
            </div>
            <div className='glory-home-campaign-copy'>
              <span>Sponsored - Reviewed by Glory</span>
              <h2>{campaign.creative.headline}</h2>
              <p>{campaign.creative.copy}</p>
              <button type='button' onClick={() => navigate(`/products/${campaign.listing._id}`)}>
                {campaign.creative.ctaLabel || 'View product'}
                <FiArrowRight size={17} aria-hidden='true' />
              </button>
            </div>
          </section>
        ))}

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
                <p>Top-rated pieces and current marketplace favourites.</p>
              </div>
              <button type='button' className='glory-home-text-link' onClick={() => navigate('/products')}>
                Shop the edit
                <FiArrowRight size={16} aria-hidden='true' />
              </button>
            </div>
            {renderCatalogState(bestsellerProducts, 'Community favourites are coming soon.', market.code)}
          </div>
        </section>

        <section className='glory-home-seller-v3'>
          <div className='glory-home-shell-v3 glory-home-seller-inner-v3'>
            <div>
              <span className='glory-home-kicker'>For beauty brands with something to say</span>
              <h2>Build your next chapter on Glory.</h2>
            </div>
            <div>
              <p>Open a verified storefront, submit products for review and meet shoppers across {market.name} and the wider Glory community.</p>
              <button type='button' onClick={() => navigate('/register?type=seller')}>
                Sell on Glory
                <FiArrowRight size={17} aria-hidden='true' />
              </button>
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
