const { expect, test } = require('@playwright/test')

const listing = {
  _id: 'launch-listing',
  name: 'Daily Moisture Conditioner',
  brand: 'Launch Beauty',
  category: 'Haircare',
  productType: 'Conditioner',
  image: 'https://images.pexels.com/photos/3993449/pexels-photo-3993449.jpeg',
  images: [],
  price: 24,
  description: 'A carefully described conditioner from an independent Glory seller.',
  ingredients: 'Water, conditioning agents and fragrance.',
  howToUse: 'Apply after shampooing and rinse thoroughly.',
  keyBenefits: ['Softens hair', 'Supports detangling'],
  countInStock: 8,
  approvalStatus: 'approved',
  acceptedPaymentMethods: ['card'],
  seller: {
    _id: 'launch-seller',
    name: 'Sasha Seller',
    sellerProfile: {
      storeName: 'Launch Beauty',
      verificationStatus: 'verified',
      returnPolicy: 'returns_accepted',
      responseTimeCommitment: 'within_24_hours',
    },
  },
  listingEvidence: { status: 'reviewed', brandAuthorisationStatus: 'authorised' },
  createdAt: '2026-08-12T12:00:00.000Z',
}

const buyer = {
  _id: 'launch-buyer',
  name: 'Bianca Buyer',
  email: 'buyer@example.com',
  isEmailVerified: true,
  isSeller: false,
  isAdmin: false,
  twoFactorEnabled: false,
}

const sellerPlans = [
  { code: 'starter', label: 'Starter', description: 'Start a verified catalogue.', feeMinor: 0, currency: 'GBP', interval: null, activeListingLimit: 5, promotionDiscountBps: 0, features: ['Up to 5 active listings', 'Verified-interaction reviews'] },
  { code: 'studio', label: 'Studio', description: 'For growing beauty businesses.', feeMinor: 5900, currency: 'GBP', interval: 'month', activeListingLimit: 50, promotionDiscountBps: 1000, features: ['Up to 50 active listings', '10% off paid visibility'] },
  { code: 'scale', label: 'Scale', description: 'For established catalogues.', feeMinor: 14900, currency: 'GBP', interval: 'month', activeListingLimit: 200, promotionDiscountBps: 2000, features: ['Up to 200 active listings', '20% off paid visibility'] },
  { code: 'partner', label: 'Brand Partner', description: 'For high-volume brands.', feeMinor: 39900, currency: 'GBP', interval: 'month', activeListingLimit: 750, promotionDiscountBps: 2500, features: ['Up to 750 active listings', '25% off paid visibility'] },
]

const makeSeller = ({ verified = true } = {}) => ({
  ...buyer,
  _id: 'launch-seller',
  name: 'Sasha Seller',
  email: 'seller@example.com',
  isSeller: true,
  twoFactorEnabled: verified,
  sellerProfile: {
    brandName: 'Launch Beauty',
    storeName: 'Launch Beauty',
    businessEmail: 'seller@example.com',
    phone: '+44 7700 900000',
    city: 'London',
    province: 'Greater London',
    country: 'United Kingdom',
    businessType: 'independent_seller',
    taxStatus: 'not_registered',
    verificationStatus: verified ? 'verified' : 'incomplete',
    activationStatus: 'waived',
    membershipPlanCode: 'starter',
    membershipStatus: 'active',
    identityVerification: {
      provider: verified ? 'stripe_identity' : 'none',
      status: verified ? 'verified' : 'not_started',
    },
    documents: [],
  },
})

const promotionPlan = {
  code: 'homepage_spotlight_7',
  placement: 'homepage_featured',
  label: 'Homepage Spotlight',
  description: 'A clearly labelled sponsored placement.',
  feeMinor: 8900,
  currency: 'GBP',
  durationDays: 7,
  recommended: true,
}

const sellerStatus = {
  activation: { required: false, feePence: 4900, currency: 'GBP', status: 'waived' },
  membership: { planCode: 'starter', status: 'active', activeListingLimit: 5, promotionDiscountBps: 0 },
  sellerPlans,
  marketplaceMode: 'classified',
  directCheckoutEnabled: false,
}

const installMocks = async (page, options = {}) => {
  let reviewSubmitted = false
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const pathname = url.pathname
    const method = request.method()
    const profile = options.profile || null

    const send = (body, status = 200) => route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    })

    if (pathname.endsWith('/users/csrf')) return send({ csrfToken: 'launch-audit-csrf' })
    if (pathname.endsWith('/users/profile')) {
      return options.expired || !profile
        ? send({ message: 'Session has expired' }, 401)
        : send(profile)
    }
    if (pathname.endsWith('/users/seller-profile/review-status')) return send(profile)
    if (pathname.endsWith('/users/refresh')) return send({ message: 'Session has expired' }, 401)
    if (pathname.endsWith('/users/auth-options')) return send({ google: { enabled: false, clientId: '' } })
    if (pathname.endsWith('/users/register') && method === 'POST') {
      return send({
        requiresEmailVerification: true,
        email: 'new.seller@example.com',
        isSeller: true,
        message: 'We sent a verification code to your email.',
      }, 201)
    }
    if (pathname.endsWith('/users/verify-email') && method === 'POST') return send(makeSeller())

    if (pathname === '/api/products' && options.productFailure) {
      return send({ message: 'Catalogue unavailable' }, 503)
    }
    if (pathname === '/api/products') {
      const listings = options.listings || [listing]
      if (url.searchParams.get('meta') === 'true') {
        return send({
          items: listings,
          pagination: { page: 1, pages: 1, total: listings.length },
          facets: { categories: ['Haircare'], brands: ['Launch Beauty'], productTypes: ['Conditioner'] },
        })
      }
      return send(listings)
    }
    if (pathname === `/api/products/${listing._id}`) return send(listing)
    if (pathname.endsWith('/products/mine')) return send(profile?.sellerProfile?.verificationStatus === 'verified' ? [listing] : [])

    if (pathname.endsWith('/stripe/status')) return send({ enabled: true, currency: 'GBP', marketplaceMode: 'classified', directCheckoutEnabled: false })
    if (pathname.endsWith('/marketplace/seller/status') || pathname.endsWith('/stripe/seller/status')) return send(sellerStatus)
    if (pathname.endsWith('/stripe/seller/identity/status')) return send(profile?.sellerProfile?.identityVerification || { provider: 'none', status: 'not_started' })
    if (pathname.includes('/stripe/seller/subscription/verify/')) {
      return options.paymentFailure
        ? send({ message: 'Payment confirmation could not be verified.' }, 409)
        : send({ paymentStatus: 'paid', membershipStatus: 'active', planCode: 'studio' })
    }

    if (pathname.endsWith('/promotions/plans')) return send({ items: [promotionPlan] })
    if (pathname.endsWith('/promotions/homepage')) return options.productFailure ? send({ message: 'Unavailable' }, 503) : send({ items: [] })
    if (pathname.endsWith('/promotions/mine')) return send([])

    if (pathname.endsWith('/conversations')) {
      return send(profile?._id === buyer._id ? [{
        _id: 'confirmed-thread',
        listing,
        buyer,
        seller: listing.seller,
        participantRole: 'buyer',
        status: 'open',
        transactionStatus: 'confirmed',
        buyerConfirmedAt: '2026-08-12T13:00:00.000Z',
        sellerConfirmedAt: '2026-08-12T13:05:00.000Z',
        completedAt: '2026-08-12T13:05:00.000Z',
        review: reviewSubmitted ? { _id: 'pending-review', status: 'pending' } : undefined,
        messages: [
          { _id: 'buyer-message', sender: buyer, body: 'Is this conditioner still available?', sentAt: '2026-08-12T12:30:00.000Z' },
          { _id: 'seller-message', sender: listing.seller, body: 'Yes, it is available.', sentAt: '2026-08-12T12:35:00.000Z' },
        ],
        lastMessageAt: '2026-08-12T12:35:00.000Z',
      }] : [])
    }
    if (pathname === `/api/reviews/${listing._id}` && method === 'POST') {
      reviewSubmitted = true
      return send({ message: 'Your review is in moderation. Positive and negative reviews receive the same checks.' }, 201)
    }
    if (pathname === `/api/reviews/${listing._id}`) return send([])

    if (pathname.endsWith('/admin/stats')) return send({ totalUsers: 3, totalProducts: 1 })
    if (pathname.endsWith('/admin/users') || pathname.endsWith('/admin/orders') || pathname.endsWith('/admin/products')) return send([])
    if (pathname.endsWith('/admin/audit')) return send({ items: [] })
    if (pathname.endsWith('/reports/admin')) return send([{
      _id: 'critical-report',
      reason: 'unsafe_product',
      detail: 'The label appears to show a recalled batch.',
      priority: 'critical',
      slaState: 'on_track',
      triageDueAt: '2026-08-13T13:00:00.000Z',
      status: 'received',
      listing,
      seller: listing.seller,
      reporter: buyer,
      createdAt: '2026-08-13T12:00:00.000Z',
    }])
    if (pathname.endsWith('/reviews/admin')) return send([{
      _id: 'moderation-review',
      reviewerName: 'Bianca Buyer',
      rating: 2,
      comment: 'The packaging did not match the listing photos.',
      status: 'pending',
      verifiedInteraction: true,
      riskSignals: ['new_account'],
      reportCount: 1,
      listing,
      reviewer: buyer,
      seller: listing.seller,
      createdAt: '2026-08-13T12:00:00.000Z',
    }])
    if (pathname.endsWith('/users/sessions') || pathname.endsWith('/orders/myorders') || pathname.endsWith('/orders/seller')) return send([])

    return send({})
  })
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('gloryCookieConsent', JSON.stringify({ essential: true, analytics: false, marketing: false }))
  })
})

test('both UK product rows scroll independently on desktop and phones without category chips', async ({ page, baseURL }) => {
  const listings = Array.from({ length: 8 }, (_, index) => ({
    ...listing,
    _id: `arrival-${index}`,
    name: `New conditioner ${index + 1}`,
    image: '/images/products/mielle-rosemary-mint-oil.webp',
  }))
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await installMocks(page)
  await page.route('**/api/products?*', route => {
    const { searchParams } = new URL(route.request().url())
    if (searchParams.get('limit') !== '48') return route.fallback()
    const secondPage = searchParams.get('page') === '2'
    const unphotographed = { ...listings[0], _id: 'unphotographed', name: 'Unphotographed product', image: '' }
    return route.fulfill({ json: {
      items: secondPage ? listings.slice(4) : [unphotographed, ...listings.slice(0, 4)],
      pagination: { pages: 2, total: 9 },
    } })
  })
  const arrivals = page.getByRole('region', { name: 'New in', exact: true })
  const cards = arrivals.locator('.glory-product-card')

  const track = arrivals.getByRole('group', { name: 'Scrollable products' })
  for (const width of [1920, 430, 390, 320]) {
    await page.setViewportSize({ width, height: 780 })
    await page.goto('/gb')
    await expect(cards).toHaveCount(9, { timeout: 15000 })
    await expect(arrivals.getByLabel('Filter new arrivals by category')).toHaveCount(0)
    const layout = await track.evaluate(element => ({
      overflowing: element.scrollWidth > element.clientWidth,
      pageWidth: document.documentElement.scrollWidth,
      trackLeft: element.getBoundingClientRect().left,
      trackWidth: element.getBoundingClientRect().width,
      viewportWidth: document.documentElement.clientWidth,
      cardTops: [...element.children].map(card => card.offsetTop),
      visibleCards: [...element.children].filter(card => card.offsetLeft < element.clientWidth).length,
    }))
    expect(layout.overflowing).toBe(true)
    expect(layout.pageWidth).toBe(layout.viewportWidth)
    expect(layout.trackLeft).toBe(0)
    expect(layout.trackWidth).toBe(layout.viewportWidth)
    expect(layout.cardTops.every(top => top === layout.cardTops[0])).toBe(true)
    expect(layout.visibleCards).toBeLessThan(9)
    await arrivals.getByRole('button', { name: 'Next products' }).click()
    await expect.poll(() => track.evaluate(element => element.scrollLeft)).toBeGreaterThan(100)
    expect(await page.evaluate(() => window.scrollX)).toBe(0)
    await arrivals.getByRole('button', { name: 'Previous products' }).click()
    await expect.poll(() => track.evaluate(element => element.scrollLeft)).toBeLessThanOrEqual(2)
    const photographed = cards.filter({ hasText: 'New conditioner 1' }).first()
    await expect(photographed.locator('.glory-product-card-name')).toHaveCSS('font-size', width <= 640 ? '15px' : '16px')
    await expect(photographed.locator('.glory-product-image-frame')).toHaveCSS('overflow', 'hidden')
    await expect(photographed.locator('.glory-product-media')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await expect(arrivals.getByText('Unphotographed product', { exact: true })).toHaveCount(1)

    const wanted = page.getByRole('region', { name: 'Most wanted.' })
    await expect(wanted.locator('.glory-product-card')).toHaveCount(9)
    const wantedTrack = wanted.getByRole('group', { name: 'Scrollable products' })
    await wanted.getByRole('button', { name: 'Next products' }).click()
    await expect.poll(() => wantedTrack.evaluate(element => element.scrollLeft)).toBeGreaterThan(100)
    expect(await track.evaluate(element => element.scrollLeft)).toBeLessThanOrEqual(2)
    await wanted.getByRole('button', { name: 'Previous products' }).click()
    await expect.poll(() => wantedTrack.evaluate(element => element.scrollLeft)).toBeLessThanOrEqual(2)
    const favourite = wanted.locator('.glory-product-card').filter({ hasText: 'New conditioner 1' }).first()
    const picture = await favourite.locator('.glory-product-media').boundingBox()
    const listingButton = await favourite.getByRole('button', { name: 'Add to cart: New conditioner 1', exact: true }).boundingBox({ timeout: 5000 })
    expect(picture.width).toBeGreaterThanOrEqual(146)
    expect(picture.height).toBeLessThanOrEqual(width <= 640 ? 195 : 280)
    expect(listingButton.height).toBeGreaterThanOrEqual(44)
    expect(listingButton.y).toBeGreaterThan(picture.y + picture.height)
    const price = await favourite.locator('.glory-product-card-price').boundingBox({ timeout: 5000 })
    expect(listingButton.y).toBeGreaterThan(price.y + price.height)
  }
})

test('a product reference photo renders on desktop and mobile when the listing has no photo', async ({ page }) => {
  const referenceListing = {
    ...listing,
    _id: '6a1aec0cfab7706bebb46e32',
    name: 'African Black Soap Body Wash',
    brand: 'Shea Moisture',
    marketCode: 'GB',
    category: 'Body Liquid',
    image: '',
  }
  await installMocks(page, { listings: [referenceListing] })
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 780 })
    await page.goto('/gb')
    const arrivals = page.getByRole('region', { name: 'New in', exact: true })
    const photo = arrivals.getByRole('img', { name: /African Black Soap Body Wash.*reference photo/ })
    await photo.scrollIntoViewIfNeeded()
    await expect.poll(() => photo.evaluate(image => image.naturalWidth)).toBeGreaterThan(0)
    const photoBounds = await photo.boundingBox()
    const listingButton = await arrivals.getByRole('button', { name: 'Add to cart: African Black Soap Body Wash', exact: true }).boundingBox()
    expect(photoBounds.width).toBeLessThan(width)
    expect(listingButton.y - (photoBounds.y + photoBounds.height)).toBeGreaterThanOrEqual(10)
  }
  await page.route('**/api/products/' + referenceListing._id, route => route.fulfill({ json: referenceListing }))
  await page.goto('/products/' + referenceListing._id)
  const photos = page.getByRole('group', { name: 'Product photos' })
  const front = photos.getByRole('button', { name: 'View front of package' })
  const back = photos.getByRole('button', { name: 'View back label and ingredients' })
  const mainPhoto = page.locator('#glory-product-main-photo img')
  await expect(front).toHaveAttribute('aria-pressed', 'true')
  await back.click()
  await expect(back).toHaveAttribute('aria-pressed', 'true')
  await expect(mainPhoto).toHaveAttribute('src', /shea-moisture-african-black-soap-back\.webp$/)
  await expect.poll(() => mainPhoto.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
  await front.click()
  await expect(mainPhoto).toHaveAttribute('src', /shea-moisture-african-black-soap\.webp$/)
  await mainPhoto.evaluate(image => {
    const start = new Event('touchstart', { bubbles: true })
    const end = new Event('touchend', { bubbles: true })
    Object.defineProperty(start, 'touches', { value: [{ clientX: 130, clientY: 110 }] })
    Object.defineProperty(end, 'changedTouches', { value: [{ clientX: 40, clientY: 111 }] })
    image.dispatchEvent(start)
    image.dispatchEvent(end)
  })
  await expect(back).toHaveAttribute('aria-pressed', 'true')
})

test('product thumbnails switch between unique seller photos and handle missing images', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  const front = '/images/flags/gb.svg'
  const back = '/images/flags/ca.svg'
  const side = '/images/flags/us.svg'
  const sideCutout = '/images/products/mielle-rosemary-mint-oil.webp'
  const broken = '/images/products/test-photo-missing.webp'
  await installMocks(page)
  await page.route('**/api/products/' + listing._id, route => route.fulfill({ json: {
    ...listing, image: front, images: [front, back, broken, side],
    galleryImageProcessing: [
      { originalImageUrl: back, processedImageUrl: broken, processingStatus: 'processing' },
      { originalImageUrl: side, processedImageUrl: sideCutout, processingStatus: 'completed' },
    ],
  } }))
  await page.route('**/test-photo-missing.webp', route => route.fulfill({ status: 404 }))
  await page.goto('/products/' + listing._id)
  const gallery = page.getByRole('group', { name: 'Product photos' })
  const mainPhoto = page.locator('#glory-product-main-photo img')
  await expect(gallery.getByRole('button')).toHaveCount(3)
  await expect(mainPhoto).toHaveAttribute('src', front)
  const backThumb = gallery.getByRole('button', { name: 'View product image 2' })
  await backThumb.focus()
  await page.keyboard.press('Enter')
  await expect(backThumb).toHaveAttribute('aria-pressed', 'true')
  await expect(mainPhoto).toHaveAttribute('src', back)
  const sideThumb = gallery.getByRole('button', { name: 'View product image 3' })
  await sideThumb.click()
  await expect(mainPhoto).toHaveAttribute('src', sideCutout)
})

test('a seeded listing has a labelled AI cutout and a seller photo takes precedence', async ({ page }) => {
  const illustrated = {
    ...listing,
    _id: '6a1aec0cfab7706bebb46e34',
    name: 'Gua Sha & Jade Roller Set',
    brand: 'Mount Lai',
    category: 'Tools & Accessories',
    marketCode: 'GB',
    image: '',
  }
  await installMocks(page, { listings: [illustrated] })
  await page.route('**/api/products/' + illustrated._id, route => route.fulfill({ json: {
    ...illustrated, image: '/images/flags/gb.svg'
  } }))
  await page.goto('/gb')
  const arrivals = page.getByRole('region', { name: 'New in', exact: true })
  const image = arrivals.getByRole('img', { name: 'Gua Sha & Jade Roller Set, AI illustration' })
  await image.scrollIntoViewIfNeeded()
  await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
  await arrivals.getByRole('link', { name: 'Gua Sha & Jade Roller Set', exact: true }).click()
  await expect(page.getByRole('img', { name: 'Gua Sha & Jade Roller Set', exact: true })).toHaveAttribute('src', '/images/flags/gb.svg')
  await expect(page.getByText('AI illustration.', { exact: false })).toHaveCount(0)
})

test('regional hero photography fills the viewport on desktop and mobile', async ({ page }) => {
  await installMocks(page)
  for (const width of [390, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    for (const region of ['gb', 'us', 'ca']) {
      await page.goto(`/${region}`)
      const hero = page.locator('.glory-home-stage')
      const photo = hero.locator('img')
      await expect(photo).toBeVisible()
      await expect(photo).toHaveCSS('object-fit', 'cover')
      const bounds = await photo.boundingBox()
      expect(bounds.x).toBe(0)
      expect(bounds.width).toBe(width)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }
})

test('the opening hero uses a single artwork, wordmark and two links', async ({ page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 390, height: 830 })
  for (const region of ['gb', 'us', 'ca']) {
    await page.goto('/' + region)
    const hero = page.locator('.glory-opening-hero')
    await expect(hero.getByRole('heading')).toHaveText('GLORY.')
    await expect(hero.getByRole('heading')).toHaveCSS('font-style', 'normal')
    await expect(hero.locator('img')).toHaveCount(1)
    await expect.poll(() => hero.locator('img').evaluate(image => image.complete && image.naturalWidth > 0 ? image.currentSrc : '')).toContain((region === 'ca' ? 'glory-opening-diptych' : 'glory-opening-' + region) + '-mobile.webp')
    await expect(hero.getByRole('link')).toHaveCount(2)
    await expect(hero.getByRole('link', { name: 'Shop Brands' })).toHaveAttribute('href', '/brands')
    await expect(hero.getByRole('link', { name: 'Start Selling' })).toHaveAttribute('href', '/sell-on-glory')
    await expect(hero.locator('p, video, [role="tablist"]')).toHaveCount(0)
    await expect(hero.getByRole('button', { name: 'Show sponsored feature' })).toHaveCount(0)
  }
})

test('Shop Brands opens with an eight-card storefront carousel', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await installMocks(page)
  await page.route('**/api/promotions/homepage?*', route => route.fulfill({ json: { items: [] } }))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/brands', { waitUntil: 'commit' })
  const hero = page.getByRole('region', { name: 'Shop Brands', exact: true })
  const previews = hero.getByRole('group', { name: 'Featured storefronts' })
  await expect(page.locator('main > header img')).toHaveCount(0)
  await expect(previews.getByRole('link', { name: /storefront preview, coming soon/ })).toHaveCount(7, { timeout: 20000 })
  await expect(previews.getByRole('link', { name: 'Enore, example storefront' })).toHaveAttribute('href', '/storefront/enore')
  await expect(hero.getByRole('heading', { name: 'Shop Brands', exact: true })).toHaveClass('sr-only')
  await expect(hero.getByRole('button')).toHaveCount(0)
  const ann = previews.getByRole('link', { name: /Ann.*Press-On Nails.*storefront preview/ })
  const name = ann.getByRole('heading', { name: 'Ann', exact: true })
  const photo = ann.locator('.glory-brand-preview-photo')
  await expect(ann).toHaveText('Ann')
  await expect(photo).toHaveCSS('background-image', /brands-beauty-previews\.webp/)
  expect((await name.boundingBox()).y).toBeGreaterThan((await photo.boundingBox()).y + (await photo.boundingBox()).height)
  const highlight = () => photo.evaluate(image => getComputedStyle(image, '::after').opacity)
  if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
    await ann.hover()
    await expect.poll(highlight).toBe('1')
    await page.mouse.move(0, 0)
    await previews.focus()
    await page.keyboard.press('Tab')
    await expect(ann).toBeFocused()
    await expect.poll(highlight).toBe('1')
  }
  await previews.evaluate(track => { track.scrollLeft += track.clientWidth })
  await expect.poll(() => previews.evaluate(track => track.scrollLeft)).toBeGreaterThan(0)
  await expect(previews.locator('.glory-sponsored-card')).toHaveCount(0)
  await previews.getByRole('link', { name: /Michelle.*storefront preview, coming soon/ }).click()
  await expect(page).toHaveURL(/\/brands-coming-soon$/)
  await expect(page.getByRole('heading', { name: 'Coming soon', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Back to brands', exact: true }).click()
  await expect(page).toHaveURL(/\/brands$/)
})

test('unverified email sign-in requests only one code', async ({ page }) => {
  await installMocks(page)
  let requests = 0
  await page.route('**/api/users/login', route => {
    requests++
    return route.fulfill({ status: 403, json: {
      requiresEmailVerification: true, email: buyer.email, message: 'We sent a new code.'
    } })
  })
  await page.goto('/login', { waitUntil: 'commit' })
  await page.getByRole('button', { name: 'Continue with Email' }).click({ timeout: 20000 })
  await page.getByPlaceholder('you@example.com').fill(buyer.email)
  await page.locator('input[type=password]').fill('StrongPass1!')
  await page.locator('form button[type=submit]').click()
  await expect(page.getByText('Email verification required')).toBeVisible()
  expect(requests).toBe(1)
})

test('anonymous visitor can follow primary CTAs and reaches OTP-gated seller signup', async ({ page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'GLORY.', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Start Selling', exact: true }).click()
  await expect(page).toHaveURL(/\/register\?type=seller$/)
  await expect(page.getByPlaceholder('e.g. Glow Lab Beauty')).toBeVisible()
  await expect(page.getByRole('button', { name: /Sell Start my store/ })).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/register')
  await page.getByRole('button', { name: /Sell Start my store/ }).click()
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toHaveCSS('color', 'rgb(166, 44, 96)')
  await expect(page.getByRole('button', { name: 'Next' })).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(page.getByRole('button', { name: 'Next' })).toHaveCSS('background-color', 'rgb(23, 23, 23)')
  await page.getByPlaceholder('e.g. Glow Lab Beauty').fill('New Seller Studio')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('link', { name: 'Privacy Policy', exact: true })).toHaveAttribute('href', '/privacy')
  await page.getByPlaceholder('Your full name').fill('New Seller')
  await page.getByPlaceholder('you@example.com').fill('new.seller@example.com')
  await page.getByLabel('Password', { exact: true }).fill('StrongPass1!')
  await page.getByLabel('Confirm password', { exact: true }).fill('StrongPass1!')
  await page.getByRole('button', { name: 'Create Account' }).hover()
  await expect(page.getByRole('button', { name: 'Create Account' })).toHaveCSS('background-color', 'rgb(53, 53, 53)')
  await page.getByRole('button', { name: 'Create Account' }).click()

  await expect(page.getByText('Email OTP required')).toBeVisible()
  await expect(page.getByPlaceholder('000000')).toBeVisible()
})

test('Skin Guide is only available on Profile and handles urgent disclosures locally', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), buyer)
  await installMocks(page, { profile: buyer })
  await page.route('**/api/skin-guide/status', route => route.fulfill({ json: { available: true } }))
  const submittedQuestions = []
  page.on('request', request => {
    if (request.url().endsWith('/api/skin-guide/messages')) submittedQuestions.push(request)
  })
  const openSupport = page.getByRole('button', { name: 'Open Glory support' })
  const supportPanel = page.getByRole('region', { name: 'Glory support and Skin Guide' })
  await page.goto('/gb', { waitUntil: 'commit' })
  await page.getByRole('button', { name: 'Open account menu' }).click()
  await expect(openSupport).toHaveCount(0)
  await page.getByRole('link', { name: 'My Account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'My Account', exact: true })).toBeVisible()
  await expect(openSupport).toHaveCount(0)
  await page.getByRole('button', { name: 'Profile', exact: true }).click()
  await openSupport.click()
  await page.getByRole('textbox', { name: 'Skin Guide question' }).fill('I want to hurt myself')
  await page.getByRole('button', { name: 'Send question' }).click()
  await expect(page.getByText(/call your local emergency services now/i).last()).toBeVisible()
  await expect(page.getByText('I want to hurt myself', { exact: true })).toHaveCount(0)
  expect(submittedQuestions).toHaveLength(0)
  await page.locator('.glory-chat-button').click()
  await page.getByRole('button', { name: 'My Orders', exact: true }).click()
  await expect(supportPanel).toHaveCount(0)
  await expect(openSupport).toHaveCount(0)
  await page.getByRole('button', { name: 'Profile', exact: true }).click()
  await expect(openSupport).toBeVisible()
  await page.locator('.glory-navbar-logo').click()
  await expect(openSupport).toHaveCount(0)
})

test('seller review refresh reports pending and errors, then opens the approved dashboard', async ({ page, baseURL }) => {
  const approved = makeSeller()
  const pending = { ...approved, sellerProfile: { ...approved.sellerProfile, verificationStatus: 'pending' } }
  let latest = pending
  let available = true
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), pending)
  await installMocks(page, { profile: pending })
  await page.route('**/api/users/seller-profile/review-status', route => available
    ? route.fulfill({ json: latest })
    : route.fulfill({ status: 503, json: { message: 'Review service is temporarily unavailable.' } }))

  await page.goto('/seller/onboarding', { waitUntil: 'commit' })
  const refresh = page.getByRole('button', { name: 'Check review status' })
  await refresh.click()
  await expect(page.getByRole('status').filter({ hasText: 'Glory is still reviewing your verification.' })).toBeVisible()

  available = false
  await refresh.click()
  await expect(page.getByRole('alert').filter({ hasText: 'Review service is temporarily unavailable.' })).toBeVisible()
  await expect(refresh).toBeEnabled()

  available = true
  latest = approved
  await refresh.click()
  await expect(page).toHaveURL(/\/seller$/)
  await expect(page.getByRole('heading', { name: 'Seller Dashboard' })).toBeVisible()
})

test('rejected seller evidence opens the replacement step and blocks resubmission', async ({ page, baseURL }) => {
  const seller = makeSeller()
  const pending = { ...seller, sellerProfile: { ...seller.sellerProfile, verificationStatus: 'pending' } }
  const rejected = { ...pending, sellerProfile: {
    ...pending.sellerProfile,
    verificationStatus: 'rejected',
    reviewedAt: '2026-11-30T10:00:00Z',
    documents: [
      { type: 'business', status: 'approved', originalName: 'business.pdf' },
      { type: 'address', status: 'rejected', originalName: 'address.pdf', note: 'Upload a recent proof of address.' },
    ],
  } }
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), pending)
  await installMocks(page, { profile: pending })
  let review = pending
  await page.route('**/api/users/seller-profile/review-status', route => route.fulfill({ json: review }))
  await page.goto('/seller', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { name: 'Glory review' })).toBeVisible()
  review = rejected
  await page.getByRole('button', { name: 'Check review status' }).click()
  await expect(page.getByRole('heading', { name: 'Business evidence', exact: true })).toBeVisible()
  await expect(page.getByText('Upload a recent proof of address.')).toBeVisible()
  await expect(page.getByText('Upload replacement', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Submit for verification' })).toBeDisabled()
})

test('about page uses the same department menu typography and spacing', async ({ page, baseURL }, testInfo) => {
  const mobile = testInfo.project.name.includes('webkit')
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await installMocks(page)
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1280, height: 850 })
  await page.goto('/about', { waitUntil: 'commit' })

  const panel = page.locator(mobile ? '.glory-mobile-department-panel' : '.glory-desktop-department-panel')
  if (mobile) {
    await page.getByRole('button', { name: 'Open navigation menu' }).click()
    await page.getByRole('button', { name: 'Show haircare product types' }).click()
  } else {
    await page.locator('.glory-navbar').getByRole('link', { name: 'HAIRCARE', exact: true }).hover()
  }

  const shampoos = panel.getByRole('link', { name: 'Shampoos', exact: true })
  const hairOils = panel.getByRole('link', { name: 'Hair oils', exact: true })
  await expect(shampoos).toHaveCSS('font-size', '14px')
  await expect(shampoos).toHaveCSS('padding-top', '7px')
  await expect(hairOils).toHaveCSS('font-size', '14px')
  await expect(hairOils).toHaveCSS('display', 'flex')
  await expect(hairOils).toHaveCSS('align-items', 'center')
})

test('department dropdown photos share the Jewellery frame width', async ({ page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 1280, height: 850 })
  await page.goto('/gb', { waitUntil: 'commit' })
  const nav = page.locator('.glory-navbar-desktop-links')
  const widths = []
  for (const name of ['JEWELLERY', 'HAIRCARE', 'MAKEUP', 'NAILS & FEET']) {
    await nav.getByRole('link', { name, exact: true }).hover()
    const image = nav.locator('.glory-department-photo img')
    await expect(image).toBeVisible()
    await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0)
    if (name === 'NAILS & FEET') await expect(image).toHaveAttribute('src', '/images/editorial/nails-feet-spa.webp')
    const bounds = await image.boundingBox()
    widths.push(bounds.width)
    expect(bounds.height).toBeGreaterThan(125)
    await expect(image).toHaveCSS('left', '7px')
  }
  for (const width of widths) expect(Math.abs(width - widths[0])).toBeLessThanOrEqual(1)
})

test('paid sellers can open the cancellation flow directly', async ({ page }) => {
  const verifiedSeller = makeSeller()
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), verifiedSeller)
  await installMocks(page, { profile: verifiedSeller })
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: {
    ...sellerStatus,
    membership: { ...sellerStatus.membership, planCode: 'studio', requestedPlanCode: 'studio' }
  } }))
  await page.route('**/api/stripe/seller/subscription/portal', route => route.fulfill({
    json: { url: '/seller?billing=mock' }
  }))
  await page.goto('/seller')
  const cancelButton = page.getByRole('button', { name: 'Cancel paid plan' })
  await expect(cancelButton).toBeVisible()
  const [request] = await Promise.all([
    page.waitForRequest(request => request.url().endsWith('/api/stripe/seller/subscription/portal')),
    cancelButton.click()
  ])
  expect(request.postDataJSON()).toEqual({ action: 'cancel' })
  await expect(page).toHaveURL(/\/seller\?billing=mock$/)
})

test('unsaving a product keeps the remaining Saved Beauty cards the same size', async ({ page }) => {
  const listings = ['Keep this product', 'Remove this product', 'Remove this longer-named product with more listing details'].map((name, index) => ({
    ...listing,
    _id: `saved-listing-${index}`,
    name,
    image: '/images/products/mielle-rosemary-mint-oil.webp',
  }))
  await installMocks(page, { listings })
  await page.addInitScript(ids => localStorage.setItem('gloryWishlist', JSON.stringify(ids)), listings.map(product => product._id))

  for (const width of [1440, 900, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/wishlist')
    const cards = page.locator('.glory-wishlist-page .glory-product-card')
    await expect(cards).toHaveCount(3, { timeout: 15000 })
    const kept = cards.filter({ hasText: 'Keep this product' })
    const before = await kept.boundingBox()
    await cards.filter({ hasText: 'Remove this product' }).getByRole('button', { name: 'Remove from wishlist', exact: true }).click()
    await cards.filter({ hasText: 'Remove this longer-named product' }).getByRole('button', { name: 'Remove from wishlist', exact: true }).click()
    await expect(cards).toHaveCount(1)
    const after = await kept.boundingBox()
    expect(after.width).toBeCloseTo(before.width, 0)
    expect(after.height).toBeCloseTo(before.height, 0)
    await kept.getByRole('button', { name: 'Remove from wishlist', exact: true }).click()
    await expect(page.getByText('Nothing saved yet.')).toBeVisible()
  }
})

test('catalogue and saved products have one purchase action below the price', async ({ page }) => {
  const soldOut = { ...listing, _id: 'out-of-stock', name: 'Sold out conditioner', countInStock: 0 }
  await installMocks(page, { listings: [listing, soldOut] })
  await page.addInitScript(id => localStorage.setItem('gloryWishlist', JSON.stringify([id])), listing._id)
  for (const [path, width] of [['/products', 1440], ['/wishlist', 390]]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(path)
    const card = page.locator('.glory-product-card').filter({ hasText: listing.name })
    const add = card.getByRole('button', { name: `Add to cart: ${listing.name}`, exact: true })
    await expect(add).toBeVisible({ timeout: 15000 })
    await expect(card.locator('.glory-card-purchase-actions').getByRole('button')).toHaveCount(1)
    const price = await card.locator('.glory-product-card-price').boundingBox()
    const addBounds = await add.boundingBox()
    expect(addBounds.y).toBeGreaterThan(price.y + price.height)
    if (path === '/products') await expect(page.getByRole('button', { name: 'Sold out conditioner is out of stock', exact: true })).toBeDisabled()
    await add.click()
    const notice = page.getByRole('status').filter({ hasText: 'Added to cart' })
    await expect(notice).toBeVisible()
    await page.getByRole('link', { name: 'View cart', exact: true }).click()
    await page.getByRole('link', { name: 'Go to checkout' }).click()
    await expect(page).toHaveURL(/\/checkout$/)
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible()
    await expect(page.getByText(listing.name, { exact: true })).toBeVisible()
    await expect(page.getByText('Online payments are currently unavailable.')).toBeVisible()
  }
})

test('product details lead through the cart on mobile without a seller contact action', async ({ page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`/products/${listing._id}`)
  const photo = page.locator('.glory-product-primary-image')
  await expect(photo).toBeVisible()
  expect((await photo.boundingBox()).width).toBeLessThanOrEqual(360)
  await expect(page.getByRole('button', { name: 'Contact seller' })).toHaveCount(0)
  const actions = page.getByRole('group', { name: 'Purchase options' })
  await expect(actions.getByRole('button')).toHaveCount(1)
  await actions.getByRole('button', { name: 'Add to cart' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Added to cart' })).toBeVisible()
  await page.getByRole('link', { name: 'View cart', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible()
  await expect(page.getByRole('link', { name: listing.name, exact: true })).toBeVisible()
  await page.getByRole('button', { name: `Increase quantity of ${listing.name}` }).click()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Open cart with 2 items' })).toBeVisible()
  await page.getByRole('link', { name: 'Go to checkout' }).click()
  await expect(page.getByText('Qty 2')).toBeVisible()
  await expect(page.getByText('Online payments are currently unavailable.')).toBeVisible()
})

test('adding a product with options opens the listing to select the cart variant', async ({ page }) => {
  const variants = [
    { _id: 'small', name: '100 ml', price: 14, countInStock: 0 },
    { _id: 'large', name: '250 ml', price: 28, countInStock: 2 },
  ]
  await installMocks(page, { listings: [{ ...listing, variants }] })
  await page.route('**/api/products/' + listing._id, route => route.fulfill({ json: { ...listing, variants } }))
  await page.goto('/products')
  await page.getByRole('button', { name: `Add to cart: ${listing.name}`, exact: true }).click()
  await expect(page).toHaveURL(/\/products\/launch-listing$/)
  const options = page.getByRole('group', { name: 'Choose an option' })
  await expect(options.getByRole('button', { name: '100 ml' })).toBeDisabled()
  await options.getByRole('button', { name: '250 ml' }).click()
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click()
  await page.goto('/checkout?product=launch-listing&variant=small')
  await expect(page).toHaveURL(/\/cart$/)
  await expect(page.getByText('250 ml', { exact: true }).last()).toBeVisible()
  await page.getByRole('link', { name: 'Go to checkout' }).click()
  await expect(page.getByRole('region', { name: 'Order summary' }).getByText('£28.00')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open cart with 1 item' })).toBeVisible()
})

test('mobile product-type row keeps its position when a filter changes', async ({ page, baseURL }, testInfo) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await installMocks(page)
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/products?category=Skincare', { waitUntil: 'commit' })
  const rail = page.getByRole('navigation', { name: 'Skincare product types' })
  const faceRazors = rail.getByRole('button', { name: 'Face razors', exact: true })
  await expect(page.locator('.glory-product-card')).toHaveCount(1)
  await faceRazors.evaluate(button => {
    const rail = button.closest('nav')
    rail.scrollLeft += button.getBoundingClientRect().left - rail.getBoundingClientRect().left - 40
    window.scrollTo({ top: window.scrollY + rail.getBoundingClientRect().top - 170, behavior: 'instant' })
  })
  const bounds = el => ({ x: el.scrollLeft, top: el.getBoundingClientRect().top, width: el.clientWidth })
  const before = await rail.evaluate(bounds)
  if (testInfo.project.name.includes('webkit')) await faceRazors.tap()
  else await faceRazors.click()
  await expect(faceRazors).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { name: 'Face Razor', exact: true })).toBeVisible()
  await expect(page.locator('.glory-product-card')).toHaveCount(1)
  const after = await rail.evaluate(bounds)
  expect(before.width).toBe(320)
  expect(after.x).toBeCloseTo(before.x, 0)
  expect(Math.abs(after.top - before.top)).toBeLessThan(2)
})

test('department pages show their own product types and filter results in scope', async ({ page, baseURL }, testInfo) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await installMocks(page)
  await page.setViewportSize(testInfo.project.name.includes('webkit')
    ? { width: 390, height: 844 }
    : { width: 1280, height: 850 })
  let lastRequest
  await page.route('**/api/products?**', route => {
    lastRequest = new URL(route.request().url()).searchParams
    const items = lastRequest.get('productType') === 'Cleanser'
      ? [{ ...listing, category: 'Skincare', productType: 'Cleanser', name: 'Daily Face Cleanser' }]
      : []
    return route.fulfill({ json: { items, pagination: { total: items.length, page: 1, pages: 1 } } })
  })
  await page.goto('/products', { waitUntil: 'commit' })
  const categories = page.getByRole('navigation', { name: 'Product categories', exact: true })
  await expect(categories.getByRole('button', { name: 'All beauty' })).toHaveAttribute('aria-pressed', 'true')
  await categories.getByRole('button', { name: 'Skincare', exact: true }).click()
  const skincare = page.getByRole('navigation', { name: 'Skincare product types' })
  await expect(skincare.getByRole('button', { name: 'All skincare' })).toHaveAttribute('aria-pressed', 'true')
  await expect(skincare.getByRole('button', { name: 'All beauty' })).toHaveCount(0)
  await expect(skincare.getByRole('button', { name: 'Body Care' })).toHaveCount(0)
  await skincare.getByRole('button', { name: 'Cleansers' }).click()
  await expect(page.getByText('Daily Face Cleanser', { exact: true })).toBeVisible()
  expect(lastRequest.get('category')).toBe('Skincare')
  expect(lastRequest.get('productType')).toBe('Cleanser')
  await skincare.getByRole('button', { name: 'All skincare' }).click()
  await expect.poll(() => lastRequest?.get('productType')).toBeNull()
  expect(lastRequest.get('category')).toBe('Skincare')

  for (const [category, type] of [
    ['Haircare', 'Shampoos'], ['Body Liquid', 'Body Oil'], ['Fragrance', 'Eau de Parfum'],
    ['Jewellery', 'Rings'], ['Nails', 'Press-on nails'], ['Scented Candles', 'Wax Melt'],
  ]) {
    await page.goto('/products?category=' + encodeURIComponent(category), { waitUntil: 'commit' })
    const rail = page.getByRole('navigation', { name: /product types/i })
    await expect(rail.getByRole('button', { name: type, exact: true })).toBeAttached()
    await expect(rail.getByRole('button', { name: 'All beauty' })).toHaveCount(0)
  }
})

test('catalogue filters, search and product deep links stay functional', async ({ page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/products?category=Haircare&productType=Conditioner')

  await expect(page.getByRole('heading', { name: 'Conditioner' })).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('combobox', { name: 'Product type', exact: true })).toHaveValue('Conditioner')
  await expect(page.getByLabel('Brand').locator('option[value="Launch Beauty"]')).toHaveCount(1)
  await page.getByLabel('Search products and brands').fill('Daily Moisture')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/q=Daily\+Moisture/)
  await page.getByText('Daily Moisture Conditioner', { exact: true }).first().click()
  await expect(page).toHaveURL(/\/products\/launch-listing$/)
  await expect(page.getByRole('heading', { name: 'Daily Moisture Conditioner' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Report listing/i })).toBeVisible()
})

test('marketplace picker keeps circular country flags and works on desktop and mobile', async ({ page }) => {
  await installMocks(page)
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 820 })
    await page.goto('/gb')
    if (width > 1024) {
      await page.getByRole('button', { name: /Change marketplace. Current marketplace United Kingdom/ }).click()
    } else {
      await page.getByRole('button', { name: 'Open navigation menu' }).click()
      const drawer = page.locator('.glory-mobile-drawer')
      const country = drawer.getByRole('button', { name: /Change country.*United Kingdom.*GBP/ })
      const saved = drawer.getByRole('link', { name: /^saved$/i })
      expect((await country.boundingBox()).y).toBeLessThan((await saved.boundingBox()).y)
      await country.click()
    }
    const dialog = page.getByRole('dialog', { name: 'Choose your marketplace' })
    await expect(dialog).toBeVisible()
    const usa = dialog.getByRole('button', { name: /United States/ })
    const flag = usa.locator('img')
    await expect.poll(() => flag.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true)
    await expect(flag).toHaveCSS('border-radius', '50%')
    const flagBounds = await flag.boundingBox()
    expect(flagBounds.width).toBe(flagBounds.height)
    const dialogBounds = await dialog.boundingBox()
    expect(dialogBounds.x).toBeGreaterThanOrEqual(0)
    expect(dialogBounds.x + dialogBounds.width).toBeLessThanOrEqual(width)
    await dialog.getByRole('searchbox', { name: 'Search countries' }).fill('USD')
    await expect(dialog.getByRole('button', { name: /United Kingdom/ })).toHaveCount(0)
    await usa.click()
    await expect(page).toHaveURL(/\/us$/)
    await expect(dialog).toHaveCount(0)
    if (width <= 1024) {
      await page.goto('/products?category=Body+Liquid')
      await page.getByRole('button', { name: 'Open navigation menu' }).click()
      const drawer = page.locator('.glory-mobile-drawer')
      await drawer.getByRole('link', { name: 'Glory United States home' }).click()
      await expect(page).toHaveURL(/\/us$/)
      await expect(drawer).toHaveCount(0)
    }
  }
})

test('hover keeps home card copy and country currencies readable', async ({ page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/ca', { waitUntil: 'domcontentloaded' })
  test.skip(!(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)), 'Hover requires a mouse')

  const category = page.locator('.glory-home-category-track a').first()
  await category.hover()
  await expect(category.locator('.glory-home-category-media')).toHaveCSS('outline-color', 'rgb(166, 58, 100)')

  const lightStory = page.locator('.glory-home-story.is-paper')
  await lightStory.hover()
  await expect(lightStory.locator('strong')).toHaveCSS('color', 'rgb(23, 21, 20)')
  await expect(lightStory.locator('small')).toHaveCSS('color', 'rgb(23, 21, 20)')
  await expect(lightStory.locator('b')).toHaveCSS('background-color', 'rgb(158, 40, 87)')

  const trigger = page.getByRole('button', { name: /Change marketplace. Current marketplace Canada/ })
  await trigger.hover()
  await expect(trigger).toHaveCSS('background-color', 'rgb(240, 239, 238)')
  await trigger.click()
  const picker = page.getByRole('dialog', { name: 'Choose your marketplace' })
  for (const currency of ['GBP', 'USD', 'CAD']) {
    const country = picker.getByRole('button', { name: new RegExp(currency) })
    await country.hover()
    await expect(country).toHaveCSS('background-color', 'rgb(240, 239, 238)')
    await expect(country.locator('small')).toHaveCSS('color', 'rgb(107, 83, 93)')
  }
})

test('one-letter navbar search shows suggestions and keeps the query on the results page', async ({ page }) => {
  await installMocks(page)
  await page.route('**/api/products/suggestions?*', route => {
    const params = new URL(route.request().url()).searchParams
    expect(params.get('q')).toBe('a')
    return route.fulfill({ json: {
      items: params.get('market') === 'GB' ? [{ ...listing, name: 'Aloe Cleanser' }] : []
    } })
  })
  await page.setViewportSize({ width: 1440, height: 820 })
  await page.goto('/gb')
  const search = page.getByRole('textbox', { name: 'Search products', exact: true })
  await search.fill('a')
  await expect(page.getByRole('link', { name: /Aloe Cleanser/ })).toBeVisible()
  await search.press('Enter')
  await expect(page).toHaveURL(/\/products\?q=a$/)
  await page.setViewportSize({ width: 375, height: 820 })
  await page.goto('/us')
  await page.getByRole('button', { name: 'Open search' }).click()
  await search.fill('a')
  await expect(page.getByText('No products match this search.')).toBeVisible()
})

test('a search with no local listings shows other markets and preserves original currency', async ({ page }) => {
  await installMocks(page)
  const product = {
    ...listing,
    marketCode: 'GB',
    currency: 'GBP',
    image: '/images/flags/gb.svg',
    imageProcessing: { cardImageUrl: '/missing-cutout.webp', processedImageUrl: '/missing-cutout.webp' }
  }
  await page.route('**/missing-cutout.webp', route => route.fulfill({ status: 404 }))
  await page.route('**/api/products/suggestions?*', route => {
    const { searchParams } = new URL(route.request().url())
    return route.fulfill({ json: { items: searchParams.get('market') === 'all' ? [product] : [] } })
  })
  await page.route('**/api/products?*', route => {
    const { searchParams } = new URL(route.request().url())
    const items = searchParams.get('market') === 'all' ? [product] : []
    return route.fulfill({ json: { items, pagination: { page: 1, pages: 1, total: items.length } } })
  })
  await page.setViewportSize({ width: 1440, height: 820 })
  await page.goto('/us')
  const trigger = page.getByRole('button', { name: /Current marketplace United States/ })
  await expect(trigger.locator('img')).toHaveCSS('object-fit', 'contain')
  const search = page.getByRole('textbox', { name: 'Search products', exact: true })
  await search.fill('daily conditioner')
  await expect(page.getByRole('link', { name: /Conditioner.*United Kingdom.*£24/ })).toBeVisible()
  await search.press('Enter')
  await expect(page.getByText(/These listings are from other marketplaces/)).toBeVisible()
  await expect(page.getByLabel('Search products and brands')).toHaveValue('daily conditioner')
  const card = page.locator('.glory-catalog-product-grid .glory-product-card')
  await expect(card).toContainText('Haircare · United Kingdom')
  await expect(card).toContainText('£24')
  await expect(card.locator('img')).toHaveAttribute('src', '/images/flags/gb.svg')
  await expect.poll(() => card.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
})

test('public help, policy and seller pages load their editorial art without overflowing', async ({ page }) => {
  await installMocks(page)
  for (const [route, image] of [
    ['/faq', 'shopping-help'],
    ['/seller-faq', 'seller-studio'],
    ['/paid-promotion-terms', 'paid-visibility'],
    ['/privacy', 'trust-and-privacy']
  ]) {
    await page.setViewportSize({ width: route === '/faq' ? 375 : 1440, height: 820 })
    await page.goto(route)
    const picture = page.locator('.glory-info-hero-art')
    await expect(picture).toHaveAttribute('src', `/images/editorial/${image}.webp`)
    await expect.poll(() => picture.evaluate(element => element.complete && element.naturalWidth > 0)).toBe(true)
    const box = await picture.boundingBox()
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width)
  }

  await page.goto('/seller-pricing')
  for (const [selector, asset] of [
    ['.glory-pricing-hero .glory-pricing-shell', 'seller-studio'],
    ['.glory-pricing-visibility .glory-pricing-heading', 'paid-visibility']
  ]) {
    await expect.poll(() => page.locator(selector).evaluate(element => getComputedStyle(element, '::after').backgroundImage)).toContain(`${asset}.webp`)
    const response = await page.request.get(`/images/editorial/${asset}.webp`)
    expect(response.headers()['content-type']).toContain('image/webp')
  }
})

test('legacy conversation links go to Glory support and messaging is absent from navigation', async ({ page }) => {
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), buyer)
  await installMocks(page, { profile: buyer })
  await page.goto('/messages?thread=confirmed-thread')
  await expect(page).toHaveURL(/\/contact$/)
  await expect(page.getByRole('heading', { name: 'Contact Glory' })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Open account menu' }).click()
  await expect(page.getByRole('link', { name: 'My Account', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open archived conversations' })).toHaveCount(0)
  await expect(page.locator('a[href="/messages"]')).toHaveCount(0)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  await expect(page.locator('a[href="/messages"]')).toHaveCount(0)
})

test('account deletion requires an emailed code before signing out', async ({ page }) => {
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), buyer)
  await installMocks(page, { profile: buyer })
  let sent = 0
  const attempts = []
  await page.route('**/api/users/privacy/deletion/start', route => {
    sent++
    return route.fulfill({ json: { message: 'We sent a deletion code to your account email.' } })
  })
  await page.route('**/api/users/privacy/deletion/confirm', route => {
    const { otp } = route.request().postDataJSON()
    attempts.push(otp)
    return otp === '123456'
      ? route.fulfill({ json: { message: 'Your Glory account has been deleted.' } })
      : route.fulfill({ status: 400, json: { message: 'Verification code is incorrect.' } })
  })
  await page.goto('/account')
  await page.getByRole('button', { name: 'Privacy', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Delete account', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Send deletion code' }).click()
  const code = page.getByLabel('Six-digit code')
  const confirm = page.getByRole('button', { name: 'Delete account', exact: true })
  await expect(code).toBeVisible()
  expect(sent).toBe(1)
  await expect(confirm).toBeDisabled()
  await code.fill('654321')
  await confirm.click()
  await expect(page.getByText('Verification code is incorrect.')).toBeVisible()
  await expect(page).toHaveURL(/\/account$/)
  await code.fill('123456')
  await confirm.click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByText('Your Glory account has been deleted.')).toBeVisible()
  expect(attempts).toEqual(['654321', '123456'])
})

test('a signed-in buyer uses the existing account to open a seller storefront', async ({ page }) => {
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), buyer)
  await installMocks(page, { profile: buyer })
  let setup
  await page.route('**/api/users/seller/setup', route => {
    setup = route.request().postDataJSON()
    return route.fulfill({ json: {
      ...buyer, isSeller: true, sellerProfile: { brandName: setup.brandName, marketCode: setup.marketCode },
    } })
  })
  await page.goto('/sell-on-glory')
  await expect(page).toHaveURL(/\/seller\/setup$/)
  await page.goto('/register?type=seller')
  await expect(page).toHaveURL(/\/seller\/setup$/)
  await page.goto('/seller/storefront-builder?campaign=homepage_hero_7&market=CA')
  await expect(page.getByRole('heading', { name: 'Start selling on Glory' })).toBeVisible()
  await expect(page.getByLabel('Marketplace', { exact: true })).toHaveValue('CA')
  await page.getByLabel('Brand name').fill('Buyer Beauty')
  await page.getByRole('button', { name: 'Continue to seller setup' }).click()
  await expect(page).toHaveURL(/\/seller\/storefront-builder\?campaign=homepage_hero_7&market=CA$/)
  expect(setup).toEqual({ brandName: 'Buyer Beauty', marketCode: 'CA' })
  const account = await page.evaluate(() => JSON.parse(localStorage.getItem('gloryUser')))
  expect(account._id).toBe(buyer._id)
  expect(account.isSeller).toBe(true)
})

test('seller cutout preview recovers when the first processed image request is pending', async ({ page }) => {
  const profile = makeSeller()
  const original = '/images/flags/gb.svg'
  const processed = '/test-seller-cutout.svg'
  const cardImage = '/test-seller-cutout-card.svg'
  const svg = {
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect x="10" y="10" width="20" height="20"/></svg>',
  }
  await page.addInitScript(user => localStorage.setItem('gloryUser', JSON.stringify(user)), profile)
  await installMocks(page, { profile })
  await page.route('**/api/upload', route => route.fulfill({ json: {
    url: original,
    imageProcessing: {
      originalImageUrl: original,
      sourcePublicId: 'glory-store/products/launch-seller/test-image',
      processedImageUrl: processed,
      cardImageUrl: cardImage,
      processingStatus: 'processing',
    }
  } }))
  let checks = 0
  await page.route(/\/test-seller-cutout\.svg(?:\?.*)?$/, route => {
    checks++
    if (checks === 1) return route.fulfill({ status: 423, headers: { 'cache-control': 'no-store' } })
    return route.fulfill(svg)
  })
  await page.route(/\/test-seller-cutout-card\.svg(?:\?.*)?$/, route => route.fulfill(svg))
  await page.goto('/seller')
  await page.getByRole('button', { name: 'Add Listing', exact: true }).click()
  await page.locator('.glory-upload-box input').setInputFiles({
    name: 'product.png',
    mimeType: 'image/png',
    buffer: Buffer.from('upload fixture'),
  })
  await expect(page.getByText('Preparing cutout…', { exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Glory optimised product preview' })).toBeVisible({ timeout: 12000 })
  await expect(page.getByRole('button', { name: 'Reprocess image' })).toBeEnabled()
  expect(checks).toBeGreaterThanOrEqual(2)
})

test('seller listing photo count requires a main photo and two distinct gallery photos', async ({ page }) => {
  const profile = makeSeller()
  await page.addInitScript(user => localStorage.setItem('gloryUser', JSON.stringify(user)), profile)
  await installMocks(page, { profile })
  const uploads = ['gb', 'us', 'gb', 'ca']
  const purposes = []
  await page.route('**/api/upload', route => {
    const url = `/images/flags/${uploads.shift()}.svg`
    const payload = route.request().postData()
    purposes.push(payload.includes('product_gallery') ? 'gallery' : 'primary')
    return route.fulfill({ json: { url } })
  })
  const choosePhoto = name => ({
    name: name + '.png',
    mimeType: 'image/png',
    buffer: Buffer.from(name),
  })

  await page.goto('/seller')
  await page.getByRole('button', { name: 'Add Listing', exact: true }).click()
  const gallery = page.getByRole('group', { name: 'Gallery photos' })
  const count = gallery.getByRole('status')
  await expect(count).toHaveText('0 of 3 required photos uploaded')
  await page.locator('.glory-upload-box input').setInputFiles(choosePhoto('front'))
  await expect(count).toHaveText('1 of 3 required photos uploaded')
  await gallery.locator('input').setInputFiles(choosePhoto('back'))
  await expect(count).toHaveText('2 of 3 required photos uploaded')
  await page.getByRole('button', { name: 'Submit Listing for Review' }).click()
  await expect(page.getByText('Upload a main photo and at least two other photos of the same product before submitting.')).toBeVisible()
  await gallery.locator('input').setInputFiles([choosePhoto('front again'), choosePhoto('side')])
  await expect(count).toHaveText('3 photos uploaded · Minimum met')
  await expect(gallery.getByRole('img', { name: /^Gallery \d+$/ })).toHaveCount(2)
  await gallery.getByRole('button', { name: 'Remove gallery image 2' }).click()
  await expect(count).toHaveText('2 of 3 required photos uploaded')
  expect(purposes).toEqual(['primary', 'gallery', 'gallery', 'gallery'])
})

test('Jewellery navigation opens the finished pieces catalogue with material filters', async ({ page, baseURL }, testInfo) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await installMocks(page)
  let requestParams
  await page.route('**/api/products?**', route => {
    const params = new URL(route.request().url()).searchParams
    if (params.get('category') === 'Jewellery') requestParams = params
    return route.fulfill({ json: { items: [], pagination: { total: 0, page: 1, pages: 1 } } })
  })
  const mobile = testInfo.project.name.includes('webkit')
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1040, height: 800 })
  await page.goto('/ca', { waitUntil: 'commit' })
  if (mobile) {
    await page.getByRole('button', { name: 'Open navigation menu' }).click()
    await page.getByRole('button', { name: 'Show jewellery product types' }).click()
  } else {
    await page.locator('.glory-navbar-desktop-links').getByRole('link', { name: 'JEWELLERY', exact: true }).hover()
  }
  const panel = page.locator(mobile ? '.glory-mobile-department-panel' : '.glory-desktop-department-panel')
  await expect(panel.getByRole('link', { name: 'Bangles', exact: true })).toBeVisible()
  await expect(panel.getByRole('link', { name: 'Gemstone jewellery', exact: true })).toHaveAttribute('href', '/products?category=Jewellery&material=gemstone')
  await panel.getByRole('link', { name: 'Diamond rings', exact: true }).click()
  await expect.poll(() => requestParams?.get('material')).toBe('diamond')
  expect(requestParams.get('market')).toBe('CA')
  expect(requestParams.get('productType')).toBe('Ring')
  await expect(page.getByRole('heading', { name: 'Ring', exact: true })).toBeVisible()
  if (mobile) await page.getByRole('button', { name: /^Filters/ }).click()
  await expect(page.getByRole('combobox', { name: 'Jewellery material' })).toHaveValue('diamond')
  await expect(page.getByRole('combobox', { name: /Product type/ }).getByRole('option', { name: 'Loose gemstone' })).toHaveCount(0)
})

test('sellers can choose Jewellery materials and a finished piece type', async ({ page, baseURL }) => {
  const profile = makeSeller()
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.addInitScript(user => localStorage.setItem('gloryUser', JSON.stringify(user)), profile)
  await installMocks(page, { profile })
  await page.goto('/seller', { waitUntil: 'commit' })
  await page.getByRole('button', { name: 'Add Listing', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Create listing' })
  await dialog.getByLabel('Category', { exact: true }).selectOption('Jewellery')
  await dialog.getByLabel('Product Type', { exact: true }).selectOption('Necklace')
  await dialog.getByRole('checkbox', { name: 'Gold plated', exact: true }).check()
  await expect(dialog.getByRole('checkbox', { name: 'Solid gold', exact: true })).not.toBeChecked()
  await expect(dialog.getByLabel('Item reference or lot code')).toBeVisible()
  await expect(dialog.getByLabel('Expiry or PAO')).toHaveCount(0)
  await dialog.getByLabel('Category', { exact: true }).selectOption('Haircare')
  await expect(dialog.getByRole('group', { name: 'Materials and stones' })).toHaveCount(0)
})

test('My Listings keeps a tall product photo inside its thumbnail frame', async ({ page, baseURL }) => {
  const profile = makeSeller()
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.addInitScript(user => localStorage.setItem('gloryUser', JSON.stringify(user)), profile)
  await installMocks(page, { profile })
  await page.route('**/api/products/mine', route => route.fulfill({ json: [{
    ...listing,
    name: 'Rosemary Hair Oil',
    image: '/images/products/mielle-rosemary-mint-oil.webp',
  }] }))

  await page.goto('/seller', { waitUntil: 'commit' })
  const frame = page.getByRole('row', { name: /Rosemary Hair Oil/ }).locator('.glory-dashboard-thumbnail')
  const photo = frame.locator('img')
  await photo.scrollIntoViewIfNeeded()
  await expect.poll(() => photo.evaluate(image => image.naturalHeight)).toBeGreaterThan(0)
  await expect(photo).toHaveCSS('object-fit', 'contain')
  const fits = await photo.evaluate(image => {
    const photo = image.getBoundingClientRect()
    const frame = image.parentElement.getBoundingClientRect()
    return photo.top >= frame.top && photo.bottom <= frame.bottom
      && photo.left >= frame.left && photo.right <= frame.right
  })
  expect(fits).toBe(true)
})

test('listing dialog keeps its controls visible and fits a small viewport', async ({ page }, testInfo) => {
  const profile = makeSeller()
  await page.addInitScript(user => localStorage.setItem('gloryUser', JSON.stringify(user)), profile)
  await installMocks(page, { profile })
  await page.setViewportSize(testInfo.project.name.includes('webkit')
    ? { width: 320, height: 568 }
    : { width: 910, height: 840 })
  await page.goto('/seller')
  const add = page.getByRole('button', { name: 'Add Listing', exact: true })
  await add.click()
  const dialog = page.getByRole('dialog', { name: 'Create listing' })
  const body = dialog.getByRole('region', { name: 'Listing form fields' })
  const submit = dialog.getByRole('button', { name: 'Submit Listing for Review' })
  const close = dialog.getByRole('button', { name: 'Close product form' })
  await expect(dialog).toBeInViewport()
  await expect(submit).toBeInViewport()
  await expect(close).toBeInViewport()
  const { x, y, width, height } = await dialog.boundingBox()
  const viewport = page.viewportSize()
  expect(x).toBeGreaterThanOrEqual(10)
  expect(y).toBeGreaterThanOrEqual(10)
  expect(x + width).toBeLessThanOrEqual(viewport.width - 10)
  expect(y + height).toBeLessThanOrEqual(viewport.height - 10)
  expect(await body.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  await body.evaluate(element => { element.scrollTop = element.scrollHeight })
  await expect(dialog.getByRole('heading', { name: 'Product options (optional)' })).toBeInViewport()
  await expect(close).toBeInViewport()
  await expect(submit).toBeInViewport()
  await submit.click()
  await expect(dialog.getByRole('alert')).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(add).toBeFocused()
})

test('unverified seller is gated while verified seller sees plans and cancelled checkout state', async ({ page }) => {
  const unverifiedSeller = makeSeller({ verified: false })
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), unverifiedSeller)
  await installMocks(page, { profile: unverifiedSeller })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/seller?campaign=homepage_hero_7')

  await expect(page).toHaveURL(/\/seller\/onboarding\?campaign=homepage_hero_7$/)
  await expect(page.getByRole('heading', { name: 'Set up your seller account' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Account security' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Photo ID' })).toBeDisabled()
  await expect(page.getByRole('button', { name: /Add Listing/ })).toHaveCount(0)
  await page.getByRole('link', { name: 'Open account security' }).click()
  await expect(page).toHaveURL(/\/account\?tab=security$/)

  await page.unroute('**/api/**')
  await installMocks(page, { profile: { ...unverifiedSeller, twoFactorEnabled: true } })
  await page.goto('/seller/onboarding')
  await expect(page.getByRole('heading', { name: 'Government photo ID' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start secure identity check' })).toBeDisabled()
  await page.getByRole('checkbox', { name: /I have read the privacy notice/ }).check()
  const identityButton = page.getByRole('button', { name: 'Start secure identity check' })
  await expect(identityButton).toBeEnabled()
  await expect(identityButton).toHaveCSS('border-radius', '7px')
  await expect(identityButton).toHaveCSS('padding-left', '18px')
  await expect(page.getByRole('button', { name: 'Business evidence' })).toBeDisabled()
  await page.route('**/api/stripe/seller/identity/session', route => route.fulfill({
    status: 503,
    json: {
      message: 'Photo ID verification is unavailable because Glory has not connected Stripe Identity yet.',
      requestId: 'test-identity-reference',
    },
  }))
  await identityButton.click()
  await expect(page.getByText(/Glory has not connected Stripe Identity yet/)).toContainText('test-identity-reference')
  await expect(identityButton).toBeEnabled()

  const verifiedSeller = makeSeller()
  await page.evaluate(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), verifiedSeller)
  await page.unroute('**/api/**')
  await installMocks(page, { profile: verifiedSeller })
  await page.goto('/seller?membership=cancelled')
  await expect(page.getByText('Checkout was cancelled. Nothing was charged and your current seller access has not changed.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Scale' })).toBeVisible()
  await expect(page.getByText('£149.00', { exact: true })).toBeVisible()
})

test('admin document review keeps readable rows and separate actions on desktop and mobile', async ({ page, baseURL }, testInfo) => {
  const admin = { ...makeSeller(), _id: 'launch-admin', name: 'Glory Admin', isAdmin: true }
  const account = makeSeller()
  account.name = 'Amelia Reed'
  account.email = 'seller@example.com'
  account.sellerProfile.verificationStatus = 'pending'
  account.sellerProfile.documents = [
    { _id: 'business-doc', type: 'business', kind: 'sole_trader_declaration', status: 'pending' },
    { _id: 'address-doc', type: 'address', kind: 'utility_bill', status: 'pending' },
    { _id: 'tax-doc', type: 'tax', kind: 'tax_registration', status: 'approved' },
  ]
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.addInitScript(profile => {
    localStorage.setItem('gloryUser', JSON.stringify(profile))
    localStorage.setItem('gloryCookieConsent', JSON.stringify({ essential: true, analytics: false }))
    window.open = () => null
  }, admin)
  await installMocks(page, { profile: admin })
  await page.route('**/api/admin/users', route => route.fulfill({ json: [account] }))
  await page.route('**/api/admin/users/*/documents/business-doc', route => {
    const payload = route.request().postDataJSON()
    expect(payload.status).toBe('approved')
    account.sellerProfile.documents[0].status = payload.status
    return route.fulfill({ json: { message: 'Document reviewed' } })
  })
  const mobile = testInfo.project.name.includes('webkit')
  await page.setViewportSize(mobile ? { width: 375, height: 812 } : { width: 1280, height: 900 })
  await page.goto('/admin', { waitUntil: 'commit' })
  const activeTab = page.getByRole('tab', { name: 'Overview' })
  await activeTab.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Reports' })).toBeFocused()
  await page.getByRole('tab', { name: 'Users', exact: true }).click()
  const seller = page.getByRole('article', { name: 'Amelia Reed' })
  await seller.locator('summary').click()
  const evidence = seller.getByRole('list', { name: 'Verification documents' })
  await expect(evidence.getByRole('listitem')).toHaveCount(3)
  const row = evidence.getByRole('listitem').filter({ hasText: 'Sole trader declaration' })
  const open = row.getByRole('button', { name: 'Open Business evidence document' })
  const approve = row.getByRole('button', { name: 'Approve Business evidence' })
  const reject = row.getByRole('button', { name: 'Reject Business evidence' })
  await expect(open).toBeVisible()
  const approveBounds = await approve.boundingBox()
  const rejectBounds = await reject.boundingBox()
  expect(approveBounds.height).toBeGreaterThanOrEqual(44)
  expect(rejectBounds.x - (approveBounds.x + approveBounds.width)).toBeGreaterThanOrEqual(8)
  expect(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth)).toBe(true)
  if (!mobile && process.env.GLORY_ADMIN_PREVIEW) await page.screenshot({ path: process.env.GLORY_ADMIN_PREVIEW })
  page.once('dialog', dialog => dialog.accept('Sample review'))
  await approve.click()
  await expect(row.getByText('Approved', { exact: true })).toBeVisible()
  await expect(approve).toHaveCount(0)
})

test('administrator sees safety SLA and neutral review detection queues', async ({ page }) => {
  const admin = { ...makeSeller(), _id: 'launch-admin', name: 'Glory Admin', email: 'admin@example.com', isAdmin: true }
  await page.addInitScript(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), admin)
  await installMocks(page, { profile: admin })
  await page.setViewportSize({ width: 1024, height: 900 })
  await page.goto('/admin')

  await page.getByRole('tab', { name: 'reports' }).click()
  await expect(page.getByText('critical', { exact: true })).toBeVisible()
  await expect(page.getByText(/on track/i)).toBeVisible()
  await page.getByRole('tab', { name: 'reviews' }).click()
  await expect(page.getByText('The packaging did not match the listing photos.')).toBeVisible()
  await expect(page.getByText('new account')).toBeVisible()
  await expect(page.getByText('verified interaction')).toBeVisible()
})

test('catalogue failure and expired session have clear recovery behaviour', async ({ page }) => {
  await installMocks(page, { productFailure: true })
  await page.goto('/')
  await expect(page.getByText('The live edit is taking a short pause.').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again' }).first()).toBeVisible()

  await page.unroute('**/api/**')
  await page.evaluate(profile => localStorage.setItem('gloryUser', JSON.stringify(profile)), buyer)
  await installMocks(page, { profile: buyer, expired: true })
  await page.goto('/account')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByText('Welcome back', { exact: true })).toBeVisible()
})

test('keyboard users can reach the main navigation and form controls', async ({ browserName, page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/register')
  if (browserName === 'webkit') {
    await page.locator('.glory-skip-link').focus()
  } else {
    await page.keyboard.press('Tab')
  }
  await expect(page.locator('.glory-skip-link')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#glory-main')).toBeFocused()
  await page.getByPlaceholder('Your full name').focus()
  await page.keyboard.type('Keyboard User')
  await expect(page.getByPlaceholder('Your full name')).toHaveValue('Keyboard User')
})

test('customers can rate a product on mobile and see its moderation status', async ({ page }) => {
  await installMocks(page, { profile: buyer })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/reviews/' + listing._id + '/mine', route => route.fulfill({ json: null }))
  await page.route('**/api/reviews/' + listing._id, route => {
    if (route.request().method() !== 'POST') return route.fulfill({ json: [] })
    const review = route.request().postDataJSON()
    expect(review).toEqual({ rating: 4, comment: '' })
    return route.fulfill({ status: 201, json: { ...review, status: 'pending', _id: 'test-review' } })
  })
  await page.goto('/products/' + listing._id, { waitUntil: 'domcontentloaded' })
  await page.getByRole('tab', { name: /Reviews/ }).click()
  const submit = page.getByRole('button', { name: 'Submit review' })
  await expect(submit).toBeDisabled()
  await page.getByRole('button', { name: '4 stars' }).click()
  await submit.click()
  await expect(page.getByText('4 out of 5 stars · Awaiting moderation')).toBeVisible()
  await expect(page.getByText('No reviews yet.')).toBeVisible()
})

test('Enore opens a one-page preview with section navigation and no purchase actions', async ({ page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/products?*', route => route.fulfill({ json: {
    items: [
      { ...listing, _id: '6a1aec0cfab7706bebb46e1f', name: 'Rosemary Mint Hair Growth Oil', brand: 'Mielle' },
      { ...listing, _id: '6a1aec0cfab7706bebb46e22', name: 'Curl Defining Cream', brand: 'Cantu' },
      { ...listing, _id: '6a1aec0cfab7706bebb46e32', name: 'African Black Soap Body Wash', brand: 'Shea Moisture', category: 'Body Liquid' }
    ]
  } }))
  await page.goto('/storefront/enore', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { name: 'Enore', exact: true })).toBeVisible({ timeout: 20000 })
  await page.getByRole('link', { name: 'Shop products', exact: true }).click()
  await expect(page).toHaveURL(/#storefront-products$/)
  await expect(page.locator('#storefront-products')).toBeFocused()
  await expect.poll(() => page.locator('#storefront-products').evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(200)
  await page.getByRole('navigation', { name: 'Store sections' }).getByRole('link', { name: 'Our story' }).click()
  await expect(page).toHaveURL(/#storefront-story$/)
  await expect(page.locator('#storefront-Haircare')).not.toContainText('Body Wash')
  await expect(page.locator('#storefront-Body\\ Liquid')).toContainText('Body Wash')
  const track = page.locator('#storefront-products .glory-home-product-track')
  await expect.poll(() => track.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
  await page.locator('#storefront-products').getByRole('button', { name: 'Next products' }).click()
  await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
  await expect(page.locator('#storefront-products')).toContainText('Rosemary Mint Hair Growth Oil')
  await expect(page.locator('main').getByRole('button', { name: /Add to cart/ })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('seller can preview and save independent storefront layouts and motion', async ({ page }) => {
  const profile = makeSeller()
  await installMocks(page, { profile })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/products/mine*', route => route.fulfill({ json: [
    { ...listing, marketCode: 'GB' },
    { ...listing, marketCode: 'GB', _id: 'another', category: 'Skincare', name: 'Moisturiser' }
  ] }))
  await page.route('**/api/users/seller-profile', route => route.fulfill({ json: {
    ...profile, sellerProfile: { ...profile.sellerProfile, ...route.request().postDataJSON() }
  } }))
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: {
    ...sellerStatus, storefront: { enabled: true, active: false, currency: 'GBP',
      terms: [{ months: 3, feeMinor: 10000 }, { months: 6, feeMinor: 18000 }, { months: 12, feeMinor: 32000 }] }
  } }))
  await page.goto('/seller/storefront-builder?campaign=homepage_hero_7&market=GB', { waitUntil: 'commit' })
  await page.getByRole('radio', { name: /6 months/ }).check({ timeout: 20000 })
  await expect(page.getByRole('button', { name: /Save and pay/ })).toContainText('£180.00')
  await expect(page.getByLabel('Publish my storefront on Glory')).toBeDisabled()
  await expect(page.getByLabel('Upload hero image')).toBeVisible({ timeout: 20000 })
  for (const theme of ['Black', 'White', 'Cream', 'Sage', 'Gold']) {
    await page.getByRole('radio', { name: theme, exact: true }).check()
    await expect(page.locator('.glory-storefront-banner')).toHaveClass(new RegExp('theme-' + theme.toLowerCase()))
    if (theme === 'Black') await expect(page.locator('.glory-storefront-banner')).toHaveCSS('background-color', 'rgb(23, 23, 23)')
    if (theme === 'Gold') await expect(page.locator('.glory-storefront-banner')).toHaveCSS('background-color', 'rgb(250, 240, 217)')
  }
  const photo = { name: 'banner.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64') }
  await page.getByLabel('Upload hero image').setInputFiles(photo)
  await expect.poll(() => page.getByAltText('Storefront banner preview').evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('details[open] select')).toHaveCSS('padding-right', '46px')
  await expect(page.getByRole('link', { name: 'Continue to campaign setup' })).toHaveCSS('padding-left', '24px')
  await page.getByRole('group', { name: 'Hero banner layout' }).getByRole('button', { name: 'bold' }).click()
  await page.locator('summary').filter({ hasText: 'Our story' }).click()
  await page.getByLabel('Upload story image').setInputFiles(photo)
  await page.locator('#storefront-story').fill('We make small batches in London.')
  await expect.poll(() => page.locator('.glory-storefront-story-image').evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.glory-storefront-story')).toContainText('We make small batches in London.')
  await page.getByLabel('Category rows').selectOption('Haircare')
  await page.getByLabel('Category rows').selectOption('Skincare')
  await page.getByRole('button', { name: 'Move Skincare up' }).click()
  await page.locator('summary').filter({ hasText: 'Skincare' }).click()
  const options = page.locator('details[open]')
  await options.getByRole('button', { name: 'editorial' }).click()
  await options.getByLabel('Motion').selectOption('rise')
  await expect(page.locator('#storefront-Skincare')).toHaveClass(/layout-editorial motion-rise/)
  await expect(page.locator('.glory-storefront-banner')).toHaveClass(/layout-bold/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  const saved = page.waitForRequest(request => request.url().endsWith('/users/seller-profile') && request.method() === 'PUT')
  await page.getByRole('button', { name: 'Save storefront' }).click()
  expect((await saved).postDataJSON()).toMatchObject({
    storefrontTheme: 'gold',
    storefrontStory: 'We make small batches in London.',
    storefrontCategories: ['Skincare', 'Haircare'],
    storefrontLayouts: { hero: 'bold', Skincare: 'editorial' },
    storefrontMotion: { Skincare: 'rise' }
  })
})

test('real storefronts replace previews and remain discoverable beyond the first eight', async ({ page }) => {
  const listings = Array.from({ length: 10 }, (_, i) => ({
    ...listing, brand: 'Brand ' + i, _id: 'item-' + i, category: i < 5 ? 'Haircare' : 'Skincare',
    seller: { _id: 'seller-' + i, sellerProfile: { storefrontPublished: true, storefrontMarket: 'GB', storefrontExpiresAt: '2099-01-01', storeName: 'Brand ' + i } }
  }))
  await installMocks(page, { listings })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/brands', { waitUntil: 'commit' })
  await expect(page.locator('.glory-brands-feature-track .glory-brand-card')).toHaveCount(8, { timeout: 20000 })
  await expect(page.locator('.glory-brand-preview-card')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Skincare brands' }).locator('article')).toHaveCount(5)
  await expect(page.locator('#brand-directory article')).toHaveCount(10)
  await page.getByRole('searchbox', { name: 'Find a brand' }).fill('Brand 9')
  await expect(page.locator('#brand-directory article')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('regional ad placements show hero videos, sponsored cards and every paid brand', async ({ page }) => {
  await installMocks(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/marketplace/markets*', route => route.fulfill({ json: { items: [{ code: 'NG' }] } }))
  await page.route('**/api/promotions/homepage?*', route => {
    const marketCode = new URL(route.request().url()).searchParams.get('market')
    const items = ['homepage_hero', 'homepage_hero', 'homepage_video', 'homepage_featured'].map((placement, index) => ({
      id: String(index), placement, endsAt: '2099-01-01T00:00:00Z',
      listing: { ...listing, marketCode, seller: { _id: 'seller-' + index, sellerProfile: { storeName: marketCode + ' Studio ' + index } } },
      creative: index === 3 ? null : { type: 'video', mediaUrl: '/sample.webm', headline: 'Beauty edit' }
    }))
    return route.fulfill({ json: { items } })
  })
  for (const region of ['gb', 'us', 'ca', 'ng']) {
    await page.goto('/' + region, { waitUntil: 'commit' })
    const slides = page.getByRole('navigation', { name: 'Homepage hero slides' })
    await expect(slides).toContainText(region.toUpperCase() + ' Studio 0', { timeout: 20000 })
    await slides.getByRole('button', { name: /Studio 0/ }).click()
    await expect(page.locator('.glory-opening-track video[controls]')).toHaveCount(2)
    await expect(page.locator('.glory-sponsored-track video[controls]')).toHaveCount(1)
    await expect(page.locator('.glory-sponsored-track .glory-sponsored-card')).toHaveCount(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await page.getByRole('link', { name: 'Shop Brands', exact: true }).first().click()
    await expect(page.locator('.glory-brands-feature-track .glory-sponsored-card')).toHaveCount(4)
  }
})
