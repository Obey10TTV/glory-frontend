export const PRODUCT_IMAGE_BACKGROUNDS = {
  white: '#ffffff',
  black: '#171514',
  berry: '#7f2447'
}

const referencePhotos = {
  '6a1aec0cfab7706bebb46e1f': {
    name: 'Rosemary Mint Hair Growth Oil',
    brand: 'Mielle',
    image: '/images/products/mielle-rosemary-mint-oil.webp',
    description: 'Rosemary Mint Scalp & Hair Strengthening Oil, 59 ml',
    source: 'https://world.openbeautyfacts.org/product/0850001265461',
    credit: 'ourcmcc via Open Beauty Facts',
    license: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  '6a1aec0cfab7706bebb46e32': {
    name: 'African Black Soap Body Wash',
    brand: 'Shea Moisture',
    image: '/images/products/shea-moisture-african-black-soap.webp',
    description: 'Calm & Clearing, 18 fl oz',
    source: 'https://world.openbeautyfacts.org/product/0764302026051',
    credit: 'smoothie-app via Open Beauty Facts',
    license: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
}

export const getReferenceProductPhoto = (product) => {
  const reference = referencePhotos[product?._id]
  if (reference && reference.name === product.name && reference.brand === product.brand) return reference
  return null
}

const isProcessedImageAvailable = (product) => {
  const processing = product?.imageProcessing
  return Boolean(
    processing?.useProcessedImage !== false
    && processing?.processedImageUrl
    && processing?.processingStatus !== 'failed'
    && processing?.processingStatus !== 'not_requested'
  )
}

export const getProductImageUrl = (product, size = 'card') => {
  const processing = product?.imageProcessing
  if (!isProcessedImageAvailable(product)) {
    return getProductOriginalImageUrl(product) || getReferenceProductPhoto(product)?.image || ''
  }

  if (size === 'thumbnail') return processing.thumbnailImageUrl || processing.processedImageUrl
  if (size === 'detail') return processing.processedImageUrl || processing.highResolutionImageUrl
  if (size === 'highResolution') return processing.highResolutionImageUrl || processing.processedImageUrl
  return processing.cardImageUrl || processing.processedImageUrl
}

export const getProductCardImageUrls = (product) => {
  const processing = product?.imageProcessing
  const cutouts = isProcessedImageAvailable(product) ? [processing.cardImageUrl, processing.processedImageUrl] : []
  const photos = [
    ...cutouts,
    product?.image,
    ...(product?.images || []),
    ...(product?.variants || []).map(variant => variant.image),
    getReferenceProductPhoto(product)?.image,
  ]
  return [...new Set(photos.filter(Boolean))]
}

export const getProductCardImageUrl = (product) => getProductCardImageUrls(product)[0] || ''

export const getProductOriginalImageUrl = (product) => (
  product?.imageProcessing?.originalImageUrl || product?.image || product?.images?.[0]
  || product?.variants?.find(variant => variant.image)?.image || ''
)

export const getProductImageBackground = (product) => (
  PRODUCT_IMAGE_BACKGROUNDS[product?.imageProcessing?.presentationBackground] || PRODUCT_IMAGE_BACKGROUNDS.white
)
