import { Suspense } from 'react'
import { BrowserRouter as Router, Navigate, Routes, Route, useLocation } from 'react-router'
import './App.css'
import CartNotice from './components/CartNotice'
import PageAnalytics from './components/PageAnalytics'
import CookieConsent from './components/CookieConsent'
import ScrollToTop from './components/ScrollToTop'
import Loader from './components/Loader'
import SeoManager from './components/Seo'
import ProductsPage from './pages/ProductsPage'
import { useUser } from './context/UserContext'
import { MarketProvider, useMarket } from './context/MarketContext'
import { infoPageRoutes } from './data/infoPages'
import { advertisingBuilderPath, advertisingSelectionParams, readAdvertisingSelection, sellerSetupPath } from './utils/advertising'
import { sellerDashboardReady } from './utils/sellerOnboarding'
import { lazyWithRecovery as lazy } from './utils/lazyWithRecovery'

const HomePage = lazy(() => import('./pages/HomePage'))
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const PasswordResetPage = lazy(() => import('./pages/PasswordResetPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const SellerDashboardPage = lazy(() => import('./pages/SellerDashboardPage'))
const SellerSetupPage = lazy(() => import('./pages/SellerSetupPage'))
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))
const AdminAccessPage = lazy(() => import('./pages/AdminAccessPage'))
const RegionalOperationsPage = lazy(() => import('./pages/RegionalOperationsPage'))
const VerificationReviewPage = lazy(() => import('./pages/VerificationReviewPage'))
const BrandComingSoonPage = lazy(() => import('./pages/BrandComingSoonPage'))
const BeautyDirectoryPage = lazy(() => import('./pages/BeautyDirectoryPage'))
const BrandsPage = lazy(() => import('./pages/BrandsPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const CommunityPage = lazy(() => import('./pages/CommunityPage'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const SellerPricingPage = lazy(() => import('./pages/SellerPricingPage'))
const AdvertisePage = lazy(() => import('./pages/AdvertisePage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const StorefrontBuilderPage = lazy(() => import('./pages/StorefrontBuilderPage'))
const SellerStorefrontPage = lazy(() => import('./pages/SellerStorefrontPage'))
const PurchasePage = lazy(() => import('./pages/PurchasePage'))
const WishlistPage = lazy(() => import('./pages/WishlistPage'))
const ComingSoonPage = lazy(() => import('./pages/ComingSoonPage'))
const NotFoundPage = lazy(() => import('./pages/StatusPages').then(module => ({ default: module.NotFoundPage })))
const WelcomePage = lazy(() => import('./pages/StatusPages').then(module => ({ default: module.WelcomePage })))
const OrderConfirmationPage = lazy(() => import('./pages/StatusPages').then(module => ({ default: module.OrderConfirmationPage })))
const PaymentReturnPage = lazy(() => import('./pages/StatusPages').then(module => ({ default: module.PaymentReturnPage })))

const RequireAccess = ({ children, role }) => {
  const { user, authLoading } = useUser()
  const location = useLocation()
  if (authLoading) return <div className='glory-route-loader'><Loader /></div>
  if (!user) {
    const from = ['/payment/verify', '/seller/setup', '/seller/onboarding'].includes(location.pathname)
      ? location.pathname + location.search
      : location.pathname
    return <Navigate to='/login' replace state={{ from }} />
  }
  if (role === 'seller' && !user.isSeller) return <Navigate to='/seller/setup' replace />
  if (role === 'admin' && user.verificationReviewerAccount) return <Navigate to='/admin/verification' replace />
  if (role === 'admin' && !user.isAdmin) return <Navigate to='/' replace />
  if (role === 'verification' && !user.verificationReviewerAccount) return <Navigate to='/' replace />
  return children
}

const SellerStorefrontEntry = () => {
  const { user, authLoading } = useUser()
  const { search } = useLocation()
  if (authLoading) return <div className='glory-route-loader'><Loader /></div>
  const selection = readAdvertisingSelection(new URLSearchParams(search))
  if (user && !user.isSeller) return <Navigate to={sellerSetupPath(selection, true)} replace />
  if (!user?.isSeller) {
    const params = selection ? advertisingSelectionParams(selection) : new URLSearchParams()
    params.set('type', 'seller')
    return <Navigate to={`/register?${params}`} replace state={{ afterSignup: 'storefront-builder' }} />
  }
  return <StorefrontBuilderPage key={user._id} />
}

const RegisterEntry = () => {
  const { user, authLoading } = useUser()
  const { search, state } = useLocation()
  const params = new URLSearchParams(search)
  if (params.get('type') !== 'seller') return <RegisterPage />
  if (authLoading) return <div className='glory-route-loader'><Loader /></div>
  if (!user) return <RegisterPage />

  const selection = readAdvertisingSelection(params)
  const builder = Boolean(selection || state?.afterSignup === 'storefront-builder')
  const destination = user.isSeller ? (builder ? advertisingBuilderPath(selection) : '/seller') : sellerSetupPath(selection, builder)
  return <Navigate to={destination} replace />
}

const SellerWorkspace = () => {
  const { user } = useUser()
  const { pathname, search, hash } = useLocation()
  const ready = sellerDashboardReady(user)
  const destination = ready ? '/seller' : '/seller/onboarding'
  if (pathname !== destination) return <Navigate to={destination + search + hash} replace />
  return <SellerDashboardPage onboarding={!ready} />
}

const NigeriaHome = () => {
  const { nigeriaOpen } = useMarket()
  if (nigeriaOpen === null) return <div className='glory-route-loader'><Loader /></div>
  return nigeriaOpen ? <HomePage /> : <Navigate to='/coming-soon/nigeria' replace />
}

const MarketHome = () => {
  const { market, nigeriaOpen } = useMarket()
  const { search, hash } = useLocation()
  if (market.code === 'NG' && nigeriaOpen === null) return <div className='glory-route-loader'><Loader /></div>
  return <Navigate to={'/' + market.slug + search + hash} replace />
}

function AppContent() {
  const { user, authLoading } = useUser()
  const { nigeriaOpen } = useMarket()
  const focusMainContent = (event) => {
    event.preventDefault()
    const target = document.querySelector('main, [role="main"], .glory-container')
      || document.getElementById('glory-main')
    if (target) {
      target.setAttribute('tabindex', '-1')
      target.focus()
    }
  }
  return (
    <>
      <a className='glory-skip-link' href='#glory-main' onClick={focusMainContent}>Skip to main content</a>
      <ScrollToTop />
      <SeoManager nigeriaOpen={nigeriaOpen} />
      <PageAnalytics />
      <div id='glory-main' tabIndex='-1'>
        <Suspense fallback={<div className='glory-route-loader'><Loader /></div>}>
          <Routes>
            <Route path='/' element={<MarketHome />} />
            <Route path='/gb' element={<HomePage />} />
            <Route path='/us' element={<HomePage />} />
            <Route path='/ca' element={<HomePage />} />
            <Route path='/ng' element={<NigeriaHome />} />
            <Route path='/coming-soon/:marketSlug' element={<ComingSoonPage />} />
            <Route path='/products' element={<ProductsPage />} />
            <Route path='/brands-coming-soon' element={<BrandComingSoonPage />} />
            <Route path='/fragrance' element={<BeautyDirectoryPage />} />
            <Route path='/haircare-nearby' element={<BeautyDirectoryPage nearby />} />
            <Route path='/brands' element={<BrandsPage />} />
            <Route path='/brands/:brand' element={<ProductsPage />} />
            <Route path='/storefront/:sellerId' element={<SellerStorefrontPage />} />
            <Route path='/products/:id' element={<ProductDetailPage />} />
            <Route path='/cart' element={<CartPage />} />
            <Route path='/wishlist' element={<WishlistPage />} />
            <Route path='/checkout' element={<PurchasePage />} />
            <Route path='/payment/verify' element={<RequireAccess><PaymentReturnPage /></RequireAccess>} />
            <Route path='/messages' element={<Navigate to='/contact' replace />} />
            <Route path='/login' element={<LoginPage />} />
            <Route path='/forgot-password' element={<PasswordResetPage key='request' />} />
            <Route path='/reset-password' element={<PasswordResetPage key='confirm' confirming />} />
            <Route path='/register' element={<RegisterEntry />} />
            <Route path='/welcome' element={<RequireAccess><WelcomePage /></RequireAccess>} />
            <Route path='/order-confirmation' element={<RequireAccess><OrderConfirmationPage /></RequireAccess>} />
            <Route path='/account' element={<RequireAccess><AccountPage /></RequireAccess>} />
            <Route path='/seller' element={<RequireAccess role='seller'><SellerWorkspace /></RequireAccess>} />
            <Route path='/seller/onboarding' element={<RequireAccess role='seller'><SellerWorkspace /></RequireAccess>} />
            <Route path='/seller/setup' element={<RequireAccess><SellerSetupPage /></RequireAccess>} />
            <Route path='/seller/storefront-builder' element={<SellerStorefrontEntry />} />
            <Route path='/admin' element={<RequireAccess role='admin'><AdminDashboardPage /></RequireAccess>} />
            <Route path='/admin/regional-operations' element={<RequireAccess><RegionalOperationsPage /></RequireAccess>} />
            <Route path='/admin/access' element={<RequireAccess role='admin'><AdminAccessPage /></RequireAccess>} />
            <Route path='/admin/verification' element={<RequireAccess role='verification'><VerificationReviewPage /></RequireAccess>} />
            <Route path='/about' element={<AboutPage />} />
            <Route path='/community' element={<CommunityPage />} />
            <Route path='/seller-pricing' element={<SellerPricingPage />} />
            <Route path='/advertise' element={<AdvertisePage />} />
            <Route path='/sell-on-glory' element={authLoading
              ? <div className='glory-route-loader'><Loader /></div>
              : <Navigate to={user ? (user.isSeller ? '/seller' : '/seller/setup') : '/register?type=seller'} replace />} />
            {infoPageRoutes
              .filter(slug => !['seller-pricing', 'sell-on-glory'].includes(slug))
              .map(slug => <Route key={slug} path={`/${slug}`} element={<InfoPage slug={slug} />} />)}
            <Route path='*' element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>
      <CartNotice />
      <CookieConsent />
    </>
  )
}

function App() {
  return (
    <Router>
      <MarketProvider>
        <AppContent />
      </MarketProvider>
    </Router>
  )
}

export default App
