const { expect, test } = require('@playwright/test')

const communityScript = /\/(?:assets\/CommunityPage-[^/]+\.js|src\/pages\/CommunityPage\.jsx)(?:\?.*)?$/
const errorHeading = 'We couldn’t load this page'
const unavailableScript = { status: 503, headers: { 'cache-control': 'no-store' }, body: 'Temporarily unavailable' }

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 401, json: {} }))
  await page.addInitScript(() => {
    localStorage.setItem('gloryCookieConsent', JSON.stringify({ essential: true, analytics: false, marketing: false }))
  })
})

test('a failed page download retries without flashing the error page', async ({ page }) => {
  const errorsShown = []
  let interrupted = false
  await page.exposeFunction('recordRouteErrorPage', text => errorsShown.push(text))
  await page.addInitScript(heading => {
    new MutationObserver(() => {
      if ([...document.querySelectorAll('h1')].some(element => element.textContent === heading)) {
        window.recordRouteErrorPage(heading)
      }
    }).observe(document, { childList: true, subtree: true })
  }, errorHeading)

  // Simulate an old tab and the updated deployment serving different asset URLs.
  await page.route(/\/(?:assets\/index-[^/]+\.js|src\/App\.jsx)(?:\?.*)?$/, async route => {
    if (interrupted) return route.continue()
    const response = await route.fetch()
    const body = (await response.text()).replace(/CommunityPage(?:-[\w-]+\.js|\.jsx)(?=['"])/g, '$&?old-build')
    return route.fulfill({ response, body, headers: { ...response.headers(), 'cache-control': 'no-store' } })
  })
  await page.route(/\/CommunityPage(?:-[\w-]+\.js|\.jsx)\?old-build$/, route => {
    interrupted = true
    return route.fulfill(unavailableScript)
  })
  await page.route('**/community', async route => {
    // Leave enough time on the original document to detect a visible error.
    await new Promise(resolve => setTimeout(resolve, 750))
    await route.continue()
  })

  await page.goto('/about')
  await page.getByRole('link', { name: 'Join the community', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Beauty is better together.' })).toBeVisible({ timeout: 15000 })
  await expect(page).toHaveURL(/\/community$/)
  expect(interrupted).toBe(true)
  expect(errorsShown).toEqual([])
})

test('a persistent page download failure stops after one reload and offers retry', async ({ page }) => {
  let reloads = 0
  await page.route(communityScript, route => route.fulfill(unavailableScript))
  await page.route('**/community', route => {
    reloads++
    return route.continue()
  })

  await page.goto('/about')
  await page.getByRole('link', { name: 'Join the community', exact: true }).click()
  await expect(page.getByRole('heading', { name: errorHeading })).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  expect(reloads).toBe(1)
})
