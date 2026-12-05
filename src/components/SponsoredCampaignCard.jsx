import { useState } from 'react'
import { Link } from 'react-router'
import { FiArrowRight } from 'react-icons/fi'
import { getProductCardImageUrls, getProductReferenceImage } from '../utils/productImage'
import ProductPhotoPlaceholder from './ProductPhotoPlaceholder'
import { sellerStorefrontPath } from '../utils/sellerStorefront'

const SponsoredCampaignCard = ({ campaign, featured = false }) => {
  const { listing, creative } = campaign
  const photos = [...new Set([creative?.type === 'image' && creative.mediaUrl, ...getProductCardImageUrls(listing)].filter(Boolean))]
  const [failed, setFailed] = useState([])
  const photo = photos.find(url => !failed.includes(url))
  const reference = getProductReferenceImage(listing)
  const tier = campaign.tier || 'regular'
  const name = listing.seller?.sellerProfile?.storeName || listing.brand
  return (
    <article className={`glory-sponsored-card is-${tier}`}>
      <Link to={sellerStorefrontPath(listing, campaign.marketCode)} draggable={false}>
        <div className='glory-sponsored-card-media'>
          {photo ? <img className={creative?.mediaUrl === photo ? 'glory-featured-brand-creative' : undefined} src={photo} alt='' loading='lazy' draggable={false} onError={() => setFailed(previous => [...previous, photo])} /> : <ProductPhotoPlaceholder />}
          {reference && reference.image === photo && <span>{reference.illustration ? 'AI illustration' : 'Reference photo'}</span>}
          {featured && <span className='glory-featured-brand-ad'>Ad</span>}
        </div>
        {featured
          ? <h2 className='glory-featured-brand-name'>{name}</h2>
          : (
            <div className='glory-sponsored-card-content'>
              <span>Ad</span>
              <strong>{name}</strong>
              <p>{listing.name}</p>
              <span className='glory-sponsored-card-action'>Shop storefront <FiArrowRight size={16} aria-hidden='true' /></span>
            </div>
          )}
      </Link>
    </article>
  )
}

export default SponsoredCampaignCard
