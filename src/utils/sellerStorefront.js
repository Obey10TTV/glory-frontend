export const storefrontSections = { picks: 'Featured products', story: 'Our story', products: 'All products' }

export const storefrontThemes = [
  { value: 'gold', label: 'Gold' },
  { value: 'black', label: 'Black' },
  { value: 'white', label: 'White' },
  { value: 'cream', label: 'Cream' },
  { value: 'sage', label: 'Sage' },
  { value: 'rose', label: 'Soft rose' },
  { value: 'ivory', label: 'Warm ivory' },
  { value: 'plum', label: 'Deep plum' },
]

export const storefrontThemeClass = (value) => `theme-${storefrontThemes.some(theme => theme.value === value) ? value : 'rose'}`

export const activeStorefront = (profile, market, now = Date.now()) =>
  profile?.storefrontMarket === market && Date.parse(profile.storefrontExpiresAt) > now

export const sellerStorefrontPath = (listing, fallbackMarket) => {
  const sellerId = listing.seller?._id || listing.seller
  if (typeof sellerId !== 'string') return `/products/${listing._id}`
  const market = listing.marketCode || fallbackMarket || 'GB'
  if (listing.seller?.sellerProfile && !activeStorefront(listing.seller.sellerProfile, market)) return '/products/' + listing._id
  return `/storefront/${encodeURIComponent(sellerId)}?market=${encodeURIComponent(market)}`
}

export const sectionStyle = (store, key) =>
  'layout-' + (store.layouts?.[key] || 'classic') + ' motion-' + (store.motion?.[key] || 'none')
