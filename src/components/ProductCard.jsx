import { Link, useNavigate } from 'react-router'
import { useEffect, useState } from 'react'
import { FiHeart } from 'react-icons/fi'
import { formatCurrency } from '../utils/currency'
import { isWishlisted, toggleWishlist } from '../utils/wishlist'
import { getProductCardImageUrls, getProductReferenceImage } from '../utils/productImage'
import { getMarket } from '../data/markets'
import { useCart } from '../context/CartContext'
import { checkoutPath, productCartItem } from '../utils/purchase'
import ProductPhotoPlaceholder from './ProductPhotoPlaceholder'

const ProductCard = ({ product, showMarket = false, compact = false }) => {
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const [wished, setWished] = useState(() => isWishlisted(product._id))
  const [imageIndex, setImageIndex] = useState(0)
  const imageUrls = getProductCardImageUrls(product)
  const imageUrl = imageUrls[imageIndex]
  const reference = getProductReferenceImage(product)
  const showsReference = Boolean(reference && imageUrl === reference.image)
  const referenceAlt = reference?.illustration ? `${product.name}, AI illustration` : `${product.name}, ${reference?.description} reference photo`
  const listingMarket = showMarket ? getMarket(product.marketCode) : null

  useEffect(() => {
    setImageIndex(0)
  }, [product])

  const hasOptions = Boolean(product.variants?.length)
  const isPreview = Boolean(product.catalogueReferenceId)
  const soldOut = isPreview || (hasOptions
    ? product.variants.every(variant => variant.countInStock === 0)
    : product.countInStock === 0)

  const handleWishlist = () => {
    setWished(toggleWishlist(product._id))
  }

  return (
    <article
      className={`glory-product-card${compact ? ' is-compact' : ''}${imageUrl ? '' : ' is-without-photo'}`}
      style={{
        cursor: 'pointer',
        position: 'relative',
        background: '#fff',
        borderRadius: '8px',
        overflow: 'hidden',
        border: '0.5px solid #f0f0f0',
      }}
    >
      <div className={`glory-product-media${imageUrl ? '' : ' is-without-photo'}`}>
        <div className='glory-product-image-frame'>
          {imageUrl ? <img
            src={imageUrl}
            alt={showsReference ? referenceAlt : product.name}
            loading='lazy'
            width='600'
            height='800'
            style={{
              width: '100%', height: '100%',
              objectFit: 'contain', display: 'block'
            }}
            onError={() => setImageIndex(index => index + 1)}
          /> : <ProductPhotoPlaceholder />}
        </div>
        {product.isSponsored && (
          <span className='glory-product-sponsored-badge'>Sponsored</span>
        )}
        <button
          type='button'
          className='glory-icon-button'
          onClick={handleWishlist}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={wished}
        >
          <FiHeart size={17} aria-hidden='true' />
        </button>
      </div>
      <div className='glory-product-card-content'>
        <Link
          to={`/brands/${encodeURIComponent(product.brand)}`}
          className='glory-product-brand-link'
        >
          {product.brand}
        </Link>
        <div className='glory-product-card-name'>
          <Link className='glory-product-card-link' to={`/products/${product._id}`} draggable={false}>{product.name}</Link>
        </div>
        <div className='glory-product-card-category'>
          {product.category}{listingMarket && ` · ${listingMarket.name}`}
        </div>
        <strong className='glory-product-card-price'>
          {formatCurrency(product.price, product.currency || listingMarket?.currency)}
        </strong>
        <div className='glory-card-purchase-actions'>
          <button
            type='button'
            className='glory-product-buy-button'
            onClick={() => navigate(checkoutPath(product._id))}
            aria-label={isPreview ? `Catalogue preview: ${product.name}` : soldOut ? `${product.name} is out of stock` : `Buy now: ${product.name}`}
            disabled={soldOut}
          >
            {isPreview ? 'Catalogue preview' : soldOut ? 'Out of stock' : 'Buy now'}
          </button>
          {!soldOut && (
            <button
              type='button'
              className='glory-product-buy-button is-secondary'
              aria-label={`${hasOptions ? 'Choose options for' : 'Add to cart:'} ${product.name}`}
              onClick={() => {
                if (hasOptions) navigate(`/products/${product._id}`)
                else addToCart(productCartItem(product))
              }}
            >
              {hasOptions ? 'Choose options' : 'Add to cart'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default ProductCard
