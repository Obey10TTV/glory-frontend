const { expect, test } = require('@playwright/test')

test('a verification account opens only its assigned market queue', async ({ page }) => {
  const reviewer = { _id: 'reviewer', name: 'Test reviewer', verificationReviewerAccount: true }
  await page.addInitScript(() => {
    localStorage.setItem('gloryCookieConsent', JSON.stringify({ essential: true, analytics: false, marketing: false }))
  })
  const adminRequests = []
  await page.route('**/api/**', route => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/users/profile') return route.fulfill({ json: reviewer })
    if (url.pathname.startsWith('/api/admin')) adminRequests.push(url.pathname)
    if (url.pathname === '/api/admin/verification/access') return route.fulfill({ json: { markets: ['CA'] } })
    if (url.pathname === '/api/admin/verification/CA/sellers') {
      const status = url.searchParams.get('status')
      return route.fulfill({ json: {
        items: status === 'pending' ? [{ id: 'seller', brand: 'Canadian Sample', market: 'CA', status }] : [],
        hasNextPage: false
      } })
    }
    return route.fulfill({ status: 403, json: { message: 'Forbidden' } })
  })

  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/verification$/)
  await expect(page.getByRole('heading', { name: 'Verification workspace' })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Market' })).toHaveValue('CA')
  await expect(page.getByRole('combobox', { name: 'Market' }).locator('option')).toHaveText(['Canada'])
  await expect(page.getByRole('cell', { name: 'Canadian Sample' })).toBeVisible()
  await expect(page.getByRole('button', { name: /export|approve|download/i })).toHaveCount(0)
  await page.getByRole('combobox', { name: 'Status' }).selectOption('verified')
  await expect(page.getByText('No sellers match this queue.')).toBeVisible()
  expect(adminRequests.every(path => path.startsWith('/api/admin/verification/'))).toBe(true)
})
