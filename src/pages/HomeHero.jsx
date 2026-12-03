import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight, FiPause, FiPlay } from 'react-icons/fi'
import { getProductCardImageUrl } from '../utils/productImage'
import { sellerStorefrontPath } from '../utils/sellerStorefront'
import './HomeHero.css'

const slideDuration = 7500

export default function HomeHero({ market, campaign, reducedMotion }) {
  const [showAd, setShowAd] = useState(false)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [playingVideo, setPlayingVideo] = useState(false)
  const adIsVisible = Boolean(campaign && showAd)
  const art = market.code === 'CA' ? 'glory-opening-diptych' : 'glory-opening-' + market.slug

  useEffect(() => {
    if (!campaign || reducedMotion || paused || hovered || focused || playingVideo) return undefined
    const timer = window.setTimeout(() => {
      setShowAd(current => !current)
    }, slideDuration)
    return () => window.clearTimeout(timer)
  }, [showAd, campaign, reducedMotion, paused, hovered, focused, playingVideo])

  const moveToNextSlot = () => {
    setPlayingVideo(false)
    setShowAd(current => !current)
  }

  return (
    <section
      className={'glory-home-stage glory-opening-hero' + (adIsVisible ? ' has-sponsor' : '')}
      aria-labelledby='glory-opening-title'
      aria-roledescription={campaign ? 'carousel' : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      {adIsVisible ? (
        <>
          <h1 id='glory-opening-title' className='sr-only'>GLORY.</h1>
          <SponsoredSlide
            key={campaign.id}
            campaign={campaign}
            market={market}
            onPlay={() => setPlayingVideo(true)}
            onPause={() => setPlayingVideo(false)}
          />
        </>
      ) : (
        <>
          <picture>
            <source media='(max-width: 760px)' srcSet={'/images/home/' + art + '-mobile.webp'} />
            <img src={'/images/home/' + art + '.webp'} alt='' width='1672' height='941' fetchPriority='high' />
          </picture>
          <div className='glory-opening-copy'>
            <h1 id='glory-opening-title'>GLORY.</h1>
            <div className='glory-opening-actions'>
              <Link to='/products'>Shop Beauty</Link>
              <Link to='/sell-on-glory'>Start Selling</Link>
            </div>
          </div>
        </>
      )}

      {campaign && (
        <div className='glory-opening-controls' role='group' aria-label='Hero slideshow controls'>
          {!reducedMotion && (
            <button type='button' aria-label={paused ? 'Play hero slideshow' : 'Pause hero slideshow'} onClick={() => setPaused(value => !value)}>
              {paused ? <FiPlay aria-hidden='true' /> : <FiPause aria-hidden='true' />}
            </button>
          )}
          <button type='button' onClick={moveToNextSlot}>
            {adIsVisible ? 'Show Glory' : 'Show sponsored feature'} <FiArrowRight aria-hidden='true' />
          </button>
        </div>
      )}
    </section>
  )
}

function SponsoredSlide({ campaign, market, onPlay, onPause }) {
  const { creative, listing } = campaign
  const name = listing.seller?.sellerProfile?.storeName || listing.brand || 'Glory seller'
  const storefront = sellerStorefrontPath(listing, market.code)

  return (
    <article className='glory-hero-sponsor' aria-label='Sponsored homepage feature'>
      <div className='glory-hero-sponsor-media'>
        {creative.type === 'image'
          ? <Link to={storefront} aria-label={'Visit ' + name + ' storefront'}><img src={creative.mediaUrl} alt='' /></Link>
          : <video controls playsInline preload='none' poster={getProductCardImageUrl(listing) || market.hero.media} aria-label={name + ' promotional video'} src={creative.mediaUrl} onPlay={onPlay} onPause={onPause} onEnded={onPause} />}
      </div>
      <div className='glory-hero-sponsor-copy'>
        <span>Ad</span>
        <h2>{creative.headline || name}</h2>
        {creative.copy && <p>{creative.copy}</p>}
        <Link to={storefront}>Shop {name} <FiArrowRight size={16} aria-hidden='true' /></Link>
      </div>
    </article>
  )
}
