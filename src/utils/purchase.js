import { getProductCardImageUrl, getProductReferenceImage } from './productImage'

export const checkoutPath = (id, variantId) => {
  const params = new URLSearchParams({ product: id })
  if (variantId) params.set('variant', variantId)
  return `/checkout?${params}`
}

export const productCartItem = (product, variant) => {
  const image = variant?.image || getProductCardImageUrl(product)
  const reference = getProductReferenceImage(product)
  return {
    _id: product._id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    currency: product.currency,
    price: variant?.price ?? product.price,
    countInStock: variant?.countInStock ?? product.countInStock,
    variantId: variant?._id,
    variantName: variant?.name,
    image,
    imageLabel: image && image === reference?.image
      ? (reference.illustration ? 'AI illustration' : 'Reference photo')
      : undefined,
    quantity: 1,
  }
}

export function orderSubtotals(items) {
  const totals = new Map()
  for (const item of items) {
    const currency = item.currency || 'GBP'
    const amount = Math.round(item.price * 100) * item.quantity
    totals.set(currency, (totals.get(currency) || 0) + amount)
  }
  return totals
}
