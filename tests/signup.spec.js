const { test, expect } = require('@playwright/test')

test('buyer signup lets shoppers review and edit both steps before submitting', async ({ page }) => {
  const signupRequests = []
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/users/register')) {
      signupRequests.push(route.request().postDataJSON())
      await route.fulfill({ json: { requiresEmailVerification: true, email: 'buyer@example.com', isSeller: false } })
      return
    }
    await respondToSignupSetup(route)
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/register')
  await expect(page.getByRole('button', { name: 'Shop Buy products' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Full name')).toHaveCount(0)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: 'Your account details' })).toBeFocused()
  await page.getByLabel('Full name').fill('Glory Buyer')
  await page.getByLabel('Email address').fill('buyer@example.com')
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByLabel('Full name')).toHaveValue('Glory Buyer')
  await expect(page.getByLabel('Email address')).toHaveValue('buyer@example.com')
  expect(signupRequests).toHaveLength(0)

  await page.getByLabel('Password', { exact: true }).fill('TestSignup1!')
  await page.getByLabel('Confirm password', { exact: true }).fill('Different1!')
  await page.getByRole('button', { name: 'Create Account' }).click()
  await expect(page.getByRole('alert')).toHaveText('Passwords do not match')
  expect(signupRequests).toHaveLength(0)
  await page.getByLabel('Confirm password', { exact: true }).fill('TestSignup1!')
  await page.getByRole('button', { name: 'Create Account' }).click()
  await expect(page.getByRole('heading', { name: 'Security check' })).toBeVisible()
  expect(signupRequests).toHaveLength(1)
  expect(signupRequests[0]).toMatchObject({ isSeller: false, name: 'Glory Buyer', email: 'buyer@example.com' })
  expect(signupRequests[0]).not.toHaveProperty('brandName')
})

test('advertising signup keeps the seller brand and selected bundle through email verification', async ({ page }) => {
  const signupRequests = []
  const verificationRequests = []
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/users/register')) {
      signupRequests.push(route.request().postDataJSON())
      await route.fulfill({ json: { requiresEmailVerification: true, email: 'seller@example.com', isSeller: true } })
      return
    }
    if (url.pathname.endsWith('/users/verify-email')) {
      verificationRequests.push(route.request().postDataJSON())
      await route.fulfill({ json: { _id: 'test-seller', name: 'Glory Seller', email: 'seller@example.com', isSeller: true, sellerProfile: { marketCode: 'CA' } } })
      return
    }
    await respondToSignupSetup(route)
  })

  await page.goto('/seller/storefront-builder?campaign=homepage_hero_7&market=CA')
  await expect(page.getByRole('heading', { name: 'Create your seller account' })).toBeVisible()
  await expect(page.getByLabel('Full name')).toHaveCount(0)
  await page.getByLabel('Brand name').fill('A')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('alert')).toContainText('at least two characters')
  await page.getByLabel('Brand name').fill('Glory Test Brand')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('Brand name')).toHaveValue('Glory Test Brand')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByLabel('Brand name')).toHaveCount(0)
  expect(signupRequests).toHaveLength(0)

  await page.getByLabel('Full name').fill('Glory Seller')
  await page.getByLabel('Email address').fill('seller@example.com')
  await page.getByLabel('Password', { exact: true }).fill('TestSignup1!')
  await page.getByLabel('Confirm password', { exact: true }).fill('TestSignup1!')
  await page.getByRole('button', { name: 'Create Account' }).click()
  await expect(page.getByRole('heading', { name: 'Security check' })).toBeVisible()
  expect(signupRequests).toHaveLength(1)
  expect(signupRequests[0]).toMatchObject({ isSeller: true, brandName: 'Glory Test Brand', marketCode: 'CA' })
  await page.getByLabel('Verification code').fill('123456')
  await page.getByRole('button', { name: 'Verify and Continue' }).click()
  await expect(page).toHaveURL(/\/seller\/storefront-builder\?campaign=homepage_hero_7&market=CA$/)
  expect(verificationRequests).toEqual([{ email: 'seller@example.com', otp: '123456' }])
})

async function respondToSignupSetup(route) {
  const path = new URL(route.request().url()).pathname
  if (path.endsWith('/users/profile')) {
    await route.fulfill({ status: 401, json: { message: 'Authentication required' } })
    return
  }
  await route.fulfill({ json: {} })
}
