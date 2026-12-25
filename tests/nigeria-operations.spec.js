const { test, expect: baseExpect } = require('@playwright/test')
const expect = baseExpect.configure({ timeout: 20000 })

test('Nigeria is discoverable as a pre-launch marketplace', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.route('**/api/**', route => route.fulfill({ json: {} }))
  await page.route('**/api/users/{profile,refresh}', route => route.fulfill({ status: 401, json: {} }))
  await page.goto('/ng', { waitUntil: 'commit' })
  await expect(page).toHaveURL(/\/coming-soon\/nigeria$/)
  await expect(page.getByRole('heading', { name: 'Nigeria is coming to Glory.' })).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('button', { name: 'Regional staff sign in' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Browse an open market' })).toBeVisible()
})

test('an open Nigeria market loads only the local catalogue in naira', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.route('**/api/**', route => route.fulfill({ json: {} }))
  await page.route('**/api/users/{profile,refresh}', route => route.fulfill({ status: 401, json: {} }))
  await page.route('**/api/marketplace/markets', route => route.fulfill({ json: { items: [{ code: 'NG' }] } }))
  const listing = {
    _id: 'nigerian-hair-oil', name: 'Rosemary Hair Oil', brand: 'Test Lagos Studio',
    category: 'Haircare', marketCode: 'NG', price: 12500, currency: 'NGN', countInStock: 3
  }
  await page.route('**/api/products?**', route => {
    expect(new URL(route.request().url()).searchParams.get('market')).toBe('NG')
    return route.fulfill({ json: { items: [listing], pagination: { total: 1, pages: 1 } } })
  })
  await page.goto('/ng', { waitUntil: 'commit' })
  await expect(page.locator('.glory-home-page')).toHaveAttribute('data-market', 'ng')
  const card = page.locator('article').filter({ hasText: 'Rosemary Hair Oil' }).first()
  await expect(card).toContainText('₦12,500')
  await expect(card.getByRole('button', { name: /add to cart/i })).toHaveCount(0)
  await expect(page).toHaveURL(/\/ng$/)
})


test('Nigeria menu links open local previews and provide a path out of empty filters', async ({ page, baseURL, isMobile }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.route('**/api/**', route => route.fulfill({ json: {} }))
  await page.route('**/api/users/{profile,refresh}', route => route.fulfill({ status: 401, json: {} }))
  await page.route('**/api/marketplace/markets', route => route.fulfill({ json: { items: [{ code: 'NG' }] } }))
  const listing = {
    _id: 'body-wash-preview', name: 'Body Wash Preview', category: 'Body Liquid', productType: 'Body Wash',
    brand: 'Example', marketCode: 'NG', currency: 'NGN', price: null, catalogueReferenceId: 'launch-body-wash'
  }
  await page.route('**/api/products?**', route => {
    const params = new URL(route.request().url()).searchParams
    expect(params.get('market')).toBe('NG')
    const matchesCategory = !params.has('category') || params.get('category') === listing.category
    const matchesType = !params.has('productType') || params.get('productType') === listing.productType
    const items = matchesCategory && matchesType ? [listing] : []
    return route.fulfill({ json: { items, pagination: { total: items.length, pages: 1 } } })
  })

  await page.goto('/ng', { waitUntil: 'commit' })
  if (isMobile) {
    await page.getByRole('button', { name: 'Open navigation menu' }).click()
    await page.getByRole('button', { name: 'Show body care product types' }).click()
  } else {
    const trigger = page.getByRole('button', { name: 'body care product types' })
    await trigger.hover()
    await expect(trigger).toHaveCSS('background-color', 'rgb(240, 239, 238)')
  }

  await page.getByRole('link', { name: 'Body wash', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Body Wash', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: listing.name })).toBeVisible()
  await expect(page.getByText('Catalogue preview', { exact: true })).toBeVisible()
  await page.getByRole('navigation', { name: 'Body Liquid product types' }).getByRole('button', { name: 'Shower Gel' }).click()
  await expect(page.getByText('No matching products in Nigeria yet.')).toBeVisible()
  await page.getByRole('link', { name: 'Browse all body liquid' }).click()
  await expect(page.getByRole('link', { name: listing.name })).toBeVisible()
})

test('Nigeria keeps foreign prices out of saved products, carts, and direct product links', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.route('**/api/**', route => route.fulfill({ json: {} }))
  await page.route('**/api/users/{profile,refresh}', route => route.fulfill({ status: 401, json: {} }))
  await page.route('**/api/marketplace/markets', route => route.fulfill({ json: { items: [{ code: 'NG' }] } }))
  const local = {
    _id: 'local-comb', name: 'Nigeria comb', brand: 'Local brand',
    category: 'Haircare', marketCode: 'NG', currency: 'NGN', price: 5000, countInStock: 3
  }
  const foreign = { ...local, _id: 'uk-comb', name: 'UK comb', marketCode: 'GB', currency: 'GBP', price: 5 }
  await page.addInitScript(({ local, foreign }) => {
    localStorage.setItem('gloryWishlist', JSON.stringify([local._id, foreign._id]))
    localStorage.setItem('gloryCart', JSON.stringify([{ ...foreign, quantity: 1 }]))
  }, { local, foreign })
  await page.route('**/api/products?**', route => route.fulfill({
    json: { items: [local], pagination: { total: 1, pages: 1 } }
  }))
  await page.route('**/api/products/uk-comb?**', route => {
    expect(new URL(route.request().url()).searchParams.get('market')).toBe('NG')
    return route.fulfill({ status: 404, json: { message: 'Product not found' } })
  })

  await page.goto('/ng', { waitUntil: 'commit' })
  await expect(page.locator('.glory-home-page')).toHaveAttribute('data-market', 'ng')
  await page.goto('/wishlist', { waitUntil: 'commit' })
  await expect(page.getByRole('main').getByText(/^₦5,000(?:\.00)?$/)).toBeVisible()
  await expect(page.getByRole('main').getByText('UK comb', { exact: true })).toHaveCount(0)
  await page.goto('/cart', { waitUntil: 'commit' })
  await expect(page.getByText('Your cart is empty.')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('gloryCart'))[0].currency)).toBe('GBP')
  await page.goto('/products/uk-comb', { waitUntil: 'commit' })
  await expect(page.getByText('Product not found', { exact: true })).toBeVisible()
})

test('Nigeria places sponsored storefronts below the hero and links brands to their own stores', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.route('**/api/**', route => route.fulfill({ json: {} }))
  await page.route('**/api/users/{profile,refresh}', route => route.fulfill({ status: 401, json: {} }))
  await page.route('**/api/marketplace/markets', route => route.fulfill({ json: { items: [{ code: 'NG' }] } }))

  const sellerId = '000000000000000000000123'
  const listing = {
    _id: '000000000000000000000124', name: 'Wide-tooth comb', brand: 'Lagos Curl Studio',
    category: 'Haircare', marketCode: 'NG', currency: 'NGN', price: 8000, countInStock: 5,
    seller: { _id: sellerId, sellerProfile: { storeName: 'Lagos Curl Studio', storefrontPublished: true } }
  }
  const organicSellerId = '000000000000000000000125'
  const organicListing = {
    ...listing, _id: '000000000000000000000126', brand: 'Ikeja Hair Studio',
    seller: { _id: organicSellerId, sellerProfile: { storeName: 'Ikeja Hair Studio', storefrontPublished: true } }
  }
  let showBrand = false
  await page.route('**/api/products?**', route => route.fulfill({
    json: { items: showBrand ? [listing, organicListing] : [], pagination: { total: showBrand ? 2 : 0, pages: 1 } }
  }))
  await page.route('**/api/promotions/homepage?**', route => route.fulfill({
    json: { items: showBrand ? [{
      id: 'ng-sponsored-row', placement: 'homepage_featured', endsAt: new Date(Date.now() + 60000).toISOString(), listing
    }] : [] }
  }))
  await page.route('**/api/promotions/storefront/' + organicSellerId + '?**', route => {
    expect(new URL(route.request().url()).searchParams.get('market')).toBe('NG')
    return route.fulfill({ json: { store: { name: organicListing.brand, marketCode: 'NG' }, items: [organicListing], pagination: { total: 1, pages: 1 } } })
  })
  await page.route('**/api/marketplace/config?**', route => route.fulfill({
    json: { marketCode: 'NG', currency: 'NGN', promotionBillingEnabled: false, promotionPlans: [{
      code: 'homepage_spotlight_7', placement: 'homepage_featured', currency: 'NGN', feeMinor: 500000,
      label: 'Homepage Spotlight', durationDays: 7, tier: 'regular'
    }] }
  }))

  await page.goto('/ng', { waitUntil: 'commit' })
  const consent = page.getByRole('button', { name: 'Essential only' })
  await consent.click()
  const placement = page.locator('.glory-opening-slider + .glory-home-sponsored')
  await expect(placement.getByRole('heading', { name: 'Feature your storefront' })).toBeVisible()
  await placement.getByRole('link', { name: 'Explore advertising' }).click()
  await expect(page).toHaveURL(/\/advertise\?market=NG$/)
  for (const name of ['Homepage hero carousel', 'Sponsored row', 'Video in the sponsored row']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  await expect(page.getByText(/Checkout is currently unavailable in Nigeria/i)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Build your storefront' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Choose Homepage Spotlight for 7 days at ₦5,000/ })).toHaveAttribute('href', '/seller/storefront-builder?campaign=homepage_spotlight_7&market=NG')

  await page.goto('/ng', { waitUntil: 'commit' })
  await page.getByRole('link', { name: 'Shop Brands', exact: true }).first().click()
  const feature = page.getByRole('group', { name: 'Featured storefronts' })
  await expect(feature.getByText('Preview', { exact: true })).toHaveCount(4)
  await feature.getByRole('link', { name: /Enore.*coming soon/ }).click()
  await expect(page.getByRole('heading', { name: 'Coming soon' })).toBeVisible()

  showBrand = true
  await page.goto('/ng', { waitUntil: 'commit' })
  await expect(placement.getByRole('heading', { name: 'Sponsored storefronts' })).toBeVisible()
  const sponsored = placement.getByRole('link', { name: /Lagos Curl Studio/ })
  await expect(sponsored).toHaveAttribute('href', '/storefront/' + sellerId + '?market=NG')
  await page.getByRole('link', { name: 'Shop Brands', exact: true }).first().click()
  await expect(feature.getByText('Preview', { exact: true })).toHaveCount(0)
  await expect(feature.getByRole('link', { name: /Lagos Curl Studio/ })).toHaveAttribute('href', '/storefront/' + sellerId + '?market=NG')
  await feature.getByRole('link', { name: 'Ikeja Hair Studio', exact: true }).click()
  await expect(page.getByRole('heading', { name: organicListing.brand, exact: true, level: 1 })).toBeVisible()
})

test('a Nigeria manager submits a readiness reference and sees it await review', async ({ page, baseURL }) => {
  const profile = { _id: 'nigeria-manager', name: 'Nigeria Manager', verificationReviewerAccount: true }
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.route('**/api/**', route => route.fulfill({ json: {} }))
  await page.route('**/api/users/profile', route => route.fulfill({ json: profile }))
  await page.route('**/api/users/csrf', route => route.fulfill({ json: { csrfToken: 'regional-test' } }))
  let submitted = false
  await page.route('**/api/admin/regional-operations', route => route.fulfill({ json: { sellerMarkets: [], markets: [{
    code: 'NG', name: 'Nigeria', currency: 'NGN', roles: ['regional_manager'],
    requirements: [{
      key: 'entity', label: 'Local entity and signing authority', status: submitted ? 'submitted' : 'not_started',
      revision: submitted ? 1 : 0, ...(submitted && { reference: 'NG-REG-001' })
    }]
  }] } }))
  await page.route('**/api/admin/regional-operations/NG/requirements/entity', route => {
    expect(route.request().postDataJSON()).toEqual({ action: 'submit', revision: 0, reference: 'NG-REG-001' })
    submitted = true
    return route.fulfill({ json: { status: 'submitted', revision: 1 } })
  })
  await page.goto('/admin/regional-operations', { waitUntil: 'commit' })
  await page.getByLabel('Private record reference').fill('NG-REG-001')
  await page.getByRole('button', { name: 'Submit for review' }).click()
  await expect(page.getByText('Awaiting review')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Approve requirement' })).toHaveCount(0)
})

test('Nigeria checkout submits the quoted naira price and the Nigerian address only', async ({ page, baseURL }) => {
  const buyer = { _id: 'buyer', name: 'Example Buyer', email: 'buyer@example.test' }
  const listing = { _id: '605bcca50301b661a8a5d961', marketCode: 'NG', currency: 'NGN', price: 5000, quantity: 2, name: 'Comb' }
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.route('**/api/**', route => route.fulfill({ json: {} }))
  await page.route('**/api/users/profile', route => route.fulfill({ json: buyer }))
  await page.route('**/api/users/csrf', route => route.fulfill({ json: { csrfToken: 'regional-test' } }))
  await page.route('**/api/marketplace/markets', route => route.fulfill({ json: { items: [{ code: 'NG' }] } }))
  await page.route('**/api/marketplace/config?**', route => route.fulfill({ json: { marketCode: 'NG', directCheckoutEnabled: true } }))
  await page.route('**/api/paystack/quote', route => route.fulfill({ json: { totalPrice: 10000, shippingPrice: 0, currency: 'NGN', compatibleMethods: ['card'] } }))
  await page.route('**/api/paystack/orders', route => route.fulfill({ json: { url: '/account' } }))
  await page.addInitScript(item => {
    localStorage.setItem('gloryCart', JSON.stringify([item, { ...item, _id: 'uk', currency: 'GBP', marketCode: 'GB' }]))
  }, listing)
  await page.goto('/ng', { waitUntil: 'commit' })
  await expect(page.locator('.glory-home-page')).toHaveAttribute('data-market', 'ng')
  await page.goto('/cart', { waitUntil: 'commit' })
  await page.getByRole('link', { name: 'Go to checkout' }).click()
  const pay = page.getByRole('button', { name: /Pay ₦10,000.*with Paystack/ })
  await expect(pay).toBeVisible()
  for (const [name, value] of Object.entries({
    'Full name': 'Example Buyer', 'Street address': '1 Main Street', 'City or town': 'Ikeja',
    State: 'Lagos', 'Postal code': '100001', 'Phone number': '+2348012345678'
  })) await page.getByLabel(name, { exact: true }).fill(value)
  const request = page.waitForRequest('**/api/paystack/orders')
  await pay.click()
  const body = (await request).postDataJSON()
  expect(body.orderItems).toEqual([{ product: listing._id, quantity: 2 }])
  expect(body.totalPrice).toBe(10000)
  expect(body.shippingAddress.country).toBe('Nigeria')
  expect(body.paymentMethod).toBe('Paystack')
})

test('the bare domain uses the visitor country until a shopper chooses a market', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ json: {} }))
  await page.route('**/api/marketplace/markets', route => route.fulfill({ json: { items: [{ code: 'NG' }] } }))
  await page.route('**/api/users/{profile,refresh}', route => route.fulfill({ status: 401, json: {} }))
  await page.route(url => url.pathname === '/', async route => {
    if (!route.request().isNavigationRequest()) return route.continue()
    const response = await route.fetch()
    const body = (await response.text()).replace('</head>', '<meta name="glory-home-market" content="CA"></head>')
    await route.fulfill({ response, body })
  })
  await page.goto('/?ref=shop#new')
  await expect(page).toHaveURL(/\/ca\?ref=shop#new$/)
  await page.goto('/us')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('gloryMarketCode'))).toBe('US')
  await page.goto('/')
  await expect(page).toHaveURL(/\/us$/)
})
