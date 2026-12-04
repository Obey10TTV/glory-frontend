const { expect, test } = require('@playwright/test')

const id = '605bcca50301b661a8a5d930'
const buyer = { _id: id, name: 'Audit Buyer', isSeller: false }
const product = {
  _id: id, name: 'Audit Serum', brand: 'Audit Beauty', category: 'Skincare',
  description: 'Sample beauty listing', marketCode: 'GB', currency: 'GBP', price: 12, countInStock: 6
}

async function mocks(page, account = null) {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/users/csrf')) return route.fulfill({ json: { csrfToken: 'test-csrf' } })
    if (path.endsWith('/users/profile')) return account ? route.fulfill({ json: account }) : route.fulfill({ status: 401, json: {} })
    if (path.includes('/products/' + id)) return route.fulfill({ json: product })
    if (path.endsWith('/products')) return route.fulfill({ json: { items: [product], pagination: { total: 1, pages: 1 } } })
    return route.fulfill({ json: { items: [] } })
  })
}

test('analytics starts with opt-in and stops when analytics is turned off', async ({ page }) => {
  await mocks(page)
  const recorded = []
  await page.route('**/api/analytics/page-view', route => {
    recorded.push(route.request().postDataJSON())
    return route.fulfill({ status: 204 })
  })
  await page.goto('/faq', { waitUntil: 'commit' })
  await page.getByRole('button', { name: 'Essential only' }).click()
  await page.goto('/contact', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { name: 'Contact Glory' })).toBeVisible()
  expect(recorded).toEqual([])

  await page.getByRole('button', { name: 'Manage cookies' }).click()
  await page.getByRole('checkbox', { name: /Analytics/ }).check()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect.poll(() => recorded).toEqual([{ page: 'help' }])
  await page.getByRole('button', { name: 'Manage cookies' }).click()
  await page.getByRole('checkbox', { name: /Analytics/ }).uncheck()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.goto('/advertise', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { name: 'Advertise on Glory' })).toBeVisible()
  expect(recorded).toEqual([{ page: 'help' }])
})

test('unknown URLs lead to a useful page and exclude it from indexing', async ({ page }) => {
  await mocks(page)
  await page.goto('/path-that-does-not-exist', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex,nofollow')
  await expect(page.getByRole('link', { name: 'Browse beauty products' })).toHaveAttribute('href', '/products')
})

test('header icons and underlined actions stay plain on hover while shopping buttons highlight', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'The WebKit project emulates mobile touch.')
  await mocks(page, buyer)
  await page.addInitScript(() => localStorage.setItem('gloryCookieConsent', JSON.stringify({ analytics: false })))
  await page.goto('/products/' + id)
  const style = target => target.evaluate(element => {
    const css = getComputedStyle(element)
    return { background: css.backgroundColor, color: css.color, radius: css.borderRadius }
  })
  for (const control of [
    page.getByRole('button', { name: 'Open account menu' }),
    page.getByRole('link', { name: /^Open cart/ }),
    page.getByRole('link', { name: /^Open saved products/ }),
  ]) {
    await expect(control).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    const resting = await style(control)
    await control.hover()
    expect(await style(control)).toEqual(resting)
    await expect(control).toHaveCSS('cursor', 'pointer')
  }
  for (const name of ['Report listing', 'Manage cookies']) {
    const control = page.getByRole('button', { name, exact: true })
    const resting = await style(control)
    await control.hover()
    expect(await style(control)).toEqual(resting)
    expect(await control.evaluate(element => getComputedStyle(element).textDecorationLine)).toContain('underline')
  }
  const purchase = page.getByRole('button', { name: 'Add to cart', exact: true })
  const resting = await style(purchase)
  await purchase.hover()
  const active = await style(purchase)
  expect(active.background).not.toBe(resting.background)
  expect(active.radius).toBe(resting.radius)
  expect(parseFloat(active.radius)).toBeGreaterThan(0)
})

test('the mobile purchase buttons stay at the bottom while scrolling', async ({ page }) => {
  await mocks(page)
  await page.addInitScript(() => localStorage.setItem('gloryCookieConsent', JSON.stringify({ analytics: false })))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/products/' + id, { waitUntil: 'commit' })
  const bar = page.locator('.glory-listing-actions')
  await expect(bar).toHaveCSS('position', 'fixed')
  await page.evaluate(() => window.scrollTo(0, 500))
  const bounds = await bar.boundingBox()
  expect(bounds.y).toBeGreaterThan(700)
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(844)
  await bar.getByRole('button', { name: 'Add to cart' }).click()
  await expect(page.getByRole('status').getByText('Added to cart')).toBeVisible()
})

test('payment confirmation is only shown for the buyer’s paid order', async ({ page }) => {
  await mocks(page, buyer)
  await page.addInitScript(() => localStorage.setItem('gloryCookieConsent', JSON.stringify({ analytics: false })))
  let paid = true
  await page.route('**/api/stripe/verify/**', route => route.fulfill({ json: { paymentStatus: 'paid', orderId: id } }))
  await page.route('**/api/orders/' + id, route => route.fulfill({
    json: { _id: id, buyer: { _id: id }, isPaid: paid, totalPrice: 12, currency: 'GBP' }
  }))
  await page.goto('/payment/verify?provider=stripe&session_id=cs_test_demo0123', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { name: 'Thank you for your order' })).toBeVisible({ timeout: 15000 })
  paid = false
  await page.reload({ waitUntil: 'commit' })
  await expect(page.getByText('There is no confirmed payment to show for this order.')).toBeVisible({ timeout: 15000 })
})
