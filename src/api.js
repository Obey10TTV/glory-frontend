import axios from 'axios'

const productionApiUrl = '/api'
const localHost = typeof window !== 'undefined' && window.location.hostname === '127.0.0.1'
  ? '127.0.0.1'
  : 'localhost'
const localApiUrl = `http://${localHost}:5000/api`
const normalizeApiUrl = (url) => (url || '').trim().replace(/\/$/, '')
const configuredApiUrl = normalizeApiUrl(import.meta.env.VITE_API_URL)
const useLocalApi = import.meta.env.VITE_USE_LOCAL_API === 'true'
// A local override must win even when a production URL exists in a shell or
// another env file. This keeps local sign-in and registration on the local API.
const baseURL = useLocalApi ? localApiUrl : (configuredApiUrl || productionApiUrl)

const API = axios.create({ baseURL, timeout: 20000, withCredentials: true })
const csrfClient = axios.create({ baseURL, timeout: 20000, withCredentials: true })
const CSRF_STORAGE_KEY = 'gloryCsrfToken'
const mutatingMethods = new Set(['post', 'put', 'patch', 'delete'])
const unauthenticatedPaths = [
  '/users/login',
  '/users/forgot-password',
  '/users/reset-password',
  '/users/register',
  '/users/google',
  '/users/verify-email',
  '/users/resend-verification',
  '/users/2fa/verify-login'
]
let csrfPromise
let refreshPromise

const getCsrfToken = async (force = false) => {
  if (!force) {
    const saved = sessionStorage.getItem(CSRF_STORAGE_KEY)
    if (saved) return saved
  }
  if (!csrfPromise) {
    csrfPromise = csrfClient.get('/users/csrf')
      .then(({ data }) => {
        sessionStorage.setItem(CSRF_STORAGE_KEY, data.csrfToken)
        return data.csrfToken
      })
      .finally(() => { csrfPromise = null })
  }
  return csrfPromise
}

API.interceptors.request.use(async (config) => {
  if (mutatingMethods.has(String(config.method).toLowerCase())) {
    config.headers['X-CSRF-Token'] = await getCsrfToken()
  }
  return config
})

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const canRefreshCsrf = error.response?.status === 403
      && (error.response.data?.code === 'CSRF_EXPIRED' || error.response.data?.message === 'Security token is missing or expired. Refresh and try again.')
      && original
      && !original._gloryCsrfRetried
      && mutatingMethods.has(String(original.method).toLowerCase())

    if (canRefreshCsrf) {
      original._gloryCsrfRetried = true
      try {
        const csrfToken = await getCsrfToken(true)
        original.headers['X-CSRF-Token'] = csrfToken
        return API(original)
      } catch (csrfError) {
        return Promise.reject(csrfError)
      }
    }

    const canRefresh = error.response?.status === 401
      && original
      && !original._gloryRetried
      && !String(original.url).includes('/users/refresh')
      && !unauthenticatedPaths.some(path => String(original.url).includes(path))

    if (canRefresh) {
      original._gloryRetried = true
      try {
        await refreshSession()
        return API(original)
      } catch (refreshError) {
        localStorage.removeItem('gloryUser')
        window.dispatchEvent(new Event('glory:auth-expired'))
      }
    }
    return Promise.reject(error)
  }
)

export const getApiErrorMessage = (error, fallback) => {
  const response = error.response?.data
  const message = response?.errors?.[0]?.message || response?.message || fallback
  return response?.requestId ? `${message} Reference: ${response.requestId}` : message
}

// USERS
export const registerUser = (data) => API.post('/users/register', data)
export const recordPageView = (page) => fetch(`${baseURL}/analytics/page-view`, {
  method: 'POST',
  credentials: 'omit',
  referrerPolicy: 'origin',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ page })
})
export const loginUser = (data) => API.post('/users/login', data)
export const requestPasswordReset = (data) => API.post('/users/forgot-password', data)
export const resetPassword = async (data) => {
  const response = await API.post('/users/reset-password', data)
  sessionStorage.removeItem(CSRF_STORAGE_KEY)
  window.dispatchEvent(new Event('glory:auth-expired'))
  return response
}
export const getAuthOptions = () => API.get('/users/auth-options')
export const authenticateWithGoogle = (data) => API.post('/users/google', data)
export const linkGoogleAccount = (data) => API.post('/users/google/link', data)
export const logoutUser = () => API.post('/users/logout')
export const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = API.post('/users/refresh').finally(() => { refreshPromise = null })
  }
  return refreshPromise
}
export const verifyEmailOtp = (data) => API.post('/users/verify-email', data)
export const resendVerificationOtp = (data) => API.post('/users/resend-verification', data)
export const verifyLoginTwoFactor = (data) => API.post('/users/2fa/verify-login', data)
export const startTwoFactorEnable = () => API.post('/users/2fa/enable/start')
export const confirmTwoFactorEnable = (data) => API.post('/users/2fa/enable/confirm', data)
export const startTwoFactorDisable = () => API.post('/users/2fa/disable/start')
export const confirmTwoFactorDisable = (data) => API.post('/users/2fa/disable/confirm', data)
export const startRecoveryCodeRegeneration = () => API.post('/users/2fa/recovery/start')
export const confirmRecoveryCodeRegeneration = (data) => API.post('/users/2fa/recovery/confirm', data)
export const getUserProfile = () => API.get('/users/profile')
export const getSessions = () => API.get('/users/sessions')
export const revokeSession = (sessionId) => API.delete(`/users/sessions/${sessionId}`)
export const revokeAllSessions = () => API.delete('/users/sessions')
export const checkSellerReview = () => API.post('/users/seller-profile/review-status')
export const updateSellerProfile = (data) => API.put('/users/seller-profile', data)
export const setupSellerAccount = (data) => API.post('/users/seller/setup', data)
export const exportMyData = () => API.get('/users/privacy/export')
export const startAccountDeletion = () => API.post('/users/privacy/deletion/start')
export const confirmAccountDeletion = (otp) => API.post('/users/privacy/deletion/confirm', { otp })

// PRODUCTS
export const getProducts = (params, config = {}) => API.get('/products', { params, ...config })
export const getProductSuggestions = (params, signal) => API.get('/products/suggestions', { params, signal })
export const getMySellerProducts = () => API.get('/products/mine')
export const getProduct = (id, market) => API.get(`/products/${id}`, { params: { market } })
export const createProduct = (data) => API.post('/products', data)
export const updateProduct = (id, data) => API.put(`/products/${id}`, data)
export const deleteProduct = (id) => API.delete(`/products/${id}`)

// TRUST & SAFETY
export const reportListing = (id, data) => API.post(`/reports/listings/${id}`, data)
export const getMyListingReports = () => API.get('/reports/mine')

// ORDERS
export const createOrder = (data, idempotencyKey) => API.post('/orders', data, {
  headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
})
export const getCheckoutOptions = (data) => API.post(data.marketCode === 'NG' ? '/paystack/quote' : '/orders/checkout-options', data)
export const checkoutNigeria = (data, key) => API.post('/paystack/orders', data, { headers: { 'Idempotency-Key': key } })
export const getMyOrders = () => API.get('/orders/myorders')
export const getSellerOrders = () => API.get('/orders/seller')
export const getOrder = (id, signal) => API.get(`/orders/${id}`, { signal })
export const cancelOrder = (id, data) => API.put(`/orders/${id}/cancel`, data)
export const openOrderDispute = (id, data) => API.post(`/orders/${id}/dispute`, data)
export const addOrderSupportNote = (id, data) => API.post(`/orders/${id}/support-notes`, data)
export const updateSellerOrderStatus = (id, data) => API.put(`/orders/${id}/fulfillment`, data)
export const payOrder = (id, data) => API.put(`/orders/${id}/pay`, data)

// REVIEWS
export const getMyReview = id => API.get('/reviews/' + id + '/mine')
export const submitProductReview = (id, data) => API.post('/reviews/' + id, data)
export const withdrawProductReview = id => API.delete('/reviews/' + id)
export const getReviews = (productId) => API.get(`/reviews/${productId}`)
export const reportReview = (reviewId, data) => API.post(`/reviews/${reviewId}/report`, data)

// PROMOTIONS
export const getPromotionPlans = (params) => API.get('/promotions/plans', { params })
export const getSellerStorefront = (id, params, signal) => API.get(`/promotions/storefront/${encodeURIComponent(id)}`, { params, signal })
export const getHomepagePromotions = (params, signal) => API.get('/promotions/homepage', { params, signal })
export const getFragrancePromotions = (params, signal) => API.get('/promotions/fragrance', { params, signal })
export const getPromotionAvailability = (params) => API.get('/promotions/availability', { params })
export const getMyPromotions = () => API.get('/promotions/mine')
export const initializeHomepagePromotion = (data) => API.post(data.marketCode === 'NG' ? '/paystack/promotions' : '/stripe/seller/promotions/homepage', data)
export const verifyPaystackPayment = ref => API.post('/paystack/verify/' + encodeURIComponent(ref))
export const cancelNigerianCampaign = id => API.put('/paystack/promotions/' + encodeURIComponent(id) + '/cancel')
export const confirmOrderReceived = id => API.put('/orders/' + encodeURIComponent(id) + '/received')
export const verifyHomepagePromotion = (sessionId) => sessionId.startsWith('glory-ng-ad-') ? verifyPaystackPayment(sessionId) : API.get(`/stripe/seller/promotions/homepage/verify/${sessionId}`)
export const submitHomepageVideoDraft = (data) => API.post('/promotions/video-drafts', data)
export const replaceCampaignCreative = (id, data) => API.put(`/promotions/${encodeURIComponent(id)}/creative`, data)

// REGIONAL MARKETPLACE
export const getMarketplaceMarkets = (signal) => API.get('/marketplace/markets', { signal })
export const getMarketplaceConfig = (market) => API.get('/marketplace/config', { params: { market } })
export const checkoutStorefront = data => API.post('/marketplace/storefront/checkout', data)
export const verifyStorefront = reference => API.post('/marketplace/storefront/verify', { reference })
export const getMarketplaceSellerStatus = () => API.get('/marketplace/seller/status')

// SKIN GUIDE
export const getSkinGuideStatus = () => API.get('/skin-guide/status')
export const startSkinGuideClinicianChat = () => API.post('/skin-guide/clinician-handoff')

// UPLOAD
export const uploadImage = (data) => API.post('/upload', data)
export const reprocessProductImage = (data) => API.post('/upload/reprocess-product-image', data)
export const uploadSellerDocument = (data) => API.post('/upload/seller-document', data)
export const getUkSellerTaxStatus = () => API.get('/users/seller/uk-tax-number')
export const saveUkSellerTaxNumber = (nationalInsuranceNumber) => API.put('/users/seller/uk-tax-number', { nationalInsuranceNumber })
export const uploadPromotionMedia = (data) => API.post('/upload/promotion-media', data)
export const uploadPromotionHeroMedia = (data) => API.post('/upload/promotion-hero-media', data)
export const uploadSellerBanner = (scope, data) => API.post(`/upload/seller-banner/${encodeURIComponent(scope)}`, data)

// PAYMENTS
export const initializeStripePayment = (data) => API.post('/stripe/initialize', data)
export const verifyStripePayment = (sessionId, signal) => API.get(`/stripe/verify/${sessionId}`, { signal })
export const getStripeStatus = () => API.get('/stripe/status')
export const getSellerPaymentStatus = () => API.get('/stripe/seller/status')
export const getSellerIdentityStatus = () => API.get('/stripe/seller/identity/status')
export const startSellerIdentityVerification = (data) => API.post('/stripe/seller/identity/session', data)
export const initializeSellerActivation = () => API.post('/stripe/seller/activation')
export const verifySellerActivation = (sessionId) => API.get(`/stripe/seller/activation/verify/${sessionId}`)
export const initializeSellerSubscription = (data) => API.post('/stripe/seller/subscription', data)
export const verifySellerSubscription = (sessionId) => API.get(`/stripe/seller/subscription/verify/${sessionId}`)
export const openSellerBillingPortal = (action) => API.post('/stripe/seller/subscription/portal', { action })
export const initializeSellerPayouts = () => API.post('/stripe/connect/onboard')

// ADMIN
const regionalSellerPath = (market, seller, document) => {
  const root = `/admin/regional-operations/${encodeURIComponent(market)}/sellers`
  return seller ? `${root}/${encodeURIComponent(seller)}/documents/${encodeURIComponent(document)}` : root
}
export const getRegionalSellerQueue = (market, before, signal) => API.get(regionalSellerPath(market), {
  params: before ? { before } : {}, signal
})
export const downloadRegionalSellerEvidence = (market, seller, document) => API.get(
  regionalSellerPath(market, seller, document), { responseType: 'blob' }
)
export const reviewRegionalSellerEvidence = (market, seller, document, data) => API.put(
  regionalSellerPath(market, seller, document), data
)
export const getRegionalSummary = signal => API.get('/admin/regional-operations/summary', { signal })
export const getRegionalOperations = signal => API.get('/admin/regional-operations', { signal })
export const updateRegionalRequirement = (market, key, data) => API.put(
  `/admin/regional-operations/${encodeURIComponent(market)}/requirements/${encodeURIComponent(key)}`, data
)
export const getVerificationMarkets = signal => API.get('/admin/verification/access', { signal })
export const getVerificationQueue = (market, params, signal) => API.get(
  `/admin/verification/${encodeURIComponent(market)}/sellers`, { params, signal }
)
export const getAdminStats = () => API.get('/admin/stats')
export const getAllUsers = () => API.get('/admin/users')
export const getAllOrders = () => API.get('/admin/orders')
export const getAdminProducts = () => API.get('/admin/products')
export const backfillProductImages = (data) => API.post('/admin/products/image-processing/backfill', data)
export const updateProductStatus = (id, data) => API.put(`/admin/products/${id}/status`, data)
export const deleteUser = (id) => API.delete(`/admin/users/${id}`)
export const deleteAdminProduct = (id) => API.delete(`/admin/products/${id}`)
export const makeSeller = (id) => API.put(`/admin/users/${id}/makeseller`)
export const updateSellerStatus = (id, data) => API.put(`/admin/users/${id}/seller-status`, data)
export const getSellerDocumentUrl = (userId, documentId) => API.get(`/admin/users/${userId}/documents/${documentId}`)
export const updateSellerDocumentStatus = (userId, documentId, data) => API.put(`/admin/users/${userId}/documents/${documentId}`, data)
export const resolveCancellation = (orderId, data) => API.put(`/admin/orders/${orderId}/cancellation`, data)
export const resolveDispute = (orderId, data) => API.put(`/admin/orders/${orderId}/dispute`, data)
export const addAdminOrderNote = (orderId, data) => API.post(`/admin/orders/${orderId}/notes`, data)
export const getAdminAudit = (params) => API.get('/admin/audit', { params })
export const getAdminListingReports = (params) => API.get('/reports/admin', { params })
export const updateListingReport = (id, data) => API.put(`/reports/admin/${id}`, data)
export const getFraudCaseEvidence = (id) => API.get(`/reports/admin/${id}/evidence`)
export const getAdminReviews = (params) => API.get('/reviews/admin', { params })
export const updateAdminReview = (id, data) => API.put(`/reviews/admin/${id}`, data)
export const getAdminPromotions = (params) => API.get('/admin/promotions', { params })
export const reviewPromotionCreative = (id, data) => API.put(`/admin/promotions/${id}/creative-review`, data)

export const getAdminAccessCapability = signal => API.get('/admin/access/capability', { signal })
export const findAdminAccessAccount = email => API.post('/admin/access/account/lookup', { email })
export const updateAdminAccess = (scope, grant, data) => grant
  ? API.put('/admin/access/' + scope, data)
  : API.delete('/admin/access/' + scope, { data })

export default API
