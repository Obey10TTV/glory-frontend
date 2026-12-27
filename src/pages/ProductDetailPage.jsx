import { jewelleryMaterials } from '../utils/catalogTaxonomy'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  FiShoppingBag,
  FiChevronRight,
  FiFlag,
  FiHeart,
  FiShield,
  FiStar,
  FiX,
} from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Loader from '../components/Loader'
import Message from '../components/Message'
import ProductPhotoPlaceholder from '../components/ProductPhotoPlaceholder'
import ProductReviewForm from '../components/ProductReviewForm'
import { getProduct, getReviews, reportListing, reportReview } from '../api'
import { useCart } from '../context/CartContext'
import { useMarket } from '../context/MarketContext'
import { productCartItem } from '../utils/purchase'
import { useUser } from '../context/UserContext'
import { formatCurrency } from '../utils/currency'
import { isWishlisted, toggleWishlist } from '../utils/wishlist'
import { getProductDetailPhotos, getProductImageBackground } from '../utils/productImage'
import { ProductSeo } from '../components/Seo'

const ProductDetailPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const { user } = useUser()
  const { market, nigeriaCheckout } = useMarket()
  const nigeriaMarket = market.code === 'NG'

  const [loadedProduct, setProduct] = useState(null)
  const product = nigeriaMarket && (loadedProduct?.marketCode !== 'NG' || loadedProduct.currency !== 'NGN') ? null : loadedProduct
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [wished, setWished] = useState(() => isWishlisted(id))
  const [activeTab, setActiveTab] = useState('description')
  const [selectedImage, setSelectedImage] = useState('')
  const [failedImages, setFailedImages] = useState([])
  const touchStart = useRef(null)
  const [selectedVariant, setSelectedVariant] = useState(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportDetail, setReportDetail] = useState('')
  const [reportSending, setReportSending] = useState(false)
  const [reportFeedback, setReportFeedback] = useState('')
  const [reviewReport, setReviewReport] = useState(null)
  const [reviewReportReason, setReviewReportReason] = useState('')
  const [reviewReportDetail, setReviewReportDetail] = useState('')
  const [reviewReportSending, setReviewReportSending] = useState(false)
  const [reviewReportFeedback, setReviewReportFeedback] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setReviews([])
    const fetchProduct = async () => {
      try {
        const { data } = await getProduct(id, nigeriaMarket ? 'NG' : undefined)
        if (!active) return
        setProduct(data)
        setSelectedImage('')
        setFailedImages([])
        setSelectedVariant(data.variants?.find(variant => variant.countInStock > 0) || data.variants?.[0] || null)
      } catch {
        if (active) setProduct(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchProduct()
    getReviews(id).then(({ data }) => {
      if (active) setReviews(data)
    }).catch(() => {})
    return () => { active = false }
  }, [id, nigeriaMarket])

  const isPreview = Boolean(product?.catalogueReferenceId)
  const availableStock = isPreview ? 0 : selectedVariant ? selectedVariant.countInStock : product?.countInStock

  const requireAccount = () => {
    if (!user) {
      navigate('/login', { state: { from: `/products/${id}` } })
      return false
    }
    return true
  }

  const openReport = () => {
    if (!requireAccount()) return
    setReportFeedback('')
    setReportOpen(true)
  }

  const submitReport = async (event) => {
    event.preventDefault()
    setReportSending(true)
    setReportFeedback('')
    try {
      const { data } = await reportListing(id, { reason: reportReason, detail: reportDetail.trim() })
      setReportFeedback(data.message)
      setReportReason('')
      setReportDetail('')
    } catch (error) {
      setReportFeedback(error.response?.data?.message || 'We could not submit this report.')
    } finally {
      setReportSending(false)
    }
  }

  const openReviewReport = (review) => {
    if (!requireAccount()) return
    setReviewReport(review)
    setReviewReportReason('')
    setReviewReportDetail('')
    setReviewReportFeedback('')
  }

  const submitReviewReport = async (event) => {
    event.preventDefault()
    if (!reviewReport) return
    setReviewReportSending(true)
    try {
      const { data } = await reportReview(reviewReport._id, {
        reason: reviewReportReason,
        detail: reviewReportDetail.trim()
      })
      setReviewReportFeedback(data.message)
      setReviewReportReason('')
      setReviewReportDetail('')
    } catch (error) {
      setReviewReportFeedback(error.response?.data?.message || 'We could not report this review.')
    } finally {
      setReviewReportSending(false)
    }
  }

  if (loading) return <><Navbar /><Loader /></>
  if (!product) {
    return (
      <div className='glory-page'>
        <Navbar />
        <main className='glory-product-not-found'>
          <Message type='error' text='Product not found' />
          <button type='button' onClick={() => navigate('/products')}>Return to the catalogue</button>
        </main>
        <Footer />
      </div>
    )
  }

  const { uploaded, references } = getProductDetailPhotos(product)
  const availablePhotos = photos => photos.map(photo => ({
    ...photo,
    src: photo.sources.find(src => !failedImages.includes(src)),
  })).filter(photo => photo.src)
  const uploadedPhotos = availablePhotos(uploaded)
  const gallery = uploadedPhotos.length ? uploadedPhotos : availablePhotos(references)
  const activePhoto = gallery.find(photo => photo.sources.includes(selectedImage)) || gallery[0]
  const activeImage = activePhoto?.src
  const referencePhoto = activePhoto?.reference
  const markImageFailed = event => {
    const src = event.currentTarget.getAttribute('src')
    setFailedImages(images => images.includes(src) ? images : [...images, src])
  }
  const startPhotoSwipe = event => {
    touchStart.current = gallery.length > 1 && event.touches.length === 1 ? event.touches[0] : null
  }
  const finishPhotoSwipe = event => {
    const start = touchStart.current
    touchStart.current = null
    if (!start || !event.changedTouches.length) return
    const end = event.changedTouches[0]
    const horizontal = end.clientX - start.clientX
    const vertical = end.clientY - start.clientY
    if (Math.abs(horizontal) < 45 || Math.abs(horizontal) < Math.abs(vertical) * 1.3) return
    const nextPhoto = gallery[gallery.indexOf(activePhoto) + (horizontal < 0 ? 1 : -1)]
    if (nextPhoto) setSelectedImage(nextPhoto.sources[0])
  }
  const purchaseUnavailable = product.marketCode === 'NG' && (!nigeriaCheckout || !product.seller || product.catalogueReferenceId || product.currency !== 'NGN')
  const displayPrice = selectedVariant?.price ?? product.price
  const hasReviews = Number(product.numReviews || reviews.length) > 0
  const sellerProfile = product.seller?.sellerProfile || {}
  const returnPolicyLabels = {
    returns_accepted: 'Returns accepted',
    final_sale: 'Final sale',
    contact_seller: 'See the listing’s return policy',
    not_specified: 'Return policy not specified'
  }

  return (
    <div className={'glory-page glory-product-page-v2' + (!purchaseUnavailable && availableStock > 0 ? ' has-purchase-actions' : '')}>
      <ProductSeo product={product} />
      <Navbar />

      <main className='glory-product-shell'>
        <nav className='glory-product-breadcrumbs' aria-label='Breadcrumb'>
          <button type='button' onClick={() => navigate('/')}>Home</button>
          <FiChevronRight size={13} aria-hidden='true' />
          <button type='button' onClick={() => navigate(`/products?category=${encodeURIComponent(product.category)}`)}>
            {product.category}
          </button>
          {product.productType && (
            <>
              <FiChevronRight size={13} aria-hidden='true' />
              <button
                type='button'
                onClick={() => navigate(`/products?category=${encodeURIComponent(product.category)}&productType=${encodeURIComponent(product.productType)}`)}
              >
                {product.productType}
              </button>
            </>
          )}
          <FiChevronRight size={13} aria-hidden='true' />
          <span>{product.name}</span>
        </nav>

        <section className='glory-product-stage'>
          <div className='glory-product-gallery'>
            <div
              id='glory-product-main-photo'
              className={`glory-product-primary-image${activeImage ? '' : ' is-without-photo'}${gallery.length > 1 ? ' is-swipeable' : ''}`}
              onTouchStart={startPhotoSwipe}
              onTouchEnd={finishPhotoSwipe}
              onTouchCancel={() => { touchStart.current = null }}
            >
              {activeImage ? <img
                key={activeImage}
                src={activeImage}
                alt={referencePhoto
                  ? (referencePhoto.illustration ? `${product.name}, AI illustration` : `${product.name}, ${referencePhoto.label || referencePhoto.description} reference photo`)
                  : product.name}
                width='900'
                height='900'
                fetchPriority='high'
                style={{
                  objectFit: 'contain',
                  background: getProductImageBackground(product),
                  filter: 'drop-shadow(0 14px 20px rgba(23, 21, 20, 0.12))'
                }}
                onError={markImageFailed}
              /> : <ProductPhotoPlaceholder />}
              <button
                type='button'
                className={`glory-product-wishlist ${wished ? 'is-active' : ''}`}
                onClick={() => setWished(toggleWishlist(id))}
                aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <FiHeart size={19} />
              </button>
            </div>

            {referencePhoto && (
              <p className='glory-product-reference-credit'>
                {referencePhoto.illustration ? (
                  <>AI illustration. Actual packaging may vary.</>
                ) : (
                  <>
                    Reference photo shown for the {referencePhoto.description} version. Actual packaging may vary.
                    {' Photo by '}<a href={referencePhoto.source}>{referencePhoto.credit}</a>
                    {' · '}<a href={referencePhoto.license}>CC BY-SA 3.0</a>{' · ' + (referencePhoto.modification || 'Background removed.')}
                  </>
                )}
              </p>
            )}

            {gallery.length > 0 && (
              <div className='glory-product-thumbnail-rail' role='group' aria-label='Product photos'>
                {gallery.map((photo, index) => {
                  const isActive = photo === activePhoto
                  const thumbnail = photo.thumbnail && !failedImages.includes(photo.thumbnail) ? photo.thumbnail : photo.src
                  return (
                    <button
                      key={photo.sources[0]}
                      type='button'
                      onClick={() => setSelectedImage(photo.sources[0])}
                      aria-label={photo.reference?.label ? `View ${photo.reference.label.toLowerCase()}` : `View product image ${index + 1}`}
                      aria-controls='glory-product-main-photo'
                      aria-pressed={isActive}
                    >
                      <img src={thumbnail} alt='' loading='lazy' width='96' height='96' onError={markImageFailed} />
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className='glory-product-purchase'>
            <button
              type='button'
              className='glory-product-brand'
              onClick={() => navigate(`/brands/${encodeURIComponent(product.brand)}`)}
            >
              {product.brand}
            </button>

            <h1>{product.name}</h1>

            <button type='button' className='glory-product-rating-summary' onClick={() => {
              setActiveTab('reviews')
              document.getElementById('product-reviews-tab')?.scrollIntoView({ block: 'center' })
            }}>
              <span aria-hidden='true'>
                {[1, 2, 3, 4, 5].map(star => (
                  <FiStar
                    key={star}
                    size={14}
                    fill={star <= Math.round(product.rating) ? 'currentColor' : 'none'}
                  />
                ))}
              </span>
              <small>
                {hasReviews
                  ? `${Number(product.rating || 0).toFixed(1)} from ${product.numReviews || reviews.length} review${(product.numReviews || reviews.length) === 1 ? '' : 's'}`
                  : 'Read reviews'}
              </small>
            </button>

            {displayPrice != null && <div className='glory-product-price'>
              <strong>{formatCurrency(displayPrice, product.currency)}</strong>
              {product.compareAtPrice > displayPrice && (
                <span>{formatCurrency(product.compareAtPrice, product.currency)}</span>
              )}
            </div>}

            <div className='glory-product-meta-line'>
              <span>{product.category}</span>
              <b className={availableStock > 0 ? 'is-available' : 'is-unavailable'}>
                {isPreview ? 'Catalogue preview' : availableStock > 0 ? `${availableStock} in stock` : 'Out of stock'}
              </b>
            </div>

            {isPreview ? <p>{product.price == null ? 'Catalogue reference only. Local pricing and stock are unavailable.' : 'For browsing while local stock is being confirmed. The price shown is indicative.'}</p> : (
            <div className='glory-listing-purchase-options' role='group' aria-label='Purchase options'>
              {product.variants?.length > 0 && (
                <fieldset className='glory-variant-picker-v2'>
                  <legend>Choose an option</legend>
                  <div>
                    {product.variants.map(variant => (
                      <button
                        key={variant._id}
                        type='button'
                        className={selectedVariant?._id === variant._id ? 'active' : ''}
                        aria-pressed={selectedVariant?._id === variant._id}
                        disabled={variant.countInStock === 0}
                        onClick={() => {
                          setSelectedVariant(variant)
                          if (variant.image) setSelectedImage(variant.image)
                        }}
                      >
                        {variant.name}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {purchaseUnavailable ? <p>{product.catalogueReferenceId ? 'Catalogue preview. Local stock is unavailable.' : 'Online purchasing is unavailable for this listing.'}</p> : <div className='glory-product-actions-v2 glory-listing-actions'>
                <button
                  type='button'
                  className='is-primary'
                  onClick={() => addToCart(productCartItem(product, selectedVariant))}
                  disabled={!(availableStock > 0)}
                >
                  <FiShoppingBag size={17} />
                  Add to cart
                </button>
              </div>}
            </div>
            )}

            <button className='glory-listing-report' type='button' onClick={openReport}>
              <FiFlag size={16} /> Report listing
            </button>

            {!isPreview && <div className='glory-product-confidence'>
              {[
                {
                  Icon: FiShield,
                  title: product.seller?.sellerProfile?.verificationStatus === 'verified'
                    ? 'Verified seller'
                    : 'Seller details pending',
                  text: product.seller?.sellerProfile?.verificationStatus === 'verified'
                    ? 'Identity, business details and account security were reviewed by Glory.'
                    : 'Glory has not verified this seller.',
                },
                {
                  Icon: FiShield,
                  title: product.listingEvidence?.status === 'reviewed' ? 'Documents checked' : 'Listing under review',
                  text: product.listingEvidence?.status === 'reviewed'
                    ? 'Source, packaging, label and compliance details were reviewed by Glory.'
                    : 'Glory has not marked the listing documents as reviewed.',
                },
                ...(product.listingEvidence?.brandAuthorisationStatus === 'authorised' ? [{
                  Icon: FiShield,
                  title: 'Brand authorised',
                  text: 'The seller relationship or authorisation evidence was checked by Glory.',
                }] : []),
              ].map(item => (
                <div key={item.title}>
                  <item.Icon size={18} aria-hidden='true' />
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.text}</small>
                  </span>
                </div>
              ))}
            </div>}
          </div>
        </section>

        <section className='glory-product-tabs-section'>
          <div className='glory-product-tabs' role='tablist' aria-label='Product information'>
            {['description', 'reviews'].map(tab => (
              <button
                key={tab}
                type='button'
                role='tab'
                id={'product-' + tab + '-tab'}
                aria-selected={activeTab === tab}
                className={activeTab === tab ? 'active' : ''}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'description' ? 'Product information' : `Reviews (${product.numReviews || reviews.length})`}
              </button>
            ))}
          </div>

          {activeTab === 'description' && (
            <div className='glory-product-information-v2' role='tabpanel'>
              <section>
                <span>01</span>
                <div>
                  <h2>Product details</h2>
                  <p>{product.description}</p>
                  {(product.size || product.sku || product.productType || product.countryOfOrigin || product.barcode) && (
                    <dl>
                      {product.productType && <><dt>Type</dt><dd>{product.productType}</dd></>}
                      {product.category === 'Jewellery' && product.jewelleryMaterials?.length > 0 && (
                        <><dt>Materials</dt><dd>{product.jewelleryMaterials.map(material => jewelleryMaterials[material]).filter(Boolean).join(', ')}</dd></>
                      )}
                      {product.size && <><dt>Size</dt><dd>{product.size}</dd></>}
                      {product.countryOfOrigin && <><dt>Made in</dt><dd>{product.countryOfOrigin}</dd></>}
                      {product.sku && <><dt>SKU</dt><dd>{product.sku}</dd></>}
                      {product.barcode && <><dt>Barcode</dt><dd>{product.barcode}</dd></>}
                    </dl>
                  )}
                </div>
              </section>

              {(product.keyBenefits || []).length > 0 && (
                <section>
                  <span>02</span>
                  <div>
                    <h2>Why you&apos;ll love it</h2>
                    <ul>
                      {product.keyBenefits.map(benefit => <li key={benefit}>{benefit}</li>)}
                    </ul>
                  </div>
                </section>
              )}

              {product.ingredients && (
                <section>
                  <span>03</span>
                  <div>
                    <h2>Ingredients</h2>
                    <p>{product.ingredients}</p>
                  </div>
                </section>
              )}

              {product.howToUse && (
                <section>
                  <span>04</span>
                  <div>
                    <h2>{product.category === 'Jewellery' ? 'Care instructions' : 'How to use'}</h2>
                    <p>{product.howToUse}</p>
                  </div>
                </section>
              )}

              {(sellerProfile.returnPolicy !== 'not_specified' || sellerProfile.returnPolicyDetail || sellerProfile.responseTimeCommitment !== 'not_specified') && (
                <section>
                  <span>05</span>
                  <div>
                    <h2>Seller commitments</h2>
                    <dl>
                      <dt>Returns</dt>
                      <dd>{returnPolicyLabels[sellerProfile.returnPolicy] || returnPolicyLabels.not_specified}</dd>
                    </dl>
                  </div>
                </section>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className='glory-reviews-layout' role='tabpanel'>
              <ProductReviewForm key={id + ':' + (user?._id || 'guest')} product={product} user={user} onWithdraw={reviewId => {
                setReviews(current => current.filter(review => review._id !== reviewId))
                getProduct(id, nigeriaMarket ? 'NG' : undefined).then(({ data }) => setProduct(current =>
                  current?._id === id ? { ...current, rating: data.rating, numReviews: data.numReviews } : current
                )).catch(() => {})
              }} />

              <div className='glory-review-list'>
                {reviews.length === 0 ? (
                  <div className='glory-review-empty'>
                    <strong>No reviews yet.</strong>
                    <span>Published ratings and reviews will appear here.</span>
                  </div>
                ) : reviews.map((review) => (
                  <article key={review._id}>
                    <header>
                      <div>
                        <strong>{review.reviewerName}</strong>
                        <small>
                          {new Date(review.createdAt).toLocaleDateString('en-GB', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </small>
                      </div>
                      <span aria-label={`${review.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map(star => (
                          <FiStar key={star} size={12} fill={star <= review.rating ? 'currentColor' : 'none'} />
                        ))}
                      </span>
                    </header>
                    {review.comment && <p>{review.comment}</p>}
                    <footer className='glory-review-card-footer'>
                      {review.verifiedPurchase || review.verifiedInteraction ? <span><FiShield size={13} /> {review.verifiedPurchase ? 'Verified purchase' : 'Verified interaction'}</span> : <span>Community review</span>}
                      <button type='button' onClick={() => openReviewReport(review)}><FiFlag size={13} /> Report review</button>
                    </footer>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {reportOpen && (
        <div className='glory-marketplace-modal-backdrop' role='presentation' onMouseDown={() => setReportOpen(false)}>
          <section className='glory-marketplace-modal' role='dialog' aria-modal='true' aria-labelledby='report-title' onMouseDown={event => event.stopPropagation()}>
            <button type='button' className='glory-marketplace-modal-close' onClick={() => setReportOpen(false)} aria-label='Close report form'>
              <FiX size={18} />
            </button>
            <span>Confidential report</span>
            <h2 id='report-title'>Tell Glory what looks wrong.</h2>
            <p>Reports are private. A report does not automatically remove a listing; Trust & Safety reviews the evidence first.</p>
            {reportFeedback && <Message type={reportFeedback.startsWith('Thanks') ? 'success' : 'error'} text={reportFeedback} />}
            <form onSubmit={submitReport}>
              <label htmlFor='listing-report-reason'>Reason</label>
              <select id='listing-report-reason' value={reportReason} onChange={event => setReportReason(event.target.value)} required>
                <option value=''>Choose a reason</option>
                <option value='counterfeit'>Suspected counterfeit</option>
                <option value='unsafe_product'>Unsafe or non-compliant product</option>
                <option value='misleading_listing'>Misleading listing</option>
                <option value='suspected_scam'>Suspected scam</option>
                <option value='prohibited_item'>Prohibited item</option>
                <option value='stolen_content'>Stolen images or content</option>
                <option value='other'>Other</option>
              </select>
              <label htmlFor='listing-report-detail'>What did you notice? {reportReason === 'other' ? '(required)' : '(optional)'}</label>
              <textarea id='listing-report-detail' value={reportDetail} onChange={event => setReportDetail(event.target.value)} minLength={reportReason === 'other' ? 10 : undefined} maxLength={1200} rows={4} required={reportReason === 'other'} />
              <button type='submit' disabled={reportSending || !reportReason}>
                <FiFlag size={16} />
                {reportSending ? 'Sending report...' : 'Send confidential report'}
              </button>
            </form>
          </section>
        </div>
      )}

      {reviewReport && (
        <div className='glory-marketplace-modal-backdrop' role='presentation' onMouseDown={() => setReviewReport(null)}>
          <section className='glory-marketplace-modal' role='dialog' aria-modal='true' aria-labelledby='review-report-title' onMouseDown={event => event.stopPropagation()}>
            <button type='button' className='glory-marketplace-modal-close' onClick={() => setReviewReport(null)} aria-label='Close review report form'>
              <FiX size={18} />
            </button>
            <span>Confidential review report</span>
            <h2 id='review-report-title'>Tell us why this review may be unreliable.</h2>
            <p>Reports do not remove reviews automatically. Glory applies the same evidence standard to positive and negative reviews.</p>
            {reviewReportFeedback && <Message type={reviewReportFeedback.startsWith('Thanks') ? 'success' : 'error'} text={reviewReportFeedback} />}
            <form onSubmit={submitReviewReport}>
              <label htmlFor='review-report-reason'>Reason</label>
              <select id='review-report-reason' value={reviewReportReason} onChange={event => setReviewReportReason(event.target.value)} required>
                <option value=''>Choose a reason</option>
                <option value='suspected_fake'>Suspected fake review</option>
                <option value='conflict_of_interest'>Conflict of interest</option>
                <option value='abusive'>Abusive content</option>
                <option value='personal_information'>Personal information</option>
                <option value='irrelevant'>Not about this interaction</option>
                <option value='other'>Other</option>
              </select>
              <label htmlFor='review-report-detail'>Details {reviewReportReason === 'other' ? '(required)' : '(optional)'}</label>
              <textarea id='review-report-detail' value={reviewReportDetail} onChange={event => setReviewReportDetail(event.target.value)} minLength={reviewReportReason === 'other' ? 10 : undefined} maxLength={1000} rows={4} required={reviewReportReason === 'other'} />
              <button type='submit' disabled={reviewReportSending || !reviewReportReason}>
                <FiFlag size={16} />
                {reviewReportSending ? 'Sending report...' : 'Send confidential report'}
              </button>
            </form>
          </section>
        </div>
      )}

      <Footer />
    </div>
  )
}

export default ProductDetailPage
