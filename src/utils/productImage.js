export const PRODUCT_IMAGE_BACKGROUNDS = {
  white: '#ffffff',
  black: '#171514',
  berry: '#7f2447'
}

const referencePhotos = {
  '6a1aec0cfab7706bebb46e1e': {
    name: 'Gentle Foaming Cleanser',
    brand: 'Neutrogena',
    image: '/images/products/neutrogena-ultra-gentle-foaming-cleanser.webp',
    description: 'Ultra Gentle Daily Cleanser, Foaming Formula, 12 fl oz',
    source: 'https://world.openbeautyfacts.org/product/0070501872956',
    credit: 'openfoodfacts-contributors via Open Beauty Facts',
    license: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  '6a1aec0cfab7706bebb46e20': {
    name: 'Deep Moisture Hair Mask',
    brand: 'Shea Moisture',
    image: '/images/products/shea-moisture-raw-shea-deep-treatment-masque.webp',
    description: 'Raw Shea Butter Deep Treatment Masque, 326 ml',
    source: 'https://world.openbeautyfacts.org/product/7643022211660',
    credit: 'openfoodfacts-contributors via Open Beauty Facts',
    license: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  '6a1aec0cfab7706bebb46e22': {
    name: 'Curl Defining Cream',
    brand: 'Cantu',
    image: '/images/products/cantu-coconut-curling-cream.webp',
    description: 'Shea Butter Coconut Curling Cream, 12 oz',
    source: 'https://world.openbeautyfacts.org/product/0817513010033',
    credit: 'smoothie-app via Open Beauty Facts',
    license: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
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
    label: 'Front of package',
    description: 'Calm & Clearing, 18 fl oz',
    source: 'https://world.openbeautyfacts.org/product/0764302026051',
    credit: 'smoothie-app via Open Beauty Facts',
    license: 'https://creativecommons.org/licenses/by-sa/3.0/',
    additionalPhotos: [
      {
        image: '/images/products/shea-moisture-african-black-soap-back.webp',
        label: 'Back label and ingredients',
        modification: 'Resized.',
      },
    ],
  },
}

// These illustrations belong to the seeded listings with these exact names and brands.
const catalogueIllustrations = {
  '6a1aec0cfab7706bebb46e19': ['Vitamin C Brightening Serum', 'Nuban Skin', 'vitamin-c-brightening-serum'],
  '6a1aec0cfab7706bebb46e21': ['Jamaican Black Castor Oil', 'Tropic Isle', 'jamaican-black-castor-oil'],
  '6a1aec0cfab7706bebb46e23': ['Gloss Bomb Lip Gloss', 'Fenty Beauty', 'gloss-bomb-lip-gloss'],
  '6a1aec0cfab7706bebb46e24': ['Full Coverage Foundation', 'Black Opal', 'full-coverage-foundation'],
  '6a1aec0cfab7706bebb46e25': ['Matte Liquid Lipstick', 'Zaron', 'matte-liquid-lipstick'],
  '6a1aec0cfab7706bebb46e26': ['Highlighter Palette', 'House of Tara', 'highlighter-palette'],
  '6a1aec0cfab7706bebb46e27': ['Shea Butter Body Cream', 'Nubian Heritage', 'shea-butter-body-cream'],
  '6a1aec0cfab7706bebb46e28': ['Turmeric Glow Body Scrub', 'Nativechild', 'turmeric-body-scrub'],
  '6a1aec0cfab7706bebb46e29': ['Collagen Body Lotion', 'Bio-Oil', 'collagen-body-lotion'],
  '6a1aec0cfab7706bebb46e33': ['Vitamin C Shower Gel', 'TBS', 'vitamin-c-shower-gel'],
  '6a1aec0cfab7706bebb46e34': ['Gua Sha & Jade Roller Set', 'Mount Lai', 'mount-lai-jade-set'],
  '6a1aec0cfab7706bebb46e35': ['Makeup Brush Set 12pcs', 'Sigma Beauty', 'sigma-brush-set'],
  '6a1aec0cfab7706bebb46e2e': ['Oud & Rose Perfume', 'Rasasi', 'oud-rose-perfume'],
  '6a1aec0cfab7706bebb46e2f': ['Floral Body Mist', 'Victoria\'s Secret', 'floral-body-mist'],
  '6a1aec0cfab7706bebb46e1d': ['Kojic Acid Dark Spot Corrector', 'Tonique', 'kojic-acid-spot-corrector'],
  '6a1aec0cfab7706bebb46e2b': ['Nail Growth Serum', 'Sally Hansen', 'nail-growth-serum'],
  '6a1aec0cfab7706bebb46e2a': ['Gel Nail Polish Set', 'OPI', 'gel-nail-polish-set'],
  '6a1aec0cfab7706bebb46e2c': ['3D Mink Lashes', 'Lash Luxe', 'mink-lashes'],
  '6a1aec0cfab7706bebb46e2d': ['Magnetic Lashes Kit', 'Ardell', 'magnetic-lash-kit'],
  '6a1aec0cfab7706bebb46e1c': ['Hyaluronic Acid Moisturiser', 'CeraVe', 'hyaluronic-acid-moisturiser'],
  '6a1aec0cfab7706bebb46e1b': ['SPF 50 Daily Sunscreen', 'Dr. Sheth\'s', 'spf50-daily-sunscreen'],
  '6a1aec0cfab7706bebb46e1a': ['Rosehip Glow Face Oil', 'Zaron', 'rosehip-face-oil'],
}

export const getProductReferenceImage = (product) => {
  const referenceId = product?.catalogueReferenceId || product?._id
  const reference = referencePhotos[referenceId]
  if (reference && reference.name === product.name && reference.brand === product.brand) return reference

  const illustration = catalogueIllustrations[referenceId]
  if (!illustration) return null
  const [name, brand, filename] = illustration
  if (name !== product.name || brand !== product.brand) return null
  return { image: `/images/products/illustrations/${filename}.webp`, illustration: true }
}

const isProcessedImageAvailable = (product) => {
  const processing = product?.imageProcessing
  return Boolean(
    processing?.processedImageUrl
    && processing?.processingStatus !== 'failed'
    && processing?.processingStatus !== 'not_requested'
  )
}

export const getProductImageUrl = (product, size = 'card') => {
  const processing = product?.imageProcessing
  if (processing?.useProcessedImage === false || !isProcessedImageAvailable(product)) {
    return getProductOriginalImageUrl(product) || getProductReferenceImage(product)?.image || ''
  }

  if (size === 'thumbnail') return processing.thumbnailImageUrl || processing.processedImageUrl
  if (size === 'detail') return processing.processedImageUrl || processing.highResolutionImageUrl
  if (size === 'highResolution') return processing.highResolutionImageUrl || processing.processedImageUrl
  return processing.cardImageUrl || processing.processedImageUrl
}

export const getGalleryImageUrl = (product, originalImageUrl, size) => {
  const imageProcessing = product.galleryImageProcessing?.find(photo => photo.originalImageUrl === originalImageUrl)
  return getProductImageUrl({ image: originalImageUrl, imageProcessing }, size)
}

export const getProductCardImageUrls = (product) => {
  const processing = product?.imageProcessing
  const cutouts = isProcessedImageAvailable(product) ? [processing.cardImageUrl, processing.processedImageUrl] : []
  const photos = [
    ...cutouts,
    product?.image,
    ...(product?.images || []).flatMap(src => [getGalleryImageUrl(product, src, 'card'), src]),
    ...(product?.variants || []).map(variant => variant.image),
    getProductReferenceImage(product)?.image,
  ]
  return [...new Set(photos.filter(Boolean))]
}

export const getProductCardImageUrl = (product) => getProductCardImageUrls(product)[0] || ''

export const getProductOriginalImageUrl = (product) => (
  product?.imageProcessing?.originalImageUrl || product?.image || product?.images?.[0]
  || product?.variants?.find(variant => variant.image)?.image || ''
)

export const getProductDetailPhotos = (product) => {
  const reference = getProductReferenceImage(product)
  const unique = urls => [...new Set(urls.filter(Boolean))]
  const primarySources = unique([
    getProductImageUrl(product, 'detail'),
    getProductOriginalImageUrl(product),
    product.image,
  ]).filter(url => url !== reference?.image)
  const additionalSources = unique([
    ...(product.images || []),
    ...(product.variants || []).map(variant => variant.image),
  ]).filter(url => !primarySources.includes(url))
  const uploaded = additionalSources.map(src => ({
    sources: unique([getGalleryImageUrl(product, src, 'detail'), src]),
    thumbnail: getGalleryImageUrl(product, src, 'thumbnail'),
  }))
  if (primarySources.length) {
    uploaded.unshift({ sources: primarySources, thumbnail: getProductImageUrl(product, 'thumbnail') })
  }

  const references = reference
    ? [reference, ...(reference.additionalPhotos || []).map(photo => ({ ...reference, ...photo }))]
      .map(photo => ({ sources: [photo.image], reference: photo }))
    : []

  return { uploaded, references }
}

export const getProductImageBackground = (product) => (
  PRODUCT_IMAGE_BACKGROUNDS[product?.imageProcessing?.presentationBackground] || PRODUCT_IMAGE_BACKGROUNDS.white
)
