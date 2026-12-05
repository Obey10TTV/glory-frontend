const { expect, test } = require('@playwright/test')

test('a verification account opens only its assigned market queue', async ({ page, baseURL }) => {
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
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

  await page.goto('/admin', { waitUntil: 'commit' })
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

test('a Super Admin can assign Canada access and revoke it from the same account', async ({ page, baseURL }) => {
  const owner = { _id: 'owner', name: 'Test Owner', isAdmin: true, twoFactorEnabled: true }
  const reviewer = { email: 'reviewer@example.test', emailVerified: true, mfaEnabled: true, assignments: [] }
  await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort())
  await page.addInitScript(profile => {
    localStorage.setItem('gloryUser', JSON.stringify(profile))
    localStorage.setItem('gloryCookieConsent', JSON.stringify({ essential: true, analytics: false, marketing: false }))
  }, owner)
  await page.route('**/api/**', route => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path === '/api/users/profile') return route.fulfill({ json: owner })
    if (path === '/api/users/csrf') return route.fulfill({ json: { csrfToken: 'test-csrf' } })
    if (path === '/api/admin/access/capability') return route.fulfill({ json: { canManage: true } })
    if (path === '/api/admin/access/account/lookup') return route.fulfill({ json: reviewer })
    if (path === '/api/admin/access/regional') {
      expect(request.postDataJSON()).toEqual({ email: reviewer.email, market: 'CA', days: 30 })
      reviewer.dedicatedReviewer = true
      reviewer.assignments = [{
        marketCode: 'CA',
        expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
        revokedAt: request.method() === 'DELETE' ? new Date().toISOString() : null
      }]
      return route.fulfill({ json: { message: 'Access updated.' } })
    }
    return route.fulfill({ json: {} })
  })
  page.on('dialog', dialog => dialog.accept())
  await page.goto('/admin/access', { waitUntil: 'commit' })
  await page.getByLabel('Glory account email').fill(reviewer.email)
  await page.getByRole('button', { name: 'Find account' }).click()
  await page.getByRole('combobox', { name: 'Market' }).selectOption('CA')
  await page.getByRole('button', { name: 'Grant regional access' }).click()
  const revoke = page.getByRole('button', { name: 'Revoke Canada access' })
  await expect(revoke).toBeVisible()
  await revoke.click()
  await expect(revoke).toHaveCount(0)
  await expect(page.getByText(/Canada · Revoked/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Grant global Admin' })).toHaveCount(0)
})
