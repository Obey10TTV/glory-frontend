import { Link } from 'react-router'
import { useRef } from 'react'
import SponsoredBrandFeature from '../components/SponsoredBrandFeature'
import './HomeHero.css'

const noCampaigns = []

export default function HomeHero({ market, campaigns = noCampaigns }) {
  const isNigeria = market.code === 'NG'
  const art = market.openingArt || (market.code === 'CA' ? 'glory-opening-diptych' : 'glory-opening-' + market.slug)
  const mobileArt = market.openingMobileArt || art + '-mobile'
  const track = useRef(null)
  const goToSlide = index => {
    const rail = track.current
    rail.scrollTo({
      left: index * rail.clientWidth,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return (
    <div className='glory-opening-slider'>
      <div className='glory-opening-track' ref={track}>
        <section className='glory-home-stage glory-opening-hero' aria-labelledby='glory-opening-title'>
          <picture>
            <source media='(max-width: 760px)' srcSet={'/images/home/' + mobileArt + '.webp'} />
            <img src={'/images/home/' + art + '.webp'} alt={isNigeria ? 'Two Nigerian models, one applying hair oil and one wearing statement lashes' : ''} width={isNigeria ? 1774 : 1672} height={isNigeria ? 887 : 941} fetchPriority='high' />
          </picture>
          <div className='glory-opening-copy'>
            <h1 id='glory-opening-title'>GLORY.</h1>
            <div className='glory-opening-actions'>
              <Link to='/brands'>Shop Brands</Link>
              <Link to='/sell-on-glory'>Start Selling</Link>
            </div>
          </div>
        </section>
        {campaigns.map(campaign => <SponsoredBrandFeature key={campaign.id} campaign={campaign} market={market} />)}
      </div>
      {campaigns.length > 0 && (
        <nav className='glory-opening-slide-controls' aria-label='Homepage hero slides'>
          <button type='button' onClick={() => goToSlide(0)}>Glory</button>
          {campaigns.map((campaign, index) => (
            <button key={campaign.id} type='button' onClick={() => goToSlide(index + 1)}>
              {campaign.listing.seller?.sellerProfile?.storeName || campaign.listing.brand || 'Sponsored'} · Ad
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}
