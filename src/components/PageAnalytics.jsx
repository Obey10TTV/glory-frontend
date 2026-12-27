import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { recordPageView } from '../api'
import { infoPages } from '../data/infoPages'

const storageKey = 'gloryCookieConsent'
export const analyticsConsentEvent = 'glory:analytics-consent'

function readConsent() {
  try {
    return JSON.parse(localStorage.getItem(storageKey))?.analytics === true
  } catch {
    return false
  }
}

function pageCategory(path) {
  if (['/', '/gb', '/us', '/ca'].includes(path)) return 'home'
  if (path === '/products' || /^\/brands\/[^/]+$/.test(path)) return 'catalogue'
  if (/^\/products\/[a-f0-9]{24}$/i.test(path)) return 'product'
  if (/^\/storefront\/[a-f0-9]{24}$/i.test(path)) return 'storefront'
  if (path === '/advertise') return 'advertising'
  if (path === '/seller-pricing') return 'seller_pricing'
  if (path === '/about' || Object.prototype.hasOwnProperty.call(infoPages, path.slice(1)) && path !== '/sell-on-glory') return 'help'
  return null
}

export default function PageAnalytics() {
  const { pathname } = useLocation()
  const category = pageCategory(pathname)
  const [consent, setConsent] = useState(readConsent)
  const previousPath = useRef(null)

  useEffect(() => {
    const update = (event) => setConsent(event.detail === true)
    const sync = (event) => {
      if (event.key === storageKey || event.key === null) setConsent(readConsent())
    }
    window.addEventListener(analyticsConsentEvent, update)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(analyticsConsentEvent, update)
      window.removeEventListener('storage', sync)
    }
  }, [])

  useEffect(() => {
    if (!consent || !category) { previousPath.current = null; return }
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    recordPageView(category).catch(() => {})
  }, [category, consent, pathname])

  return null
}
