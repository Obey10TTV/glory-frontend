import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  ACTIVE_MARKETS,
  DEFAULT_MARKET_CODE,
  MARKET_STORAGE_KEY,
  getMarket,
  getMarketFromPath
} from '../data/markets'

import { useUser } from './UserContext'
import { getMarketplaceConfig, getMarketplaceMarkets } from '../api'

const MarketContext = createContext(null)
const defaultMarkets = Object.values(ACTIVE_MARKETS)

const readInitialMarket = (pathname) => {
  if (typeof window === 'undefined') return DEFAULT_MARKET_CODE
  const saved = window.localStorage.getItem(MARKET_STORAGE_KEY)
  if (saved === 'NG' || Object.prototype.hasOwnProperty.call(ACTIVE_MARKETS, saved)) return saved
  // Vercel serves the visitor's regional homepage at the bare domain.
  const detected = pathname === '/' ? document.querySelector('meta[name="glory-home-market"]')?.content : null
  return detected === 'NG' || Object.prototype.hasOwnProperty.call(ACTIVE_MARKETS, detected) ? detected : DEFAULT_MARKET_CODE
}

export const MarketProvider = ({ children }) => {
  const location = useLocation()
  const { user } = useUser()
  const sellerMarket = user?.isSeller && /^\/seller(?:\/|$)/.test(location.pathname)
    ? getMarket(user.sellerProfile?.marketCode) : null
  const navigate = useNavigate()
  const [paymentConfig, setPaymentConfig] = useState(null)
  const [nigeriaOpen, setNigeriaOpen] = useState(null)
  const markets = useMemo(() => nigeriaOpen ? [...defaultMarkets, getMarket('NG')] : defaultMarkets, [nigeriaOpen])
  const pathMarket = getMarketFromPath(location.pathname, markets)
  const [preference, setPreference] = useState(() => pathMarket?.code || readInitialMarket(location.pathname))
  const preferredMarketAvailable = preference === 'NG' ? nigeriaOpen !== false : markets.some(item => item.code === preference)
  const marketCode = sellerMarket?.code || pathMarket?.code || (preferredMarketAvailable ? preference : DEFAULT_MARKET_CODE)

  useEffect(() => {
    const controller = new AbortController()
    getMarketplaceMarkets(controller.signal)
      .then(({ data }) => {
        if (!controller.signal.aborted) setNigeriaOpen(data?.items?.some(item => item.code === 'NG') === true)
      })
      .catch(() => {
        if (!controller.signal.aborted) setNigeriaOpen(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (marketCode === 'NG' && !nigeriaOpen) return
    let active = true
    getMarketplaceConfig(marketCode).then(({ data }) => {
      if (active && data.marketCode === marketCode) setPaymentConfig(data)
    }).catch(() => { if (active) setPaymentConfig(null) })
    return () => { active = false }
  }, [marketCode, nigeriaOpen])

  useEffect(() => {
    if (pathMarket) setPreference(pathMarket.code)
  }, [pathMarket])

  useEffect(() => {
    if (!sellerMarket && pathMarket) {
      window.localStorage.setItem(MARKET_STORAGE_KEY, marketCode)
    }
    document.documentElement.dataset.gloryMarket = marketCode.toLowerCase()
  }, [marketCode, pathMarket, sellerMarket])

  const selectMarket = (nextCode, { navigateHome = true } = {}) => {
    const next = markets.find(item => item.code === nextCode)
    if (!next) return
    setPreference(next.code)
    if (navigateHome) navigate(`/${next.slug}`)
  }

  const value = useMemo(() => ({
    market: getMarket(marketCode),
    marketCode,
    sellerMarket,
    markets,
    nigeriaOpen,
    checkoutEnabled: paymentConfig?.marketCode === marketCode && paymentConfig.directCheckoutEnabled === true,
    paymentsAvailable: paymentConfig?.marketCode === marketCode && Boolean(paymentConfig.directCheckoutEnabled || paymentConfig.promotionBillingEnabled || paymentConfig.sellerActivationBillingEnabled),
    nigeriaCheckout: marketCode === 'NG' && nigeriaOpen && paymentConfig?.marketCode === 'NG' && paymentConfig.directCheckoutEnabled === true,
    selectMarket
  }), [marketCode, markets, nigeriaOpen, paymentConfig, sellerMarket, navigate])

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>
}

export const useMarket = () => {
  const context = useContext(MarketContext)
  if (!context) throw new Error('useMarket must be used inside MarketProvider')
  return context
}
