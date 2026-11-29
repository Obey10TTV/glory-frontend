export const sellerStorefrontPath = (listing, fallbackMarket) => {
  const sellerId = listing.seller?._id || listing.seller
  if (typeof sellerId !== 'string') return `/products/${listing._id}`
  const market = listing.marketCode || fallbackMarket || 'GB'
  return `/storefront/${encodeURIComponent(sellerId)}?market=${encodeURIComponent(market)}`
}
