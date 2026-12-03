const { expect, test } = require('@playwright/test')

const sellerProfile = {
  _id: '605bcca50301b661a8a5d930', name: 'Ava Seller', email: 'ava@example.test', isSeller: true,
  sellerProfile: { marketCode: 'US', brandName: 'Ava Beauty', storeName: '' }
}

async function installMocks(page, account = null) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => localStorage.setItem('gloryCookieConsent', JSON.stringify({ essential: true })))
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/users/csrf')) return route.fulfill({ json: { csrfToken: 'test-csrf' } })
    if (path.endsWith('/users/profile')) {
      return account ? route.fulfill({ json: account }) : route.fulfill({ status: 401, json: {} })
    }
    if (path.endsWith('/users/seller-profile')) {
      const input = route.request().postDataJSON()
      expect(input).toEqual({ storeName: 'Ava Studio', storefrontTheme: 'plum', storefrontPublished: true })
      return route.fulfill({ json: { ...account, sellerProfile: { ...account.sellerProfile, ...input } } })
    }
    if (path.endsWith('/users/register')) {
      expect(route.request().postDataJSON().isSeller).toBe(true)
      return route.fulfill({ status: 201, json: { requiresEmailVerification: true, isSeller: true, email: sellerProfile.email } })
    }
    if (path.endsWith('/users/verify-email')) return route.fulfill({ json: sellerProfile })
    if (path.endsWith('/products/mine') || path.endsWith('/products')) return route.fulfill({ json: [] })
    if (path.endsWith('/promotions/homepage')) return route.fulfill({ json: { items: [] } })
    return route.fulfill({ json: {} })
  })
}

test('signed-out shoppers reach seller registration from the US hero and the builder URL', async ({ page }) => {
  await installMocks(page)
  await page.goto('/us')
  const build = page.getByRole('link', { name: 'Start Selling' })
  await build.scrollIntoViewIfNeeded({ timeout: 20000 })
  await build.click({ timeout: 20000 })
  await expect(page).toHaveURL(/\/register\?type=seller$/)
  await expect(page.getByPlaceholder('e.g. Glow Lab Beauty')).toBeVisible()
  await page.goto('/seller/storefront-builder', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveURL(/\/register\?type=seller$/)
  await page.getByPlaceholder('e.g. Glow Lab Beauty').fill('Ava Beauty')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByPlaceholder('Your full name').fill('Ava Seller')
  await page.getByPlaceholder('you@example.com').fill(sellerProfile.email)
  await page.getByLabel('Password', { exact: true }).fill('TestingOnly123!')
  await page.getByLabel('Confirm password', { exact: true }).fill('TestingOnly123!')
  await page.getByRole('button', { name: 'Create Account' }).click()
  await page.getByPlaceholder('000000', { exact: true }).fill('824641')
  await page.getByRole('button', { name: 'Verify and Continue' }).click()
  await expect(page).toHaveURL(/\/seller\/storefront-builder$/)
  await expect(page.getByLabel('Public store name')).toHaveValue('Ava Beauty', { timeout: 15000 })
})

test('signed-in sellers open the builder and save what they preview', async ({ page }) => {
  await installMocks(page, sellerProfile)
  await page.goto('/us', { waitUntil: 'commit' })
  await page.getByRole('link', { name: 'Start Selling', exact: true }).click()
  await expect(page).toHaveURL(/\/seller$/)
  await page.goto('/seller/storefront-builder', { waitUntil: 'commit' })
  await expect(page.getByLabel('Public store name')).toHaveValue('Ava Beauty', { timeout: 15000 })
  await page.getByLabel('Public store name').fill('Ava Studio')
  const publish = page.getByRole('checkbox', { name: 'Publish my storefront on Glory' })
  await expect(publish).not.toBeChecked()
  await publish.check()
  await page.getByRole('radio', { name: 'Deep plum' }).check()
  await expect(page.locator('.glory-storefront-banner')).toHaveClass(/theme-plum/)
  await expect(page.getByRole('heading', { name: 'Ava Studio' })).toBeVisible()
  await page.getByRole('button', { name: 'Save storefront' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Storefront publication saved.' })).toBeVisible()
  await expect(page.getByText(/A published storefront needs an approved listing/)).toBeVisible()
})

test('advertisers keep the selected market and campaign through signup and storefront setup', async ({ page }) => {
  const plan = {
    code: 'homepage_hero_7', placement: 'homepage_hero', label: 'Homepage Brand Feature',
    currency: 'CAD', feeMinor: 35000, durationDays: 7, requiresCreative: true, tier: 'premium'
  }
  const profile = {
    ...sellerProfile,
    twoFactorEnabled: true,
    sellerProfile: { ...sellerProfile.sellerProfile, marketCode: 'CA', verificationStatus: 'verified' }
  }
  const listing = { _id: 'approved-serum', name: 'Ava Serum', marketCode: 'CA', approvalStatus: 'approved', countInStock: 5 }
  const spotlight = {
    ...plan, code: 'homepage_spotlight_7', placement: 'homepage_featured', label: 'Homepage Spotlight',
    feeMinor: 12900, requiresCreative: false, tier: 'regular', recommended: true
  }
  const config = { marketCode: 'CA', currency: 'CAD', promotionBillingEnabled: true, promotionPlans: [spotlight, plan] }
  await installMocks(page)
  await page.route('**/api/marketplace/config?**', route => route.fulfill({ json: config }))
  await page.route('**/api/marketplace/seller/status', route => route.fulfill({ json: config }))
  await page.route('**/api/products/mine', route => route.fulfill({ json: [listing] }))
  await page.route('**/api/users/register', route => {
    expect(route.request().postDataJSON()).toMatchObject({ isSeller: true, marketCode: 'CA' })
    return route.fulfill({ status: 201, json: { requiresEmailVerification: true, isSeller: true, email: profile.email } })
  })
  await page.route('**/api/users/verify-email', route => route.fulfill({ json: profile }))
  await page.route('**/api/users/seller-profile', route => {
    const changes = route.request().postDataJSON()
    expect(changes.storeName).toBe('Ava Studio')
    return route.fulfill({ json: { ...profile, sellerProfile: { ...profile.sellerProfile, ...changes } } })
  })
  await page.goto('/ca', { waitUntil: 'commit' })
  await page.getByRole('link', { name: 'Advertise on Glory' }).click()
  await expect(page.getByRole('heading', { name: 'Advertise on Glory' })).toBeVisible({ timeout: 20000 })
  await expect(page.getByRole('link', { name: 'Read the advertising policy' })).toHaveAttribute('href', '/paid-promotion-terms')
  await page.getByRole('link', { name: /Choose Homepage Brand Feature.*350/ }).click()
  await expect(page).toHaveURL(/\/register\?campaign=homepage_hero_7&market=CA&type=seller$/)
  await page.reload({ waitUntil: 'commit' })
  await page.getByPlaceholder('e.g. Glow Lab Beauty').fill('Ava Beauty')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByPlaceholder('Your full name').fill('Ava Seller')
  await page.getByPlaceholder('you@example.com').fill(profile.email)
  await page.getByLabel('Password', { exact: true }).fill('TestingOnly123!')
  await page.getByLabel('Confirm password', { exact: true }).fill('TestingOnly123!')
  await page.getByRole('button', { name: 'Create Account' }).click()
  await page.getByPlaceholder('000000', { exact: true }).fill('824641')
  await page.getByRole('button', { name: 'Verify and Continue' }).click()
  await expect(page).toHaveURL(/\/seller\/storefront-builder\?campaign=homepage_hero_7&market=CA$/)
  await page.getByLabel('Public store name').fill('Ava Studio')
  await page.getByRole('button', { name: 'Save storefront' }).click()
  await page.getByRole('link', { name: 'Continue to campaign setup' }).click()
  await expect(page).toHaveURL(/\/seller\?campaign=homepage_hero_7#homepage-advertising$/)
  await expect(page.getByRole('combobox', { name: 'Campaign', exact: true })).toHaveValue('homepage_hero_7', { timeout: 20000 })
})
