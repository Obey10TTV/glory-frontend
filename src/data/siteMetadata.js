import { infoPages } from './infoPages.js'
import { ACTIVE_MARKETS, NIGERIA_MARKET } from './markets.js'
import { getProductCardImageUrl } from '../utils/productImage.js'

export const siteOrigin = 'https://glory-ca.vercel.app'
export const shareImage = '/images/glory-social.jpg'
const page = (title, description, extra = {}) => ({ title: `${title} | Glory`, description, ...extra })
const privatePage = (title, description) => page(title, description, { robots: 'noindex,nofollow' })
const homePage = (market) => page(`Glory ${market.name} · Independent Beauty Marketplace`,
  `Discover beauty products and independent sellers in ${market.name}, with prices in ${market.currency}.`)

export const nigeriaHomeMetadata = homePage(NIGERIA_MARKET)

export const sitePages = {
  ...Object.fromEntries(Object.entries(infoPages).map(([slug, content]) => [
    '/' + slug, page(content.title.replace(/\.$/, ''), content.intro)
  ])),
  '/': page('Independent Beauty Marketplace', 'Discover beauty products and independent sellers across Glory’s local marketplaces.'),
  ...Object.fromEntries(Object.values(ACTIVE_MARKETS).map(market => ['/' + market.slug, homePage(market)])),
  '/fragrance': page('Fragrance designers', 'Explore fragrance houses and shop their perfumes and body mists on Glory.'),
  '/haircare-nearby': page('Haircare near you', 'Find Glory partner salons and haircare stores in your city.'),
  '/products': page('Shop Beauty', 'Shop skincare, makeup, haircare, fragrance and beauty essentials from reviewed independent sellers.'),
  '/storefront/enore': privatePage('Enore storefront preview', 'Explore a sample Glory storefront.'),
  '/brands-coming-soon': privatePage('Storefront Coming Soon', 'Discover more Glory storefronts as they open.'),
  '/brands': page('Shop Brands', 'Discover independent beauty brands and visit their Glory storefronts.'),
  '/about': page('About Glory', 'Meet Glory, a beauty marketplace for independent sellers and shoppers.'),
  '/community': page('Community', 'Discover independent beauty brands, save products you love, and share your ideas with the Glory team.', {
    image: '/images/editorial/community-beauty-table.webp'
  }),
  '/advertise': page('Advertise on Glory', 'Compare sponsored placements on the homepage, Shop Brands and Fragrance designers.'),
  '/seller-pricing': page('Seller Plans and Pricing', 'Compare Glory seller plans, activation fees and paid visibility options.'),
  '/sell-on-glory': privatePage('Sell on Glory', 'Start a seller account or build your Glory storefront.'),
  '/wishlist': privatePage('Your Wishlist', 'Return to the beauty products you saved on Glory.'),
  '/login': privatePage('Sign In', 'Securely sign in to your Glory account.'),
  '/register': privatePage('Create an Account', 'Join Glory to shop beauty or start a verified seller profile.'),
  '/welcome': privatePage('Welcome to Glory', 'Continue after confirming your Glory account.'),
  '/order-confirmation': privatePage('Order Confirmation', 'View the payment confirmation for your Glory order.'),
  '/account': privatePage('Your Account', 'Manage your Glory account.'),
  '/admin': privatePage('Admin Dashboard', 'Manage Glory marketplace operations.'),
  '/admin/access': privatePage('Admin Access', 'Manage administrative roles for Glory.'),
  '/admin/regional-operations': privatePage('Regional Operations', 'Manage your assigned Glory marketplace.'),
  '/ng': privatePage('Glory Nigeria', 'The Nigeria marketplace is in preparation.'),
  '/coming-soon/nigeria': privatePage('Glory Nigeria', 'The Nigeria marketplace is in preparation.'),
  '/admin/verification': privatePage('Verification Workspace', 'Access verification records for assigned Glory marketplaces.'),
  '/seller': privatePage('Seller Dashboard', 'Manage your products, storefront and promotions.'),
  '/seller/setup': privatePage('Seller Setup', 'Start selling from your existing Glory account.'),
  '/seller/onboarding': privatePage('Seller Onboarding', 'Complete seller verification for your Glory account.'),
  '/seller/storefront-builder': privatePage('Storefront Builder', 'Create and preview your Glory storefront.'),
  '/cart': privatePage('Your Cart', 'Review your saved purchases.'),
  '/checkout': privatePage('Checkout', 'Review your purchase details.'),
  '/payment/verify': privatePage('Payment Status', 'Review the status of a Glory payment.'),
  '/forgot-password': privatePage('Forgot Password', 'Request a password reset link.'),
  '/reset-password': privatePage('Reset Password', 'Choose a new password for your Glory account.')
}

export const missingPage = privatePage('Page not found', 'This Glory page may have moved. Browse the beauty catalogue or return home.')

export function routeMetadata(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (Object.prototype.hasOwnProperty.call(sitePages, path)) return sitePages[path]
  if (/^\/products\/[^/]+$/.test(path)) return page('Beauty Product', sitePages['/products'].description, { type: 'product' })
  if (/^\/brands\/[^/]+$/.test(path)) return page('Shop by Brand', sitePages['/products'].description)
  if (/^\/storefront\/[^/]+$/.test(path)) return page('Seller Storefront', 'Browse an independent seller’s products on Glory.')
  if (/^\/coming-soon\/[^/]+$/.test(path)) return privatePage('Coming Soon', 'See where Glory plans to open next.')
  return missingPage
}

export const productMetadata = product => page(`${product.name}${product.brand ? ` by ${product.brand}` : ''}`,
  String(product.description || sitePages['/products'].description).slice(0, 155),
  { image: getProductCardImageUrl(product) || shareImage, type: 'product' })

export const storefrontMetadata = name => page(name, `Browse beauty products from ${name} on Glory.`)

export function canonicalFor(pathname, search = '', origin = siteOrigin) {
  const url = new URL(pathname, origin)
  const market = new URLSearchParams(search).get('market')
  if (pathname.startsWith('/storefront/') && (market === 'NG' || Object.prototype.hasOwnProperty.call(ACTIVE_MARKETS, market))) url.searchParams.set('market', market)
  return url.href
}

export function shareUrl(path, origin = siteOrigin) {
  try {
    const url = new URL(path || shareImage, origin)
    if (url.origin === origin || url.protocol === 'https:') return url.href
  } catch {
    // Use the standard share image when a listing has no usable photo.
  }
  return new URL(shareImage, origin).href
}
