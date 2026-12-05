import { lazy } from 'react'

const retryKey = 'glory:page-load-retry'
const retryCooldown = 60_000
const reloadTimeout = 10_000
const assetLoadFailure = /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|unable to preload css for/i

let recovery

export function lazyWithRecovery(load) {
  return lazy(() => load().catch(error => {
    if (!assetLoadFailure.test(error?.message) || navigator.onLine === false) throw error
    if (recovery) return recovery

    try {
      const previousRetry = Number(sessionStorage.getItem(retryKey))
      if (Date.now() - previousRetry < retryCooldown) throw error
      sessionStorage.setItem(retryKey, String(Date.now()))
    } catch {
      throw error
    }

    // Keep Suspense pending until the browser reloads the requested URL.
    // If the reload never completes, let the error boundary offer a manual retry.
    recovery = new Promise((_, reject) => {
      window.setTimeout(() => reject(error), reloadTimeout)
    })
    window.location.reload()
    return recovery
  }))
}
