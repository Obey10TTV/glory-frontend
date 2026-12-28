const path = require('node:path')
const { expect, test } = require('@playwright/test')

const seller = {
  _id: 'marketplace-seller',
  name: 'Ava Seller',
  email: 'seller@example.com',
  isSeller: true,
  isAdmin: false,
  isEmailVerified: true,
  twoFactorEnabled: true,
  sellerProfile: {
    brandName: 'Ava Beauty',
    storeName: 'Ava Beauty',
    businessEmail: 'seller@example.com',
    phone: '+44 7700 900000',
    city: 'London',
    province: 'Greater London',
    country: 'United Kingdom',
    verificationStatus: 'verified',
    activationStatus: 'paid',
    identityVerification: { provider: 'stripe_identity', status: 'verified' },
    membershipPlanCode: 'starter',
    membershipStatus: 'active',
  },
}

const customer = {
  _id: 'marketplace-customer',
  name: 'Buyer Example',
  email: 'buyer@example.com',
  isSeller: false,
  isAdmin: false,
  isEmailVerified: true,
  twoFactorEnabled: false,
}

const sellerAccessStatus = {
  activation: { required: false, feeMinor: 4900, currency: 'GBP', status: 'paid' },
  membership: { planCode: 'starter', status: 'active', activeListingLimit: 5, promotionDiscountBps: 0 },
  sellerPlans: [
    { code: 'starter', label: 'Starter', description: 'Start a verified catalogue.', feeMinor: 0, currency: 'GBP', interval: null, activeListingLimit: 5, promotionDiscountBps: 0, features: ['Up to 5 active listings', 'Verified-interaction reviews'] },
    { code: 'studio', label: 'Studio', description: 'For growing beauty businesses.', feeMinor: 5900, currency: 'GBP', interval: 'month', activeListingLimit: 50, promotionDiscountBps: 1000, features: ['Up to 50 active listings', '10% off paid visibility'] },
    { code: 'scale', label: 'Scale', description: 'For established catalogues.', feeMinor: 14900, currency: 'GBP', interval: 'month', activeListingLimit: 200, promotionDiscountBps: 2000, features: ['Up to 200 active listings', '20% off paid visibility'] },
    { code: 'partner', label: 'Brand Partner', description: 'For high-volume brands.', feeMinor: 39900, currency: 'GBP', interval: 'month', activeListingLimit: 750, promotionDiscountBps: 2500, features: ['Up to 750 active listings', '25% off paid visibility'] },
  ],
  marketplaceMode: 'classified',
  directCheckoutEnabled: false,
}

const approvedListing = {
  _id: 'approved-listing',
  name: 'Barrier Repair Serum',
  brand: 'Ava Beauty',
  category: 'Skincare',
  productType: 'Serum',
  image: '/images/products/illustrations/vitamin-c-brightening-serum.webp',
  marketCode: 'GB',
  price: 24,
  countInStock: 8,
  approvalStatus: 'approved',
}

const homepagePromotionPlan = {
  code: 'homepage_spotlight_7',
  placement: 'homepage_featured',
  label: 'Homepage Spotlight',
  description: 'A clearly labelled sponsored placement.',
  feeMinor: 8900,
  currency: 'GBP',
  durationDays: 7,
}

const installApiMocks = async (page, profile, campaigns) => {
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname
    let body = {}
    if (pathname.endsWith('/users/csrf')) body = { csrfToken: 'marketplace-test-token' }
    if (pathname.endsWith('/users/profile')) body = profile
    if (pathname.endsWith('/marketplace/seller/status') || pathname.endsWith('/stripe/seller/status')) body = { ...sellerAccessStatus, promotionPlans: [homepagePromotionPlan] }
    if (pathname.endsWith('/stripe/seller/identity/status')) body = { provider: 'stripe_identity', status: 'verified' }
    if (pathname.endsWith('/stripe/status')) body = { enabled: true, currency: 'GBP', marketplaceMode: 'classified', directCheckoutEnabled: false }
    if (pathname.endsWith('/products/mine')) body = [approvedListing]
    if (pathname.endsWith('/products')) body = [approvedListing]
    if (pathname.endsWith('/promotions/plans')) body = { items: [homepagePromotionPlan] }
    if (pathname.endsWith('/promotions/mine') || pathname.endsWith('/conversations')) body = []
    if (pathname.includes('/promotions/storefront/')) body = {
      store: {
        name: 'Ava Beauty', marketCode: 'GB',
        promotion: { placement: 'homepage_hero', mediaType: 'image', mediaUrl: '/images/home/uk-ritual-hero.webp', featuredProductId: approvedListing._id }
      },
      items: [approvedListing], pagination: { page: 1, total: 1, pages: 1 }
    }
    if (pathname.endsWith('/promotions/homepage')) body = {
      items: campaigns || [{ id: 'homepage-promotion', placement: 'homepage_featured', label: 'Sponsored', listing: approvedListing }],
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    })
  })
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('gloryCookieConsent', JSON.stringify({
      essential: true,
      analytics: false,
      marketing: false,
    }))
  })
})

test('seller can select every plan card and checkout receives the selected plan', async ({ page }) => {
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), seller)
  await installApiMocks(page, seller)
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: { ...sellerAccessStatus, billingEnabled: true } }))
  let selectedPlan
  await page.route('**/api/stripe/seller/subscription', route => {
    selectedPlan = route.request().postDataJSON().planCode
    return route.fulfill({ status: 503, json: { message: 'Test billing unavailable' } })
  })
  await page.goto('/seller?section=plans')
  for (const name of ['Studio', 'Scale', 'Brand Partner', 'Starter', 'Studio']) {
    await page.getByRole('heading', { name, exact: true }).click()
    await expect(page.getByRole('radio', { name, exact: true })).toBeChecked()
  }
  await page.getByRole('button', { name: 'Continue with Studio' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Test billing unavailable' })).toBeVisible()
  expect(selectedPlan).toBe('studio')
})

test('seller previews and saves a storefront banner and submits an ad replacement', async ({ page }) => {
  const image = approvedListing.image
  const photo = { name: 'banner.png', mimeType: 'image/png', buffer: Buffer.from('demo fixture') }
  const media = { url: image, mediaType: 'image', receipt: 'demo-receipt' }
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), seller)
  await installApiMocks(page, seller)
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: {
    ...sellerAccessStatus, storefrontImageEnabled: true, promotionPlans: [homepagePromotionPlan],
  } }))
  await page.route('**/api/upload/seller-banner/*', route => route.fulfill({ json: media }))
  await page.route('**/api/users/seller-profile', async route => {
    expect(route.request().postDataJSON().storefrontImage).toEqual(media)
    await route.fulfill({ json: { ...seller, sellerProfile: { ...seller.sellerProfile, storefrontImageUrl: image } } })
  })
  await page.goto('/seller/storefront-builder')
  await page.getByLabel('Upload banner image').setInputFiles(photo)
  await expect(page.getByRole('img', { name: 'Storefront banner preview' })).toHaveJSProperty('complete', true)
  await page.getByRole('button', { name: 'Save storefront' }).click()
  await expect(page.getByText('Storefront saved. Public directory listing is off.')).toBeVisible()

  await page.route('**/api/promotions/mine', route => route.fulfill({ json: [{
    _id: 'paid-example', listing: approvedListing, planCode: homepagePromotionPlan.code,
    label: homepagePromotionPlan.label, placement: homepagePromotionPlan.placement,
    status: 'active', endsAt: new Date(Date.now() + 86400000).toISOString(), creativeType: 'listing',
  }] }))
  let replacement
  await page.route('**/api/promotions/paid-example/creative', route => {
    replacement = route.request().postDataJSON()
    return route.fulfill({ json: { message: 'Submitted' } })
  })
  await page.goto('/seller?section=advertising')
  await page.getByLabel('Replace campaign creative').setInputFiles(photo, { timeout: 12000 })
  await expect(page.getByRole('img', { name: 'Campaign image preview' })).toBeVisible()
  await page.getByRole('checkbox', { name: /I have permission/ }).check()
  await page.getByRole('button', { name: 'Submit replacement' }).click()
  await expect(page.getByText(/Replacement in review/)).toBeVisible()
  expect(replacement).toEqual({ ...media, safetyDeclaration: true })
})

test('business evidence groups uploads and shows a typed National Insurance field for individual UK sellers', async ({ page }) => {
  const profile = { ...seller, sellerProfile: {
    ...seller.sellerProfile, marketCode: 'GB', businessType: 'sole_trader', verificationStatus: 'incomplete',
  } }
  await page.addInitScript(data => localStorage.setItem('gloryUser', JSON.stringify(data)), profile)
  await installApiMocks(page, profile)
  await page.route('**/api/users/seller/uk-tax-number', async route => {
    if (route.request().method() === 'PUT') {
      expect(route.request().postDataJSON().nationalInsuranceNumber).toBe('AB123456C')
      return route.fulfill({ json: { enabled: true, saved: true } })
    }
    return route.fulfill({ json: { enabled: true, saved: false } })
  })
  await page.goto('/seller/onboarding')
  await expect(page.getByLabel('Business evidence document kind')).toBeVisible()
  await page.locator('summary').filter({ hasText: 'Proof of operating address' }).click()
  await expect(page.getByLabel('Business evidence document kind')).toBeHidden()
  await expect(page.getByLabel('Proof of operating address document kind')).toBeVisible()
  await page.locator('summary').filter({ hasText: 'National Insurance number' }).click()
  const number = page.getByLabel('National Insurance number')
  await expect(number).toBeEnabled()
  await expect(number).toHaveAttribute('type', 'password')
  await number.fill('AB123456C')
  await page.getByRole('button', { name: 'Save number' }).click()
  await expect(page.getByText('National Insurance number saved securely.')).toBeVisible()
  await expect(number).toHaveValue('')
})

test('registration discloses the activation fee and payment unlocks the first listing', async ({ page }) => {
  await installApiMocks(page, seller)
  await page.route('**/api/marketplace/config?**', route => route.fulfill({ json: {
    marketCode: 'GB', sellerActivationRequired: true, sellerActivationFeeMinor: 5000
  } }))
  await page.goto('/register?type=seller')
  await expect(page.getByText('Creating a seller account is free. Pay a one-time activation fee of £50.00 after verification, before your first product upload.')).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('button', { name: 'Create Account' })).toBeVisible()

  let activated = false
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), seller)
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: {
    ...sellerAccessStatus, activation: { required: true, paymentAvailable: true, status: activated ? 'paid' : 'unpaid', feePence: 5000, currency: 'GBP' },
    promotionPlans: [homepagePromotionPlan]
  } }))
  await page.route('**/api/stripe/seller/activation', route => route.fulfill({ json: { url: '/seller?activation=success&session_id=cs_test' } }))
  await page.route('**/api/stripe/seller/activation/verify/cs_test', route => {
    activated = true
    return route.fulfill({ json: { paymentStatus: 'paid', activationStatus: 'paid' } })
  })
  await page.goto('/seller')
  await expect(page.getByRole('heading', { name: 'Seller Dashboard' })).toBeVisible({ timeout: 20000 })
  await expect(page.getByRole('button', { name: 'Add Listing' })).toBeDisabled()
  await page.getByRole('button', { name: 'Pay £50.00 and activate selling' }).click({ timeout: 20000 })
  await expect(page.getByText('Seller activation confirmed. You can now upload products.')).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('button', { name: 'Add Listing' })).toBeEnabled()
})

test('seller sees growth plans without a conversation archive', async ({ page }) => {
  await page.addInitScript((profile) => {
    localStorage.setItem('gloryUser', JSON.stringify(profile))
  }, seller)
  await installApiMocks(page, seller)
  await page.route('**/api/products/mine', route => route.fulfill({ json: [] }))
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: {
    ...sellerAccessStatus,
    promotionPlans: [
      homepagePromotionPlan,
      { ...homepagePromotionPlan, code: 'homepage_hero_7', placement: 'homepage_hero', label: 'Homepage Hero', requiresCreative: true },
      { ...homepagePromotionPlan, code: 'homepage_video_7', placement: 'homepage_video', label: 'Homepage Video', requiresCreative: true },
    ],
  } }))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/seller', { waitUntil: 'domcontentloaded' })

  const sections = page.getByRole('navigation', { name: 'Seller dashboard sections' })
  await expect(sections.getByRole('link', { name: 'Listings' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('My Listings (0)', { exact: true })).toBeVisible()
  await expect(page.getByText('Grow on Glory', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Homepage advertising', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Store Setup', { exact: true })).toHaveCount(0)
  await sections.getByRole('link', { name: 'Seller plans' }).click()
  await expect(page.getByText('My Listings (0)', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Grow on Glory', { exact: true })).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('heading', { name: 'Studio' })).toBeVisible()
  await expect(page.getByText('£59.00', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Scale' })).toBeVisible()
  await expect(page.getByText('£149.00', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Brand Partner' })).toBeVisible()
  await expect(page.getByText('£399.00', { exact: true })).toBeVisible()
  await expect(page.getByText('Homepage advertising', { exact: true })).toHaveCount(0)
  await sections.getByRole('link', { name: 'Advertising' }).click()
  await expect(page.getByText('Grow on Glory', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Homepage advertising', { exact: true })).toBeVisible()
  await expect(page.getByText('£89.00', { exact: true })).toBeVisible()
  const campaign = page.getByRole('combobox', { name: 'Campaign', exact: true })
  await expect(campaign).toBeEnabled()
  await campaign.selectOption('homepage_hero_7')
  await expect(campaign).toHaveValue('homepage_hero_7')
  await campaign.selectOption('homepage_video_7')
  await expect(campaign).toHaveValue('homepage_video_7')
  await expect(page.getByText(/Add an approved, in-stock listing before booking/)).toBeVisible()
  await expect(page.getByText('Seller activation', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Archived conversations', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Secure payouts', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Buyer payment methods', { exact: true })).toHaveCount(0)
  await sections.getByRole('link', { name: 'Store settings' }).click()
  await expect(sections.getByRole('link', { name: 'Store settings' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('Store Setup', { exact: true })).toBeVisible()
  await expect(page.getByText('Homepage advertising', { exact: true })).toHaveCount(0)
  await sections.getByRole('link', { name: 'Listings' }).click()
  await expect(page.getByText('My Listings (0)', { exact: true })).toBeVisible()
  await expect(page.getByText('Store Setup', { exact: true })).toHaveCount(0)
  await page.goBack()
  await expect(page.getByText('Store Setup', { exact: true })).toBeVisible()
  await page.screenshot({
    path: path.join('test-results', 'seller-classified-marketplace-390.png'),
    fullPage: true,
  })
})

test('seller must accept the terms after choosing a campaign date', async ({ page }) => {
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), seller)
  await installApiMocks(page, seller)
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: {
    ...sellerAccessStatus, marketCode: 'GB', promotionTermsVersion: 'test-current', promotionBillingEnabled: true,
    promotionPlans: [homepagePromotionPlan]
  } }))
  await page.route('**/api/products/mine', route => route.fulfill({ json: [{ ...approvedListing, marketCode: 'GB' }] }))
  await page.route('**/api/promotions/availability?**', route => route.fulfill({ json: { startDates: ['2030-01-02', '2030-01-03'] } }))
  let checkoutRequest
  await page.route('**/api/stripe/seller/promotions/homepage', route => {
    checkoutRequest = route.request().postDataJSON()
    return route.fulfill({ status: 409, json: { message: 'Test checkout' } })
  })
  await page.goto('/seller?section=advertising')
  const buy = page.getByRole('button', { name: 'Buy sponsored placement' })
  const date = page.getByLabel('Start date')
  const accept = page.getByRole('checkbox', { name: 'I accept the advertising terms for this one-time booking.' })
  await date.selectOption('2030-01-02')
  await expect(buy).toBeDisabled()
  await accept.check()
  await expect(buy).toBeEnabled()
  await date.selectOption('2030-01-03')
  await expect(accept).not.toBeChecked()
  await expect(buy).toBeDisabled()
  await accept.check()
  await buy.click()
  await expect(page.getByRole('alert').filter({ hasText: 'Test checkout' })).toBeVisible()
  expect(checkoutRequest).toMatchObject({ termsVersion: 'test-current', startDate: '2030-01-03' })
})

test('homepage clearly labels active paid placement as sponsored', async ({ page }) => {
  await installApiMocks(page, customer)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/', { waitUntil: 'domcontentloaded' })

  const sponsoredSection = page.locator('.glory-home-sponsored')
  await expect(sponsoredSection).toBeVisible({ timeout: 15000 })
  await expect(sponsoredSection.getByRole('heading', { name: 'Sponsored storefronts' })).toBeVisible()
  await expect(sponsoredSection.getByText('Ad', { exact: true })).toHaveText('Ad')
  await expect(sponsoredSection.getByRole('heading', { name: 'Ava Beauty', exact: true })).toBeVisible()
  expect((await sponsoredSection.locator('.glory-home-product-track').boundingBox()).width).toBe(390)
})

test('homepage feature and second-section ads open the seller storefront with Glory-only support', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  const listing = { ...approvedListing, seller: { _id: '605bcca50301b661a8a5d930', sellerProfile: { storeName: 'Ava Beauty', storefrontPublished: true, storefrontMarket: 'GB', storefrontExpiresAt: '2099-01-01T00:00:00Z' } } }
  await installApiMocks(page, customer, [
    { id: 'regular', tier: 'regular', placement: 'homepage_featured', listing },
    { id: 'basic', tier: 'basic', placement: 'homepage_featured', listing: { ...listing, name: 'Rose Face Mist' } },
    { id: 'premium', tier: 'premium', placement: 'homepage_hero', listing, creative: {
      type: 'image', headline: 'The Ava Beauty edit', mediaUrl: '/images/home/uk-ritual-hero.webp'
    } },
    ...Array.from({ length: 6 }, (_, index) => ({ id: 'extra-' + index, tier: 'regular', placement: 'homepage_featured', listing })),
    { id: 'video', tier: 'premium', placement: 'homepage_video', listing }
  ])
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/gb', { waitUntil: 'domcontentloaded' })
  const adRail = page.getByRole('group', { name: 'Scrollable sponsored promotions' })
  await expect(adRail.locator('.glory-sponsored-card')).toHaveCount(9, { timeout: 15000 })
  expect(await adRail.evaluate(rail => rail.scrollWidth > rail.clientWidth)).toBe(true)
  expect(await adRail.evaluate(rail => rail.closest('section').previousElementSibling.classList.contains('glory-opening-slider'))).toBe(true)
  const categories = page.getByRole('region', { name: 'Shop by category' })
  await expect(categories.getByRole('link', { name: 'Shop Wigs' })).toHaveAttribute('href', '/products?category=Haircare&q=wig')
  await expect(categories.getByRole('link', { name: 'Shop Lashes' })).toHaveAttribute('href', '/products?category=Lashes')
  await expect(categories.getByRole('link', { name: 'Shop Creams' })).toHaveAttribute('href', '/products?category=Body+Care&q=cream')
  expect((await adRail.locator('.glory-sponsored-card').first().boundingBox()).width).toBeGreaterThan(250)
  await page.setViewportSize({ width: 1440, height: 900 })
  expect((await adRail.locator('.glory-sponsored-card').first().boundingBox()).width).toBeGreaterThan(450)
  const categoryTrack = categories.getByRole('group', { name: 'Beauty categories' })
  expect(await categoryTrack.evaluate(track => track.scrollWidth - track.clientWidth)).toBeGreaterThan(0)
  await page.setViewportSize({ width: 390, height: 844 })
  await adRail.getByRole('link').first().click()
  await expect(page).toHaveURL(/\/storefront\/605bcca50301b661a8a5d930\?market=GB$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Ava Beauty', exact: true })).toBeVisible()
  await expect(page.getByText('Ad · Premium storefront')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Barrier Repair Serum', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Contact Glory support' })).toHaveAttribute('href', '/contact')
  await expect(page.getByText('Contact seller', { exact: true })).toHaveCount(0)

  await page.goto('/gb', { waitUntil: 'domcontentloaded' })
  const hero = page.locator('.glory-opening-hero')
  const homepageFeature = page.getByRole('article', { name: 'Sponsored storefront feature' })
  await expect(hero.getByRole('link', { name: 'Shop Brands' })).toBeVisible()
  await expect(hero.locator('article, button')).toHaveCount(0)
  await expect(homepageFeature.getByRole('heading', { name: 'The Ava Beauty edit' })).toBeVisible()
  await expect(homepageFeature).toHaveCount(1)
  await expect(homepageFeature.getByRole('link', { name: 'Visit Ava Beauty storefront' })).toHaveAttribute('href', '/storefront/605bcca50301b661a8a5d930?market=GB')
  const slides = page.getByRole('navigation', { name: 'Homepage hero slides' })
  const heroTrack = page.locator('.glory-opening-track')
  await expect.poll(() => heroTrack.evaluate(track => track.scrollLeft)).toBe(0)
  await slides.getByRole('button', { name: 'Ava Beauty · Ad' }).click()
  await expect.poll(() => heroTrack.evaluate(track => track.scrollLeft)).toBe(390)
  await slides.getByRole('button', { name: 'Glory', exact: true }).click()
  await expect.poll(() => heroTrack.evaluate(track => track.scrollLeft)).toBe(0)

  await page.route('**/api/products?*', route => route.fulfill({ json: {
    items: [listing, { ...listing, _id: 'same-seller', name: 'Second listing' }, { ...approvedListing, _id: 'legacy-listing', brand: 'Catalogue Beauty' }]
  } }))
  await hero.getByRole('link', { name: 'Shop Brands' }).click()
  await expect(page).toHaveURL(/\/brands$/)
  await expect(page.getByRole('heading', { name: 'Shop Brands', exact: true })).toBeVisible()
  const directory = page.getByRole('region', { name: 'Brand directory' })
  const featureRegion = page.getByRole('region', { name: 'Shop Brands', exact: true })
  const sponsoredRow = page.getByRole('region', { name: 'Sponsored storefronts', exact: true })
  const adTiles = sponsoredRow.getByRole('group', { name: 'Sponsored storefronts' })
  await expect(featureRegion.locator('.glory-sponsored-card')).toHaveCount(8)
  await expect(featureRegion.locator('.glory-brand-preview-card')).toHaveCount(0)
  const featuredAd = featureRegion.getByRole('link').first()
  await expect(featuredAd).toHaveAttribute('href', '/storefront/605bcca50301b661a8a5d930?market=GB')
  await expect(featuredAd.getByText('Ad', { exact: true })).toBeVisible()
  await expect(featuredAd.getByRole('heading', { name: 'Ava Beauty', exact: true })).toBeVisible()
  await expect(featuredAd.getByText('Shop storefront', { exact: true })).toHaveCount(0)
  expect((await featureRegion.boundingBox()).y).toBeLessThan((await directory.boundingBox()).y)
  expect((await sponsoredRow.boundingBox()).y).toBeGreaterThan((await directory.boundingBox()).y)
  await expect(adTiles.locator('.glory-sponsored-card')).toHaveCount(2)
  const tileWidth = (await adTiles.locator('.glory-sponsored-card').first().boundingBox()).width
  expect(tileWidth).toBeGreaterThan((await adTiles.boundingBox()).width * 0.75)
  await sponsoredRow.getByRole('button', { name: 'Next sponsored storefront' }).click()
  await expect.poll(() => adTiles.evaluate(track => track.scrollLeft)).toBeGreaterThan(0)
  await expect(adTiles.getByRole('link').first()).toHaveAttribute('href', '/storefront/605bcca50301b661a8a5d930?market=GB')
  const category = directory.getByRole('combobox', { name: 'Beauty category' })
  await expect(category).toHaveText('All categories')
  expect(await category.evaluate(select => (
    select.getBoundingClientRect().right - select.parentElement.querySelector('svg').getBoundingClientRect().right
  ))).toBeCloseTo(16, 0)
  await category.click()
  const options = directory.getByRole('listbox', { name: 'Beauty category' })
  await expect(options).toBeVisible()
  const field = await category.boundingBox()
  expect((await options.boundingBox()).y).toBeGreaterThanOrEqual(field.y + field.height)
  await options.getByRole('option', { name: 'Skincare' }).click()
  const storeLink = directory.getByRole('link', { name: /Ava Beauty.*Visit storefront/ })
  await expect(storeLink).toHaveCount(1)
  await expect(directory.getByRole('link', { name: /Catalogue Beauty.*Browse products/ })).toBeVisible()
  await directory.getByRole('searchbox', { name: 'Find a brand' }).fill('Ava')
  await expect(directory.getByRole('link', { name: /Catalogue Beauty.*Browse products/ })).toHaveCount(0)
  await storeLink.click()
  await expect(page).toHaveURL(/\/storefront\/605bcca50301b661a8a5d930\?market=GB$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Ava Beauty', exact: true })).toBeVisible()
})

test('expired campaigns leave the opening slider and sponsored row without a reload', async ({ page }) => {
  const now = new Date('2030-01-03T10:00:00Z')
  await page.clock.install({ time: now })
  const endsAt = new Date(now.getTime() + 60_000).toISOString()
  const listing = approvedListing
  const hero = (id, headline, expiry) => ({
    id, listing, placement: 'homepage_hero', endsAt: expiry,
    creative: { type: 'image', headline, mediaUrl: '/images/home/uk-ritual-hero.webp' },
  })
  await installApiMocks(page, customer, [
    hero('first', 'Ending campaign', endsAt),
    hero('second', 'Ongoing campaign', '2030-01-05T10:00:00Z'),
    { id: 'row', placement: 'homepage_featured', listing, endsAt },
  ])
  await page.goto('/gb')
  const track = page.locator('.glory-opening-track')
  const ending = track.getByRole('heading', { name: 'Ending campaign' })
  const ongoing = track.getByRole('heading', { name: 'Ongoing campaign' })
  const row = page.locator('.glory-home-sponsored .glory-sponsored-card')
  await expect(ending).toHaveCount(1)
  await expect(ongoing).toHaveCount(1)
  await expect(row).toHaveCount(1)
  await page.clock.fastForward(61_000)
  await expect(ending).toHaveCount(0)
  await expect(ongoing).toHaveCount(1)
  await expect(row).toHaveCount(0)
})

test('empty checkout links buyers back to the catalogue', async ({ page }) => {
  await page.addInitScript((profile) => {
    localStorage.setItem('gloryUser', JSON.stringify(profile))
  }, customer)
  await installApiMocks(page, customer)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/checkout', { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible()
  await expect(page.getByText('Your cart is empty.', { exact: false })).toBeVisible()
})

test('seller brands and controlled product types appear in the catalogue structure', async ({ page }) => {
  const conditionerListing = {
    ...approvedListing,
    _id: 'conditioner-listing',
    name: 'Daily Moisture Conditioner',
    category: 'Haircare',
    productType: 'Conditioner',
  }

  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname
    let body = {}
    if (pathname.endsWith('/users/csrf')) body = { csrfToken: 'marketplace-test-token' }
    if (pathname.endsWith('/products')) {
      body = {
        items: [conditionerListing],
        pagination: { page: 1, pages: 1, total: 1 },
        facets: { categories: ['Haircare'], brands: ['Ava Beauty'], productTypes: ['Conditioner'] },
      }
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    })
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/products?category=Haircare&productType=Conditioner', { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'Conditioner' })).toBeVisible({ timeout: 15000 })
  await expect(page.getByLabel('Product type')).toHaveValue('Conditioner')
  await expect(page.getByText('Daily Moisture Conditioner', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Brand').locator('option[value="Ava Beauty"]')).toHaveCount(1)
})

test('haircare navigation routes conditioners to the structured catalogue filter', async ({ page }) => {
  await installApiMocks(page, customer)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/', { waitUntil: 'domcontentloaded' })

  await page.locator('.glory-navbar-desktop-links').getByRole('link', { name: 'HAIRCARE' }).hover()
  await expect(page.getByRole('link', { name: 'Conditioners' })).toHaveAttribute(
    'href',
    '/products?category=Haircare&productType=Conditioner'
  )
})

test('mobile navigation exposes the conditioner catalogue route', async ({ page }) => {
  await installApiMocks(page, customer)
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/', { waitUntil: 'domcontentloaded' })

  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  await page.getByRole('button', { name: 'Show haircare product types' }).click()
  await expect(page.getByRole('link', { name: 'Conditioners' })).toHaveAttribute(
    'href',
    '/products?category=Haircare&productType=Conditioner'
  )
})

test('seller workspace stays in Nigeria when browsing the US', async ({ page }) => {
  const profile = { ...seller, sellerProfile: { ...seller.sellerProfile, marketCode: 'NG', country: 'Nigeria' } }
  await page.addInitScript(data => localStorage.setItem('gloryUser', JSON.stringify(data)), profile)
  await installApiMocks(page, profile)
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: { ...sellerAccessStatus, marketCode: 'NG', marketName: 'Nigeria', currency: 'NGN' } }))
  await page.goto('/us')
  await page.route('**/api/products/mine', route => route.fulfill({ json: [
    { ...approvedListing, marketCode: 'NG', currency: 'NGN', price: 5000, countInStock: 2 },
    { ...approvedListing, _id: 'us-listing', marketCode: 'US', currency: 'USD', price: 99, countInStock: 5 }
  ] }))
  await page.goto('/seller')
  await expect(page.locator('.glory-dashboard-stat').filter({ hasText: 'Inventory Value' })).toContainText('₦10,000')
  await expect(page.locator('#seller-listings tbody tr')).toHaveCount(1)
  await expect(page.locator('#seller-listings tbody')).toContainText('₦5,000')
  await page.goto('/seller?section=settings')
  await expect(page.getByLabel('Operating Marketplace')).toBeDisabled()
  await expect(page.getByLabel('Operating Marketplace')).toHaveValue('NG')
  await expect(page.locator('.glory-seller-account-identity')).toContainText('Nigeria · NGN')
  await expect(page.getByRole('button', { name: /Change marketplace/ })).toHaveCount(0)
  await page.goto('/products')
  await expect(page.getByRole('heading', { name: 'All beauty' })).toBeVisible()
  await expect(page.locator('.glory-catalog-v2')).toHaveAttribute('data-market', 'us')
})
