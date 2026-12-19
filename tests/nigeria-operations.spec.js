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
