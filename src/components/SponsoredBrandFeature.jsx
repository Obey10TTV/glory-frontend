import { Link } from 'react-router'
import { FiArrowRight } from 'react-icons/fi'
import { getProductCardImageUrl } from '../utils/productImage'
import { sellerStorefrontPath } from '../utils/sellerStorefront'
import './SponsoredBrandFeature.css'

export default function SponsoredBrandFeature({ campaign, market }) {
  const { creative, listing } = campaign
  const name = listing.seller?.sellerProfile?.storeName || listing.seller?.sellerProfile?.brandName || listing.brand || 'Glory seller'
  const storefront = sellerStorefrontPath(listing, market.code)

  return (
    <article className={'glory-brand-feature' + (creative.type === 'image' ? ' has-image' : '')} aria-label='Sponsored storefront feature'>
      <div className='glory-brand-feature-media'>
        {creative.type === 'image' ? (
          <Link to={storefront} aria-label={'Visit ' + name + ' storefront'}>
            <img src={creative.mediaUrl} alt='' loading='lazy' />
          </Link>
        ) : (
          <video
            controls
            playsInline
            preload='none'
            poster={getProductCardImageUrl(listing) || market.hero.media}
            aria-label={name + ' promotional video'}
            src={creative.mediaUrl}
          />
        )}
      </div>
      <div className='glory-brand-feature-copy'>
        <span>Ad</span>
        <h3>{creative.headline || name}</h3>
        {creative.copy && <p>{creative.copy}</p>}
        <Link to={storefront}>Shop {name} <FiArrowRight size={16} aria-hidden='true' /></Link>
      </div>
    </article>
  )
}
