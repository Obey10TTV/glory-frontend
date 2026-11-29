import { Link, useNavigate } from 'react-router'
import { useEffect, useState } from 'react'
import { FiHeart, FiStar } from 'react-icons/fi'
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
  const referenceLabel = reference?.illustration ? 'AI illustration' : 'Reference photo'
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
          className='glory-icon-button'
          onClick={handleWishlist}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          style={{
            position: 'absolute', top: '10px', right: '10px',
            width: '32px', height: '32px',
            background: 'rgba(255,255,255,0.9)',
            border: 'none', borderRadius: '50%',
            display: 'flex', alignItems: 'center',
            justifyContent: 'center', cursor: 'pointer'
          }}
        >
          <FiHeart
            size={14}
            style={{
              color: wished ? '#e74c3c' : '#aaa',
              fill: wished ? '#e74c3c' : 'none'
            }}
          />
        </button>
        {compact && showsReference && <span className='glory-product-reference-label'>{referenceLabel}</span>}
      </div>
      <div className='glory-product-card-content' style={{ padding: '12px 14px' }}>
        <button
          type='button'
          onClick={() => navigate(`/brands/${encodeURIComponent(product.brand)}`)}
          className='glory-product-brand-link'
          style={{
          fontSize: '12px', color: '#635852',
          letterSpacing: '0.08em', marginBottom: '3px',
          fontWeight: '600', textTransform: 'uppercase'
        }}>
          {product.brand}
        </button>
        <div className='glory-product-card-name' style={{
          fontSize: '16px', color: '#111',
          fontWeight: '500', marginBottom: '2px',
          lineHeight: '1.35'
        }}>
          <Link className='glory-product-card-link' to={`/products/${product._id}`} draggable={false}>{product.name}</Link>
        </div>
        {!compact && (
          <div className='glory-product-card-category' style={{
            fontSize: '13px', color: '#635852', marginBottom: '8px'
          }}>
            {product.category}{listingMarket && ` · ${listingMarket.name}`}
            {showsReference && <span className='glory-product-reference-label'>{referenceLabel}</span>}
          </div>
        )}
        <div className='glory-product-card-footer' style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div className='glory-product-card-prices' style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '16px', fontWeight: '700', color: '#111' }}>
              {formatCurrency(product.price, product.currency || listingMarket?.currency)}
            </strong>
            {product.compareAtPrice > product.price && (
              <span style={{ fontSize: '13px', color: '#635852', textDecoration: 'line-through' }}>
                {formatCurrency(product.compareAtPrice, product.currency || listingMarket?.currency)}
              </span>
            )}
          </div>
          {Number(product.numReviews || 0) > 0 ? (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              fontSize: '13px', color: '#68615d'
            }}>
              <FiStar size={11} fill='currentColor' aria-hidden='true' />
              <span>{Number(product.rating || 0).toFixed(1)}</span>
              <span className='sr-only'>out of 5 stars</span>
            </div>
          ) : (
            <div style={{
              fontSize: '12px', color: '#8f2648',
              fontWeight: '700', textTransform: 'uppercase'
            }}>
              New
            </div>
          )}
        </div>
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
