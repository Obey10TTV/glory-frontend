const { expect, test } = require('@playwright/test')

test('forgot password opens a reset request and the email link sets the new password', async ({ page }) => {
  const token = '605bcca50301b661a8a5d930.' + 'A'.repeat(43)
  let resetCount = 0
  await page.addInitScript(() => {
    localStorage.setItem('gloryCookieConsent', JSON.stringify({ essential: true, analytics: false, marketing: false }))
  })
  await page.route('**/api/users/**', async route => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/csrf')) return route.fulfill({ json: { csrfToken: 'test-csrf' } })
    if (url.pathname.endsWith('/forgot-password')) {
      expect(route.request().postDataJSON()).toEqual({ email: 'buyer@example.test' })
      return route.fulfill({ status: 202, json: { message: 'Check your inbox and spam folder.' } })
    }
    if (url.pathname.endsWith('/reset-password')) {
      resetCount += 1
      expect(route.request().postDataJSON()).toEqual({ token, password: 'StrongerPass!42' })
      return route.fulfill({ json: { message: 'Your password was reset. Sign in with your new password.' } })
    }
    if (url.pathname.endsWith('/auth-options')) return route.fulfill({ json: { google: { enabled: false } } })
    return route.fulfill({ status: 401, json: { message: 'Sign in to continue' } })
  })

  await page.goto('/login')
  await page.getByRole('button', { name: 'Continue with Email' }).click()
  await page.getByPlaceholder('you@example.com').fill('buyer@example.test')
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible()
  await expect(page.getByLabel('Email address')).toHaveValue('buyer@example.test')
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Check your inbox' })).toBeVisible()

  await page.goto('/reset-password#token=' + token)
  await expect(page).toHaveURL(/\/reset-password$/)
  await page.getByLabel('New password', { exact: true }).fill('StrongerPass!42')
  await page.getByLabel('Confirm new password').fill('DifferentPass!41')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await expect(page.getByRole('alert')).toContainText('The passwords do not match.')
  expect(resetCount).toBe(0)
  await page.getByLabel('Confirm new password').fill('StrongerPass!42')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Your password was reset' })).toBeVisible()
  expect(resetCount).toBe(1)
  await page.getByRole('link', { name: 'Back to sign in' }).click()
  await expect(page).toHaveURL(/\/login$/)
})

test('a reset page without a token offers a new link', async ({ page }) => {
  await page.goto('/reset-password')
  await expect(page.getByRole('alert')).toContainText('This reset link is missing or invalid.')
  await expect(page.getByRole('link', { name: 'Request a new link' })).toHaveAttribute('href', '/forgot-password')
})
