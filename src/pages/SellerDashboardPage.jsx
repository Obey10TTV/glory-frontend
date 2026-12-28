import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import SellerOrders from '../components/SellerOrders'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Loader from '../components/Loader'
import Message from '../components/Message'
import UkSellerTaxField from '../components/UkSellerTaxField'
import CampaignImageEditor, { CampaignMediaPreview, campaignMediaTypes, uploadCampaignMedia } from '../components/CampaignImageEditor'
import { useUser } from '../context/UserContext'
import { hasSellerIdentity } from '../utils/sellerOnboarding'
import './SellerWorkspace.css'
import './SellerAccountLayout.css'
import './SellerListingForm.css'
import {
  cancelNigerianCampaign,
  checkSellerReview,
  createProduct,
  getPromotionAvailability,
  getApiErrorMessage,
  deleteProduct,
  getMyPromotions,
  getMySellerProducts,
  getSellerIdentityStatus,
  getMarketplaceSellerStatus,
  getSellerPaymentStatus,
  getUserProfile,
  initializeSellerPayouts,
  initializeSellerActivation,
  initializeSellerSubscription,
  initializeHomepagePromotion,
  openSellerBillingPortal,
  startSellerIdentityVerification,
  updateProduct,
  updateSellerProfile,
  uploadImage,
  reprocessProductImage,
  uploadSellerDocument,
  submitHomepageVideoDraft,
  verifySellerActivation,
  verifySellerSubscription,
  verifyHomepagePromotion,
} from '../api'
import {
  FiCheckCircle,
  FiChevronDown,
  FiChevronRight,
  FiClock,
  FiDollarSign,
  FiEdit3,
  FiFileText,
  FiImage,
  FiPackage,
  FiPlus,
  FiSave,
  FiSettings,
  FiShield,
  FiTrendingUp,
  FiTrash2,
  FiUser,
  FiX,
  FiXCircle
} from 'react-icons/fi'
import { formatCurrency, formatMinorCurrency } from '../utils/currency'
import { categoryProductTypes, isCosmeticProduct, jewelleryMaterials, productTypesForCategory } from '../utils/catalogTaxonomy'
import { getMarket } from '../data/markets'
import { useMarket } from '../context/MarketContext'
import { getGalleryImageUrl, getProductCardImageUrls, getProductImageUrl, PRODUCT_IMAGE_BACKGROUNDS } from '../utils/productImage'

const MIN_PRODUCT_PHOTOS = 3
const MAX_GALLERY_PHOTOS = 6
const emptyCreative = {
  headline: '', copy: '', mediaUrl: '', mediaType: 'video', ctaLabel: 'View product', safetyDeclaration: false
}

function ListingThumbnail({ product }) {
  const [failed, setFailed] = useState([])
  const source = [getProductImageUrl(product, 'thumbnail'), ...getProductCardImageUrls(product)]
    .find(url => url && !failed.includes(url))
  return (
    <div className='glory-dashboard-thumbnail'>
      {source
        ? <img src={source} alt='' loading='lazy' onError={() => setFailed(previous => [...previous, source])} />
        : <FiImage size={19} role='img' aria-label='Product photo unavailable' />}
    </div>
  )
}

const emptySellerProfile = {
  marketCode: 'GB',
  brandName: '',
  storeName: '',
  bio: '',
  businessEmail: '',
  phone: '',
  city: '',
  province: '',
  country: 'United Kingdom',
  website: '',
  instagram: '',
  businessType: 'independent_seller',
  taxStatus: 'not_registered',
  returnPolicy: 'not_specified',
  returnPolicyDetail: '',
  responseTimeCommitment: 'not_specified',
  acceptedPaymentMethods: ['card'],
  activationStatus: 'unpaid',
  payoutStatus: 'not_started',
  verificationStatus: 'incomplete',
  verificationNote: '',
  identityVerification: {
    provider: 'none',
    status: 'not_started',
    lastErrorReason: ''
  }
}

const emptySellerPayments = {
  marketCode: 'GB',
  marketName: 'United Kingdom',
  currency: 'GBP',
  billingProvider: 'stripe',
  billingEnabled: false,
  activation: {
    required: true,
    paymentAvailable: false,
    feePence: 0,
    currency: 'GBP',
    status: 'unpaid'
  },
  membership: {
    planCode: 'starter',
    requestedPlanCode: 'starter',
    label: 'Starter',
    status: 'active',
    activeListingLimit: 5,
    promotionDiscountBps: 0,
    cancelAtPeriodEnd: false
  },
  sellerPlans: [],
  payouts: {
    setupAvailable: false,
    status: 'not_started',
    detailsSubmitted: false,
    chargesEnabled: false,
    payoutsEnabled: false
  },
  acceptedPaymentMethods: ['card'],
  paymentMethods: [],
  sellerAcceptedPaymentMethods: []
}

const emptyListingEvidence = {
  condition: 'new_sealed',
  batchCode: '',
  expiryOrPao: '',
  supplierInvoiceAvailable: false,
  supplierInvoiceReference: '',
  safetyDocumentationAvailable: false,
  responsiblePersonName: '',
  packagingPhotosConfirmed: false,
  declarationAccepted: false
}

const emptyImageProcessing = {
  originalImageUrl: '',
  sourcePublicId: '',
  cutoutPublicId: '',
  processedImageUrl: '',
  thumbnailImageUrl: '',
  cardImageUrl: '',
  highResolutionImageUrl: '',
  backgroundRemoved: false,
  processingStatus: 'not_requested',
  processingError: '',
  useProcessedImage: true,
  presentationBackground: 'white'
}

const defaultDocumentKinds = {
  business: 'company_registration',
  tax: 'tax_registration',
  address: 'utility_bill',
  insurance: 'product_liability'
}

const priceGuidance = {
  Skincare: [12, 95], Haircare: [10, 75], Makeup: [10, 85], Nails: [8, 55],
  Lashes: [8, 45], 'Body Care': [10, 70], 'Body Liquid': [8, 55],
  Fragrance: [18, 180], 'Scented Candles': [16, 85], 'Tools & Accessories': [8, 120]
}

const sellerIdentityLabels = {
  not_started: 'Not started',
  requires_input: 'Action needed',
  processing: 'In progress',
  verified: 'Verified',
  cancelled: 'Cancelled',
  redacted: 'Check needed',
  redaction_pending: 'Updating'
}

const getPriceGuidance = (category, currency) => {
  if (currency === 'NGN') return null
  if (!category) return null
  const base = priceGuidance[category]
  if (!base) return null
  const multiplier = currency === 'USD' ? 1.25 : currency === 'CAD' ? 1.65 : 1
  return base.map(value => Math.round(value * multiplier))
}

const dashboardSections = [
  { key: 'listings', id: 'seller-listings', label: 'Listings', icon: FiPackage },
  { key: 'orders', id: 'seller-orders', label: 'Orders', icon: FiPackage },
  { key: 'plans', id: 'seller-plans', label: 'Seller plans', icon: FiDollarSign },
  { key: 'advertising', id: 'homepage-advertising', label: 'Advertising', icon: FiTrendingUp },
  { key: 'settings', id: 'seller-store-setup', label: 'Store settings', icon: FiSettings },
]

const checkoutSection = { activation: 'listings', membership: 'plans', promotion: 'advertising' }

const SellerDashboardPage = ({ onboarding }) => {
  const { markets } = useMarket()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, login } = useUser()
  const userId = user?._id
  const userIsSeller = user?.isSeller
  const [chosenStep, setChosenStep] = useState(null)
  const stepHeading = useRef(null)
  const lastStep = useRef(null)
  const [allProducts, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showProductForm, setShowProductForm] = useState(false)
  const productDialogRef = useRef(null)
  const listingTriggerRef = useRef(null)
  const [editingProduct, setEditingProduct] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [profileSubmitting, setProfileSubmitting] = useState(false)
  const [sellerProfile, setSellerProfile] = useState(() => ({ ...emptySellerProfile, ...user?.sellerProfile }))
  const [sellerPayments, setSellerPayments] = useState(emptySellerPayments)
  const operatingMarket = getMarket(user?.sellerProfile?.marketCode || sellerPayments.marketCode)
  const sellerCurrency = operatingMarket.currency
  const products = useMemo(() => allProducts.filter(product => product.marketCode === operatingMarket.code && product.currency === sellerCurrency), [allProducts, operatingMarket.code, sellerCurrency])
  const [promotionPlans, setPromotionPlans] = useState([])
  const [promotions, setPromotions] = useState([])
  const [selectedPromotionListingId, setSelectedPromotionListingId] = useState('')
  const requestedCampaign = searchParams.get('campaign')
  const checkoutReturn = Object.keys(checkoutSection).find(flow => searchParams.has(flow))
  const requestedSection = searchParams.get('section')
  const activeSection = searchParams.has('payout') ? 'settings' : checkoutSection[checkoutReturn]
    || dashboardSections.find(section => section.key === requestedSection)?.key
    || (requestedCampaign ? 'advertising' : dashboardSections.find(section => hash === '#' + section.id)?.key)
    || 'listings'
  const [selectedPromotionPlanCode, setSelectedPromotionPlanCode] = useState(() => requestedCampaign || '')
  const [promotionStartDates, setPromotionStartDates] = useState([])
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0)
  const [selectedPromotionStartDate, setSelectedPromotionStartDate] = useState('')
  const [acceptedPromotionTerms, setAcceptedPromotionTerms] = useState('')
  const [promotionAvailabilityLoading, setPromotionAvailabilityLoading] = useState(false)
  const [paymentAction, setPaymentAction] = useState('')
  const [chosenPlanCode, setChosenPlanCode] = useState('')
  const [planError, setPlanError] = useState('')
  const [customAdImage, setCustomAdImage] = useState(false)
  const [documentUploading, setDocumentUploading] = useState('')
  const [documentKinds, setDocumentKinds] = useState(defaultDocumentKinds)
  const [openEvidence, setOpenEvidence] = useState(undefined)
  const [identityDisclosureAccepted, setIdentityDisclosureAccepted] = useState(false)

  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [compareAtPrice, setCompareAtPrice] = useState('')
  const [sku, setSku] = useState('')
  const [size, setSize] = useState('')
  const [productType, setProductType] = useState('')
  const [selectedJewelleryMaterials, setSelectedJewelleryMaterials] = useState([])
  const [countryOfOrigin, setCountryOfOrigin] = useState('')
  const [barcode, setBarcode] = useState('')
  const [description, setDescription] = useState('')
  const [ingredients, setIngredients] = useState('')
  const [howToUse, setHowToUse] = useState('')
  const [keyBenefits, setKeyBenefits] = useState('')
  const [category, setCategory] = useState('')
  const isJewellery = category === 'Jewellery'
  const [brand, setBrand] = useState('')
  const [countInStock, setCountInStock] = useState('')
  const [lowStockThreshold, setLowStockThreshold] = useState('5')
  const [image, setImage] = useState('')
  const [imageProcessing, setImageProcessing] = useState({ ...emptyImageProcessing })
  const [images, setImages] = useState([])
  const [galleryImageProcessing, setGalleryImageProcessing] = useState([])
  const [variants, setVariants] = useState([])
  const [listingEvidence, setListingEvidence] = useState({ ...emptyListingEvidence })
  const [listingPaymentMethods, setListingPaymentMethods] = useState(['card'])
  const [videoCreative, setVideoCreative] = useState(emptyCreative)
  const [videoUploading, setVideoUploading] = useState(false)

  const categories = Object.keys(categoryProductTypes)
  const galleryPhotos = [...new Set(images.filter(photo => photo && photo !== image))]
  const productPhotoCount = galleryPhotos.length + Number(Boolean(image))

  const normalizeSellerProfile = (profile = {}) => ({
    ...emptySellerProfile,
    ...profile,
    acceptedPaymentMethods: profile.acceptedPaymentMethods?.length ? profile.acceptedPaymentMethods : ['card']
  })

  const refreshPayoutStatus = useCallback(async () => {
    try {
      const { data } = await getSellerPaymentStatus()
      setSellerPayments(current => ({ ...current, payouts: data.payouts }))
    } catch {
      setError('Could not confirm your payout status. Try checking again shortly.')
    }
  }, [])

  const refreshSellerPaymentStatus = useCallback(async () => {
    const { data } = await getMarketplaceSellerStatus()
    setSellerPayments({
      ...emptySellerPayments,
      ...data,
      activation: { ...emptySellerPayments.activation, ...(data.activation || {}) },
      membership: { ...emptySellerPayments.membership, ...(data.membership || {}) },
      payouts: { ...emptySellerPayments.payouts, ...(data.payouts || {}) }
    })
    const regionalPlans = Array.isArray(data.promotionPlans) ? data.promotionPlans : []
    setPromotionPlans(regionalPlans)
    setSelectedPromotionPlanCode(current => (
      regionalPlans.some(plan => plan.code === current)
        ? current
        : regionalPlans.find(plan => plan.recommended)?.code || regionalPlans[0]?.code || ''
    ))
    return data
  }, [])

  const refreshPromotions = useCallback(async () => {
    const promotionsResponse = await getMyPromotions()
    setPromotions(Array.isArray(promotionsResponse.data) ? promotionsResponse.data : [])
  }, [])

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true)
      const productResponse = await getMySellerProducts()
      setProducts(Array.isArray(productResponse.data) ? productResponse.data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load seller products')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!userId) {
      navigate('/login')
      return
    }
    if (!userIsSeller) {
      navigate('/')
      return
    }
    if (!onboarding) {
      fetchProducts()
      refreshPromotions().catch(() => undefined)
    }
  }, [userId, userIsSeller, onboarding, navigate, fetchProducts, refreshPromotions])

  const fragranceCampaign = selectedPromotionPlanCode === 'fragrance_spotlight_7'
  const promotableProducts = useMemo(() => products.filter((product) => (
      product.approvalStatus === 'approved'
      && Number(product.countInStock || 0) > 0
      && product.marketCode === sellerPayments.marketCode
      && product.planVisibilityStatus !== 'paused'
      && (!fragranceCampaign || product.category === 'Fragrance')
    )), [products, sellerPayments.marketCode, fragranceCampaign])

  useEffect(() => {
    if (!promotableProducts.some((product) => product._id === selectedPromotionListingId)) {
      setSelectedPromotionListingId(promotableProducts[0]?._id || '')
    }
  }, [promotableProducts, selectedPromotionListingId])

  useEffect(() => {
    if (onboarding || !userIsSeller || !selectedPromotionPlanCode || !selectedPromotionListingId) {
      setPromotionStartDates([])
      setSelectedPromotionStartDate('')
      return undefined
    }

    let active = true
    setPromotionAvailabilityLoading(true)
    getPromotionAvailability({ planCode: selectedPromotionPlanCode })
      .then(({ data }) => {
        if (!active) return
        const startDates = Array.isArray(data?.startDates) ? data.startDates : []
        setPromotionStartDates(startDates)
        setSelectedPromotionStartDate(current => startDates.includes(current) ? current : (startDates[0] || ''))
      })
      .catch(() => {
        if (!active) return
        setPromotionStartDates([])
        setSelectedPromotionStartDate('')
      })
      .finally(() => {
        if (active) setPromotionAvailabilityLoading(false)
      })

    return () => {
      active = false
    }
  }, [onboarding, userIsSeller, selectedPromotionPlanCode, selectedPromotionListingId, sellerPayments.marketCode, availabilityRefresh])

  useEffect(() => {
    if (!userIsSeller) return

    let active = true

    const fetchSellerProfile = async () => {
      try {
        const [{ data }, paymentData] = await Promise.all([
          onboarding ? checkSellerReview() : getUserProfile(),
          refreshSellerPaymentStatus().catch(() => null)
        ])
        if (!active) return
        setSellerProfile(normalizeSellerProfile(data.sellerProfile))
        login(data)
        if (paymentData?.acceptedPaymentMethods) {
          setSellerProfile(current => ({
            ...current,
            acceptedPaymentMethods: paymentData.acceptedPaymentMethods
          }))
        }
      } catch (err) {
        if (active) {
          setError('Could not refresh your store details. Please reload before making changes.')
        }
      }
    }

    fetchSellerProfile()

    return () => {
      active = false
    }
  }, [userId, userIsSeller, onboarding, login, refreshSellerPaymentStatus])

  useEffect(() => {
    if (!userIsSeller || onboarding || searchParams.get('payout') !== 'return') return
    if (!sellerPayments.payouts.setupAvailable) return
    setSearchParams({ section: 'settings' }, { replace: true })
    refreshPayoutStatus()
  }, [userIsSeller, onboarding, searchParams, setSearchParams, refreshPayoutStatus, sellerPayments.payouts.setupAvailable])

  useEffect(() => {
    if (!userIsSeller || searchParams.get('identity') !== 'return') return
    let active = true
    setPaymentAction('identity-status')
    getSellerIdentityStatus()
      .then(async ({ data: identity }) => {
        const { data } = await getUserProfile()
        if (!active) return
        setSellerProfile(normalizeSellerProfile(data.sellerProfile))
        login(data)
        if (identity.status === 'verified') {
          setSuccess('Identity check completed. Add the remaining business evidence and submit your store for review.')
        } else if (identity.status === 'processing') {
          setSuccess('Stripe is processing your identity check. Use “Check verification status” to refresh the result.')
        } else {
          setError(identity.lastErrorReason || 'The identity check needs another attempt.')
        }
        const nextParams = new URLSearchParams(searchParams)
        nextParams.delete('identity')
        setSearchParams(nextParams, { replace: true })
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Could not refresh identity verification.'))
      })
      .finally(() => {
        if (active) setPaymentAction('')
      })
    return () => {
      active = false
    }
  }, [userIsSeller, searchParams, setSearchParams, login])

  useEffect(() => {
    const sessionId = searchParams.get('session_id')
    if (!userIsSeller || searchParams.get('activation') !== 'success' || !sessionId) return

    let active = true
    setPaymentAction('activation-verify')
    verifySellerActivation(sessionId)
      .then(async ({ data: payment }) => {
        if (!active) return
        await refreshSellerPaymentStatus()
        const { data } = await getUserProfile()
        if (!active) return
        setSellerProfile(normalizeSellerProfile(data.sellerProfile))
        login(data)
        if (['paid', 'waived'].includes(payment.activationStatus)) setSuccess('Seller activation confirmed. You can now upload products.')
        else setError('Your activation payment is still being confirmed. Refresh the dashboard shortly.')
        setSearchParams({}, { replace: true })
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not verify seller activation payment')
      })
      .finally(() => {
        if (active) setPaymentAction('')
      })

    return () => {
      active = false
    }
  }, [
    userIsSeller,
    searchParams,
    setSearchParams,
    refreshSellerPaymentStatus,
    login
  ])

  useEffect(() => {
    const sessionId = searchParams.get('session_id')
    if (!userIsSeller || searchParams.get('membership') !== 'success' || !sessionId) return

    let active = true
    setPaymentAction('membership-verify')
    const verification = verifySellerSubscription(sessionId)
    verification
      .then(async ({ data }) => {
        if (!active) return
        await refreshSellerPaymentStatus()
        setSuccess(`${data.planCode || 'Paid'} seller plan activated.`)
        setSearchParams({ section: 'plans' }, { replace: true })
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not verify the seller plan payment')
      })
      .finally(() => {
        if (active) setPaymentAction('')
      })

    return () => {
      active = false
    }
  }, [userIsSeller, searchParams, setSearchParams, refreshSellerPaymentStatus])

  useEffect(() => {
    const sessionId = searchParams.get('session_id')
    if (!userIsSeller || searchParams.get('promotion') !== 'success' || !sessionId) return

    let active = true
    setPaymentAction('promotion-verify')
    const verification = verifyHomepagePromotion(sessionId)
    verification
      .then(async ({ data }) => {
        if (!active) return
        await refreshPromotions()
        if (data?.promotionStatus === 'active') {
          setSuccess('Your sponsored homepage placement is now active and clearly labelled for shoppers.')
        } else if (data?.promotionStatus === 'scheduled') {
          setSuccess('Your homepage campaign is booked. It will go live automatically on its selected start date.')
        } else {
          setError('Your payment was received, but this promotion needs a Trust & Safety review before it can appear.')
        }
        setSearchParams({ section: 'advertising' }, { replace: true })
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not verify the promotion payment')
      })
      .finally(() => {
        if (active) setPaymentAction('')
      })

    return () => {
      active = false
    }
  }, [userIsSeller, searchParams, setSearchParams, refreshPromotions])

  useEffect(() => {
    if (!userIsSeller) return
    const cancelledFlow = ['membership', 'promotion', 'activation']
      .find(flow => searchParams.get(flow) === 'cancelled')
    if (!cancelledFlow) return
    setError('Checkout was cancelled. Nothing was charged and your current seller access has not changed.')
    setSearchParams({ section: checkoutSection[cancelledFlow] }, { replace: true })
  }, [userIsSeller, searchParams, setSearchParams])

  const resetProductForm = () => {
    setName('')
    setPrice('')
    setCompareAtPrice('')
    setSku('')
    setSize('')
    setProductType('')
    setCountryOfOrigin('')
    setBarcode('')
    setDescription('')
    setIngredients('')
    setHowToUse('')
    setKeyBenefits('')
    setCategory('')
    setSelectedJewelleryMaterials([])
    setBrand(sellerProfile.brandName || sellerProfile.storeName || '')
    setCountInStock('')
    setLowStockThreshold('5')
    setImage('')
    setImageProcessing({ ...emptyImageProcessing })
    setImages([])
    setGalleryImageProcessing([])
    setVariants([])
    setListingEvidence({ ...emptyListingEvidence })
    setListingPaymentMethods(sellerProfile.acceptedPaymentMethods?.length ? sellerProfile.acceptedPaymentMethods : ['card'])
    setEditingProduct(null)
  }

  const openNewProductForm = event => {
    const profileVerified = sellerProfile.verificationStatus === 'verified'
    const accountSecured = Boolean(user?.twoFactorEnabled)
    const activationComplete = !sellerPayments.activation.required
      || ['paid', 'waived'].includes(sellerPayments.activation.status)
    if (!user?.isAdmin && (!profileVerified || !accountSecured || !activationComplete)) {
      setError(`Complete seller verification, email security and two-factor authentication${sellerPayments.activation.required ? ', then platform activation' : ''} before adding a listing.`)
      return
    }
    resetProductForm()
    listingTriggerRef.current = event.currentTarget
    setBrand(sellerProfile.brandName || sellerProfile.storeName || '')
    setError('')
    setShowProductForm(true)
  }

  const openEditProductForm = (product, trigger) => {
    listingTriggerRef.current = trigger
    setEditingProduct(product)
    setName(product.name || '')
    setPrice(String(product.price || ''))
    setCompareAtPrice(product.compareAtPrice ? String(product.compareAtPrice) : '')
    setSku(product.sku || '')
    setSize(product.size || '')
    setProductType(product.productType || '')
    setCountryOfOrigin(product.countryOfOrigin || '')
    setBarcode(product.barcode || '')
    setDescription(product.description || '')
    setIngredients(product.ingredients || '')
    setHowToUse(product.howToUse || '')
    setKeyBenefits((product.keyBenefits || []).join('\n'))
    setCategory(product.category || '')
    setSelectedJewelleryMaterials(product.jewelleryMaterials || [])
    setBrand(sellerProfile.brandName || product.brand || '')
    setCountInStock(String(product.countInStock || 0))
    setLowStockThreshold(String(product.lowStockThreshold ?? 5))
    setImage(product.image || '')
    setImageProcessing({ ...emptyImageProcessing, ...(product.imageProcessing || {}), originalImageUrl: product.imageProcessing?.originalImageUrl || product.image || '' })
    setImages(product.images || [])
    setGalleryImageProcessing(product.galleryImageProcessing || [])
    setVariants((product.variants || []).map(variant => ({
      _id: variant._id,
      name: variant.name || '',
      sku: variant.sku || '',
      price: variant.price || '',
      countInStock: variant.countInStock ?? 0,
      image: variant.image || ''
    })))
    setListingEvidence({
      ...emptyListingEvidence,
      condition: product.listingEvidence?.condition || emptyListingEvidence.condition,
      batchCode: product.listingEvidence?.batchCode || '',
      expiryOrPao: product.listingEvidence?.expiryOrPao || '',
      supplierInvoiceAvailable: Boolean(product.listingEvidence?.supplierInvoiceAvailable),
      supplierInvoiceReference: product.listingEvidence?.supplierInvoiceReference || '',
      safetyDocumentationAvailable: Boolean(product.listingEvidence?.safetyDocumentationAvailable),
      responsiblePersonName: product.listingEvidence?.responsiblePersonName || '',
      packagingPhotosConfirmed: Boolean(product.listingEvidence?.packagingPhotosConfirmed),
      declarationAccepted: Boolean(product.listingEvidence?.declarationAccepted)
    })
    setListingPaymentMethods(product.acceptedPaymentMethods?.length
      ? product.acceptedPaymentMethods
      : (sellerProfile.acceptedPaymentMethods?.length ? sellerProfile.acceptedPaymentMethods : ['card']))
    setError('')
    setShowProductForm(true)
  }

  const closeProductForm = () => {
    productDialogRef.current?.close()
    listingTriggerRef.current?.focus({ preventScroll: true })
    setShowProductForm(false)
    resetProductForm()
  }

  const handleImageUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return
    event.target.value = ''

    setUploading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('image', file)
      formData.append('purpose', 'product_primary')
      formData.append('presentationBackground', imageProcessing.presentationBackground)
      const { data } = await uploadImage(formData)
      setImage(data.url)
      setImageProcessing({ ...emptyImageProcessing, ...(data.imageProcessing || {}), originalImageUrl: data.url })
    } catch (err) {
      setError(err.response?.data?.message || 'Image upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleReprocessImage = async () => {
    if (!imageProcessing.sourcePublicId || !image) return
    setError('')
    setImageProcessing(current => ({ ...current, processingStatus: 'processing', processingError: '' }))
    try {
      const { data } = await reprocessProductImage({
        sourcePublicId: imageProcessing.sourcePublicId,
        cutoutPublicId: imageProcessing.cutoutPublicId,
        originalImageUrl: image,
        presentationBackground: imageProcessing.presentationBackground,
        useProcessedImage: imageProcessing.useProcessedImage
      })
      setImageProcessing(current => current.originalImageUrl === image ? { ...current, ...data.imageProcessing } : current)
    } catch (err) {
      setImageProcessing(current => current.originalImageUrl === image ? {
        ...current,
        processingStatus: 'failed',
        processingError: err.response?.data?.message || 'Glory Optimised could not be prepared.'
      } : current)
    }
  }

  const { processingStatus, processedImageUrl, cardImageUrl } = imageProcessing
  useEffect(() => {
    const dialog = productDialogRef.current
    if (!showProductForm || !dialog) return undefined
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [showProductForm, onboarding])

  useEffect(() => {
    if (!showProductForm || processingStatus !== 'processing' || !processedImageUrl) return undefined
    let active = true
    let retryTimer
    let attempts = 0
    let checks = []
    const pending = new Set([processedImageUrl, cardImageUrl || processedImageUrl])

    const check = () => {
      attempts++
      checks.forEach(preview => { preview.onload = null })
      checks = [...pending].map(url => {
        const preview = new Image()
        preview.onload = () => {
          pending.delete(url)
          if (active && pending.size === 0) {
            window.clearTimeout(retryTimer)
            setImageProcessing(current => current.processedImageUrl === processedImageUrl ? {
              ...current, processingStatus: 'completed', backgroundRemoved: true, processingError: ''
            } : current)
          }
        }
        const requestUrl = new URL(url, window.location.href)
        if (attempts > 1) requestUrl.searchParams.set('glory_retry', String(attempts))
        preview.src = requestUrl.href
        return preview
      })
      retryTimer = window.setTimeout(() => {
        if (attempts < 12) {
          check()
        } else if (active) {
          setImageProcessing(current => current.processedImageUrl === processedImageUrl
            ? { ...current, processingStatus: 'pending' }
            : current)
        }
      }, 4000)
    }
    check()
    return () => {
      active = false
      window.clearTimeout(retryTimer)
      checks.forEach(preview => {
        preview.onload = null
        preview.removeAttribute('src')
      })
    }
  }, [showProductForm, processingStatus, processedImageUrl, cardImageUrl])

  const handleGalleryUpload = async (event) => {
    const files = Array.from(event.target.files || []).slice(0, Math.max(0, MAX_GALLERY_PHOTOS - galleryPhotos.length))
    if (!files.length) return
    event.target.value = ''
    setUploading(true)
    setError('')
    try {
      for (const file of files) {
        const formData = new FormData()
        formData.append('image', file)
        formData.append('purpose', 'product_gallery')
        const { data } = await uploadImage(formData)
        setImages(current => [...new Set([...current, data.url])])
        if (data.imageProcessing) {
          setGalleryImageProcessing(current => [
            ...current.filter(record => record.originalImageUrl !== data.url),
            { ...data.imageProcessing, originalImageUrl: data.url },
          ])
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gallery upload failed')
    } finally {
      setUploading(false)
    }
  }

  const updateVariant = (index, field, value) => {
    setVariants(current => current.map((variant, variantIndex) => (
      variantIndex === index ? { ...variant, [field]: value } : variant
    )))
  }

  const getProductPayload = () => {
    const numericPrice = Number(price)
    const numericCompareAtPrice = compareAtPrice ? Number(compareAtPrice) : undefined
    const numericStock = Number(countInStock)
    const numericLowStockThreshold = Number(lowStockThreshold)
    const isCosmeticListing = isCosmeticProduct(category, productType)
    const listingBrand = sellerProfile.brandName.trim() || sellerProfile.storeName.trim()

    const benefitList = keyBenefits.split('\n').map(item => item.trim()).filter(Boolean).slice(0, 8)
    if (!image || productPhotoCount < MIN_PRODUCT_PHOTOS) {
      return { error: 'Upload a main photo and at least two other photos of the same product before submitting.' }
    }

    if (!name || !price || description.trim().length < 40 || !category || !listingBrand || !productType || !countryOfOrigin || countInStock === '' || benefitList.length < 2) {
      return { error: 'Complete the required listing details and add at least two benefits.' }
    }

    if (isJewellery && !selectedJewelleryMaterials.length) {
      return { error: 'Choose at least one material or stone used in the finished piece.' }
    }

    if (!listingEvidence.batchCode.trim() || !listingEvidence.responsiblePersonName.trim() || !listingEvidence.supplierInvoiceAvailable || !listingEvidence.packagingPhotosConfirmed || !listingEvidence.declarationAccepted) {
      return { error: 'Add the batch, lot or item reference, the responsible person or brand, and the required evidence confirmations before submitting.' }
    }

    if (isCosmeticListing && (!listingEvidence.expiryOrPao.trim() || !listingEvidence.safetyDocumentationAvailable)) {
      return { error: 'For cosmetics, add the expiry or PAO information and confirm that safety or compliance information can be provided for review.' }
    }

    if (!Number.isFinite(numericPrice) || numericPrice < 0.01 || Number(numericPrice.toFixed(2)) !== numericPrice || numericStock < 0 || numericLowStockThreshold < 0) {
      return { error: 'Please enter a valid price and stock quantity' }
    }

    if (numericCompareAtPrice && numericCompareAtPrice <= numericPrice) {
      return { error: 'Compare-at price must be higher than the selling price' }
    }

    if (!listingPaymentMethods.length) {
      return { error: 'Choose at least one payment method buyers can use for this listing.' }
    }

    return {
      payload: {
        name,
        price: numericPrice,
        compareAtPrice: numericCompareAtPrice,
        sku,
        size,
        productType,
        ...(isJewellery && { jewelleryMaterials: selectedJewelleryMaterials }),
        countryOfOrigin,
        barcode,
        description,
        ingredients: isJewellery ? '' : ingredients,
        howToUse,
        keyBenefits: benefitList,
        category,
        brand: listingBrand,
        countInStock: numericStock,
        lowStockThreshold: numericLowStockThreshold,
        image,
        imageProcessing,
        images: galleryPhotos,
        galleryImageProcessing: galleryImageProcessing.filter(photo => galleryPhotos.includes(photo.originalImageUrl)),
        acceptedPaymentMethods: listingPaymentMethods,
        listingEvidence: {
          condition: listingEvidence.condition,
          batchCode: listingEvidence.batchCode.trim(),
          expiryOrPao: isJewellery ? '' : listingEvidence.expiryOrPao.trim(),
          supplierInvoiceAvailable: listingEvidence.supplierInvoiceAvailable,
          supplierInvoiceReference: listingEvidence.supplierInvoiceReference.trim(),
          safetyDocumentationAvailable: listingEvidence.safetyDocumentationAvailable,
          responsiblePersonName: listingEvidence.responsiblePersonName.trim(),
          packagingPhotosConfirmed: listingEvidence.packagingPhotosConfirmed,
          declarationAccepted: listingEvidence.declarationAccepted
        },
        variants: variants.map(variant => ({
          name: variant.name.trim(),
          sku: variant.sku.trim(),
          price: variant.price === '' ? undefined : Number(variant.price),
          countInStock: Number(variant.countInStock) || 0,
          image: variant.image || ''
        })).filter(variant => variant.name)
      }
    }
  }

  const handleSaveProduct = async () => {
    const { payload, error: payloadError } = getProductPayload()

    if (payloadError) {
      setError(payloadError)
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      if (editingProduct) {
        await updateProduct(editingProduct._id, payload)
        setSuccess('Product updated and resubmitted for review.')
      } else {
        await createProduct(payload)
        setSuccess('Product submitted for review.')
      }
      closeProductForm()
      fetchProducts()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return
    try {
      await deleteProduct(id)
      setProducts(current => current.filter(product => product._id !== id))
      setSuccess('Product deleted successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product')
    }
  }

  const handleProfileChange = (field, value) => {
    setSellerProfile(current => ({
      ...current,
      [field]: value
    }))
  }

  const toggleSellerPaymentMethod = (method) => {
    setSellerProfile(current => {
      const selected = current.acceptedPaymentMethods || []
      if (selected.includes(method) && selected.length === 1) return current
      return {
        ...current,
        acceptedPaymentMethods: selected.includes(method)
          ? selected.filter(item => item !== method)
          : [...selected, method]
      }
    })
  }

  const toggleListingPaymentMethod = (method) => {
    setListingPaymentMethods(current => {
      if (current.includes(method) && current.length === 1) return current
      return current.includes(method)
        ? current.filter(item => item !== method)
        : [...current, method]
    })
  }

  const handleIdentityVerification = async () => {
    setPaymentAction('identity-start')
    setError('')
    setSuccess('')
    try {
      const { data } = await startSellerIdentityVerification({
        acceptDisclosure: identityDisclosureAccepted,
        campaign: requestedCampaign
      })
      if (data.alreadyVerified) {
        const profileResponse = await getUserProfile()
        setSellerProfile(normalizeSellerProfile(profileResponse.data.sellerProfile))
        login(profileResponse.data)
        setSuccess('Your identity is already verified.')
        setPaymentAction('')
        return
      }
      if (data.status === 'processing' && !data.url) {
        setSuccess('Stripe is processing your identity check. Use “Check verification status” to refresh the result.')
        setPaymentAction('')
        return
      }
      window.location.assign(data.url)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not start identity verification.'))
      setPaymentAction('')
    }
  }

  const handleDocumentUpload = async (type, file) => {
    if (!file) return
    setDocumentUploading(type)
    setError('')
    setSuccess('')
    try {
      const formData = new FormData()
      formData.append('type', type)
      formData.append('kind', documentKinds[type])
      formData.append('document', file)
      await uploadSellerDocument(formData)
      const { data } = await getUserProfile()
      setSellerProfile(normalizeSellerProfile(data.sellerProfile))
      login(data)
      setSuccess('Document uploaded privately for verification.')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Verification document upload failed.'))
    } finally {
      setDocumentUploading('')
    }
  }

  const handleSaveSellerProfile = async (submitForReview = false) => {
    setProfileSubmitting(true)
    setError('')
    setSuccess('')
    try {
      const { data } = await updateSellerProfile({
        ...sellerProfile,
        submitForReview
      })
      setSellerProfile(normalizeSellerProfile(data.sellerProfile))
      login(data)
      setChosenStep(null)
      await refreshSellerPaymentStatus().catch(() => undefined)
      if (!onboarding) await refreshPromotions().catch(() => undefined)
      setSuccess(submitForReview ? 'Store profile submitted for verification.' : 'Store profile saved.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save seller profile')
    } finally {
      setProfileSubmitting(false)
    }
  }

  const handleSellerActivation = async () => {
    if (paymentAction || !sellerPayments.activation.paymentAvailable) return
    setPaymentAction('activation')
    setError('')
    try {
      const { data } = await initializeSellerActivation()
      if (data.alreadyActive) {
        await refreshSellerPaymentStatus()
        setSuccess('Your seller account is already activated.')
        setPaymentAction('')
        return
      }
      window.location.assign(data.url)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start seller activation payment')
      setPaymentAction('')
    }
  }

  const handleSellerSubscription = async (planCode) => {
    setPaymentAction(`membership-${planCode}`)
    setPlanError('')
    try {
      const { data } = await initializeSellerSubscription({ planCode })
      if (!data.url) throw new Error('Regional billing is not available yet.')
      window.location.assign(data.url)
    } catch (err) {
      setPlanError(err.response?.data?.message || err.message || 'Could not start the seller plan checkout')
      setPaymentAction('')
    }
  }

  const handleBillingPortal = async (action) => {
    setPaymentAction(action === 'cancel' ? 'membership-cancel' : 'membership-portal')
    setError('')
    setPlanError('')
    try {
      const { data } = await openSellerBillingPortal(action)
      if (!data.url) throw new Error('Seller billing is unavailable right now.')
      window.location.assign(data.url)
    } catch (err) {
      if (action === 'cancel') setError(err.response?.data?.message || 'Could not open seller billing')
      else setPlanError(err.response?.data?.message || err.message || 'Could not open seller billing')
      setPaymentAction('')
    }
  }

  const handlePromotionMediaUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 25 * 1024 * 1024) {
      setError('Campaign videos must be 25 MB or smaller.')
      return
    }
    setVideoUploading(true)
    setError('')
    try {
      const { data } = await uploadCampaignMedia(homepagePromotionPlan.placement, file)
      setVideoCreative(current => ({ ...current, mediaUrl: data.url, mediaType: data.mediaType, receipt: data.receipt }))
    } catch (err) {
      setError(err.response?.data?.message || 'Campaign media upload failed')
    } finally {
      setVideoUploading(false)
    }
  }

  const handleHomepagePromotion = async () => {
    const plan = promotionPlans.find((item) => item.code === selectedPromotionPlanCode)
    if (!plan || !selectedPromotionListingId) {
      setError('Choose an approved, in-stock listing before starting a promotion.')
      return
    }

    if (promotionNeedsPayment) {
      if (!selectedPromotionStartDate) {
        setError('Choose an available campaign start date before checkout.')
        return
      }
    }

    setPaymentAction('promotion')
    setError('')
    try {
      if (campaignUsesCreative && !selectedVideoPromotion) {
        const { data } = await submitHomepageVideoDraft({
          listingId: selectedPromotionListingId,
          planCode: plan.code,
          marketCode: sellerPayments.marketCode,
          creativeHeadline: videoCreative.headline,
          creativeCopy: videoCreative.copy,
          creativeMediaUrl: videoCreative.mediaUrl,
          creativeMediaType: videoCreative.mediaType,
          creativeReceipt: videoCreative.receipt,
          creativeSafetyDeclaration: videoCreative.safetyDeclaration,
          creativeCtaLabel: videoCreative.ctaLabel
        })
        await refreshPromotions()
        setSuccess(data.message || 'Campaign submitted for review. You will pay only after approval.')
        setPaymentAction('')
        return
      }

      if (!sellerPayments.promotionBillingEnabled || !promotionTermsAccepted) {
        setError('Review and accept the advertising terms when campaign checkout is available.')
        setPaymentAction('')
        return
      }
      const { data } = await initializeHomepagePromotion({
        listingId: selectedPromotionListingId,
        planCode: plan.code,
        promotionId: selectedVideoPromotion?.status === 'approved_for_payment' ? selectedVideoPromotion._id : undefined,
        marketCode: sellerPayments.marketCode,
        startDate: selectedPromotionStartDate,
        termsVersion: sellerPayments.promotionTermsVersion
      })
      if (data.alreadyActive) {
        await refreshPromotions()
        setSuccess(data.promotion?.status === 'scheduled'
          ? 'This listing already has a booked campaign.'
          : 'This listing already has an active sponsored placement.')
        setPaymentAction('')
        return
      }
      if (!data.url) throw new Error('Regional campaign billing is not available yet.')
      window.location.assign(data.url)
    } catch (err) {
      if (err.response?.status === 409 || plan.placement === 'fragrance_featured') {
        setSelectedPromotionStartDate('')
        setPromotionStartDates([])
        setAvailabilityRefresh(current => current + 1)
      }
      setError(err.response?.data?.message || 'Could not start the sponsored placement payment')
      setPaymentAction('')
    }
  }

  const statusMeta = (status = 'pending') => {
    if (status === 'approved') {
      return { label: 'Approved', confirmed: true, icon: <FiCheckCircle size={14} />, note: 'Live in the storefront.' }
    }
    if (status === 'rejected') {
      return { label: 'Rejected', icon: <FiXCircle size={14} />, note: 'Edit and resubmit this product for review.' }
    }
    return { label: 'Pending', icon: <FiClock size={14} />, note: 'Waiting for admin review.' }
  }

  const sellerStatusMeta = (status = 'incomplete') => {
    if (status === 'verified') {
      return { label: 'Verified seller', confirmed: true, icon: <FiCheckCircle size={14} /> }
    }
    if (status === 'pending') {
      return { label: 'Verification pending', icon: <FiClock size={14} /> }
    }
    if (status === 'rejected') {
      return { label: 'Needs changes', icon: <FiXCircle size={14} /> }
    }
    return { label: 'Setup incomplete', icon: <FiShield size={14} /> }
  }

  const approvedProducts = products.filter(product => product.approvalStatus === 'approved' && product.planVisibilityStatus !== 'paused')
  const pendingProducts = products.filter(product => product.approvalStatus === 'pending' || !product.approvalStatus)
  const rejectedProducts = products.filter(product => product.approvalStatus === 'rejected')
  const inventoryValue = products.reduce((sum, product) => sum + Number(product.price || 0) * Number(product.countInStock || 0), 0)
  const sellerMeta = sellerStatusMeta(sellerProfile.verificationStatus)
  const twoFactorEnabled = Boolean(user?.twoFactorEnabled)
  const activationPrice = formatMinorCurrency(sellerPayments.activation.feePence, sellerPayments.activation.currency)
  const activationReady = !sellerPayments.activation.required
    || ['paid', 'waived'].includes(sellerPayments.activation.status)
  const sellerPlans = Array.isArray(sellerPayments.sellerPlans) ? sellerPayments.sellerPlans : []
  const currentPriceGuidance = getPriceGuidance(category, sellerCurrency)
  const activeSellerPlanCode = sellerPayments.membership.planCode || 'starter'
  const chosenSellerPlan = sellerPlans.find(plan => plan.code === chosenPlanCode)
    || sellerPlans.find(plan => plan.code === activeSellerPlanCode)
  const homepagePromotionPlan = promotionPlans.find((plan) => plan.code === selectedPromotionPlanCode)
    || promotionPlans.find((plan) => plan.placement === 'homepage_featured')
  const promotionDiscountBps = Number(sellerPayments.membership.promotionDiscountBps || 0)
  const promotionPriceMinor = homepagePromotionPlan
    ? Math.max(100, homepagePromotionPlan.feeMinor - Math.floor(homepagePromotionPlan.feeMinor * promotionDiscountBps / 10000))
    : 0
  const paidCampaigns = promotions.filter(campaign => ['scheduled', 'active'].includes(campaign.status) && Date.parse(campaign.endsAt) > Date.now())
  const activeHomepagePromotion = promotions.find((promotion) => (
    promotion.planCode === homepagePromotionPlan?.code
    && promotion.listing?._id === selectedPromotionListingId
    && promotion.status === 'active'
    && new Date(promotion.endsAt).getTime() > Date.now()
  ))
  const scheduledHomepagePromotion = promotions.find((promotion) => (
    promotion.planCode === homepagePromotionPlan?.code
    && promotion.listing?._id === selectedPromotionListingId
    && promotion.status === 'scheduled'
    && new Date(promotion.endsAt).getTime() > Date.now()
  ))
  const selectedVideoPromotion = homepagePromotionPlan && promotions.find((promotion) => (
        promotion.listing?._id === selectedPromotionListingId
        && promotion.planCode === homepagePromotionPlan.code
        && (homepagePromotionPlan.requiresCreative || ['image', 'video'].includes(promotion.creativeType))
        && ['pending_review', 'approved_for_payment', 'pending_payment', 'scheduled', 'active'].includes(promotion.status)
      ))
  const campaignUsesCreative = Boolean(homepagePromotionPlan?.requiresCreative || customAdImage || selectedVideoPromotion)
  const promotionNeedsPayment = !campaignUsesCreative || selectedVideoPromotion?.status === 'approved_for_payment'
  const bookedCampaign = scheduledHomepagePromotion || activeHomepagePromotion
  const promotionTermsKey = JSON.stringify([sellerPayments.promotionTermsVersion, sellerPayments.marketCode, selectedPromotionPlanCode, selectedPromotionListingId, selectedPromotionStartDate])
  const promotionTermsAccepted = Boolean(sellerPayments.promotionTermsVersion && acceptedPromotionTerms === promotionTermsKey)
  const promotionActionLabel = campaignUsesCreative
    ? selectedVideoPromotion?.status === 'pending_review'
      ? 'Campaign in review'
      : selectedVideoPromotion?.status === 'approved_for_payment'
        ? 'Pay for approved campaign'
        : selectedVideoPromotion?.status === 'active'
          ? 'Campaign is live'
          : selectedVideoPromotion?.status === 'scheduled'
            ? 'Campaign is booked'
          : 'Submit campaign for review'
    : 'Buy sponsored placement'
  const sellerCanSubmitProducts = Boolean(
    user?.isAdmin
    || (user?.isEmailVerified !== false
      && sellerProfile.verificationStatus === 'verified'
      && activationReady
      && twoFactorEnabled)
  )
  const documentRequirements = [
    {
      type: 'business',
      label: 'Business evidence',
      help: 'Use a registration record, reseller document, or sole-trader declaration. Early-stage sellers can use the declaration.',
      required: true,
      options: [
        ['company_registration', 'Company registration'],
        ['sole_trader_declaration', 'Sole-trader declaration'],
        ['marketplace_reseller_document', 'Reseller / supplier document'],
        ['other_business_document', 'Other business evidence']
      ]
    },
    {
      type: 'address',
      label: 'Proof of operating address',
      help: `Keep your name, operating address in ${getMarket(sellerProfile.marketCode).name || 'your selected marketplace'}, issuer and date visible. Cover account numbers, balances, transactions and personal tax numbers before uploading.`,
      required: true,
      options: [
        ['utility_bill', 'Utility bill'],
        ['bank_statement', 'Bank statement'],
        ['government_letter', 'Government or local authority letter'],
        ['other_address_document', 'Lease, tenancy agreement or other proof of address'],
      ]
    },
    ...(sellerProfile.taxStatus === 'registered' ? [{
      type: 'tax',
      label: 'Tax registration',
      help: 'Upload proof of the business tax registration you declared. Cover personal tax identifiers such as National Insurance, SSN or SIN.',
      required: true,
      options: [
        ['tax_registration', 'Tax registration'],
        ['vat_registration', 'VAT registration']
      ]
    }] : []),
    {
      type: 'insurance',
      label: 'Insurance evidence',
      help: 'Optional today, but helpful for higher-risk or high-volume product categories.',
      required: false,
      options: [
        ['product_liability', 'Product liability insurance'],
        ['public_liability', 'Public liability insurance'],
        ['other_insurance_document', 'Other insurance document']
      ]
    }
  ].filter(requirement => !onboarding || requirement.required)
  const sellerDocuments = sellerProfile.documents || []
  const identityVerification = sellerProfile.identityVerification || emptySellerProfile.identityVerification
  const storeFields = (<>
    <div className='glory-form-grid'>
      <div>
        <label htmlFor="seller-brandName" style={labelStyle}>Brand Name</label>
        <input id="seller-brandName" required={onboarding} value={sellerProfile.brandName} onChange={event => handleProfileChange('brandName', event.target.value)} placeholder='e.g. Glow Lab' style={inputStyle} />
        <div className='glory-form-help'>Used on your listings and as the buyer-facing brand filter.</div>
      </div>
      <div>
        <label htmlFor="seller-storeName" style={labelStyle}>Store Name</label>
        <input id="seller-storeName" required={onboarding} value={sellerProfile.storeName} onChange={event => handleProfileChange('storeName', event.target.value)} placeholder='e.g. Glow Lab Beauty' style={inputStyle} />
      </div>
    </div>

    <div className='glory-form-grid'>
      <div>
        <label htmlFor="seller-businessEmail" style={labelStyle}>Business Email</label>
        <input id="seller-businessEmail" required={onboarding} value={sellerProfile.businessEmail} onChange={event => handleProfileChange('businessEmail', event.target.value)} placeholder='store@example.com' type='email' style={inputStyle} />
      </div>
      <div>
        <label style={labelStyle}>Business Structure</label>
        <select value={sellerProfile.businessType} onChange={event => handleProfileChange('businessType', event.target.value)} style={inputStyle}>
          <option value='independent_seller'>Independent seller</option>
          <option value='sole_trader'>Sole trader</option>
          <option value='registered_business'>Registered business</option>
        </select>
      </div>
    </div>

    <div className='glory-form-grid'>
      <div>
        <label htmlFor="seller-phone" style={labelStyle}>Phone</label>
        <input id="seller-phone" required={onboarding} value={sellerProfile.phone} onChange={event => handleProfileChange('phone', event.target.value)} placeholder='+44 7700 900000' type='tel' style={inputStyle} />
      </div>
      <div>
        <label htmlFor="seller-city" style={labelStyle}>City</label>
        <input id="seller-city" required={onboarding} value={sellerProfile.city} onChange={event => handleProfileChange('city', event.target.value)} placeholder='London' style={inputStyle} />
      </div>
    </div>

    <div className='glory-form-grid'>
      <div>
        <label htmlFor="seller-province" style={labelStyle}>State / Province / Region</label>
        <input id="seller-province" required={onboarding} value={sellerProfile.province} onChange={event => handleProfileChange('province', event.target.value)} placeholder='Your business region' style={inputStyle} />
      </div>
      <div>
        <label htmlFor='seller-operating-market' style={labelStyle}>Operating Marketplace</label>
        <select
          id='seller-operating-market'
          disabled={user?.sellerProfile?.verificationStatus === 'verified' || profileSubmitting}
          value={sellerProfile.marketCode || 'GB'}
          onChange={event => {
            const nextMarket = markets.find(item => item.code === event.target.value)
            setSellerProfile(current => ({
              ...current,
              marketCode: nextMarket.code,
              country: nextMarket.name,
              acceptedPaymentMethods: ['card']
            }))
          }}
          style={inputStyle}
        >
          {(markets.some(item => item.code === sellerProfile.marketCode) ? markets : [...markets, getMarket(sellerProfile.marketCode)]).map(item => (
            <option key={item.code} value={item.code}>{item.name} - {item.currency}</option>
          ))}
        </select>
        <div className='glory-form-help'>{user?.sellerProfile?.verificationStatus === 'verified' ? 'Your verified store country is fixed. Contact Glory support to request a change.' : 'Save your store details to apply this country and currency before verification.'}</div>
      </div>
    </div>

    <div className='glory-form-grid'>
      <div>
        <label style={labelStyle}>Tax Status</label>
        <select value={sellerProfile.taxStatus} onChange={event => handleProfileChange('taxStatus', event.target.value)} style={inputStyle}>
          <option value='not_registered'>Not registered yet</option>
          <option value='registered'>Registered for tax or VAT</option>
          <option value='not_applicable'>Not applicable to my business</option>
        </select>
        <div className='glory-form-help'>Tax evidence is only requested when you select a registered status.</div>
      </div>
    </div>
    {!onboarding && (
      <>
        <div>
          <label style={labelStyle}>Store Bio</label>
          <textarea
            value={sellerProfile.bio}
            onChange={event => handleProfileChange('bio', event.target.value)}
            placeholder='Tell buyers what your store sells, where products come from, and what makes your brand trustworthy.'
            rows={3}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
          <div className='glory-form-help'>{sellerProfile.bio.length}/600 characters</div>
        </div>

        <div className='glory-form-grid'>
          <div>
            <label style={labelStyle}>Website</label>
            <input value={sellerProfile.website} onChange={event => handleProfileChange('website', event.target.value)} placeholder='https://yourstore.com' type='url' style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Instagram</label>
            <input value={sellerProfile.instagram} onChange={event => handleProfileChange('instagram', event.target.value)} placeholder='@yourstore' style={inputStyle} />
          </div>
        </div>

        <fieldset className='glory-payment-method-picker'>
          <legend>Default listing payment methods</legend>
          <p>These preferences are saved in your seller profile. Online buyer payments are currently unavailable.</p>
          <div>
            {(sellerPayments.sellerAcceptedPaymentMethods || []).map(method => (
              <label key={method.code}>
                <input
                  type='checkbox'
                  checked={sellerProfile.acceptedPaymentMethods.includes(method.code)}
                  onChange={() => toggleSellerPaymentMethod(method.code)}
                />
                <span><strong>{method.label}</strong><small>{method.description}</small></span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className='glory-form-grid'>
          <div>
            <label style={labelStyle}>Buyer Response Commitment</label>
            <select value={sellerProfile.responseTimeCommitment} onChange={event => handleProfileChange('responseTimeCommitment', event.target.value)} style={inputStyle}>
              <option value='not_specified'>Not specified</option>
              <option value='within_24_hours'>Within 24 hours</option>
              <option value='within_48_hours'>Within 48 hours</option>
              <option value='within_3_days'>Within 3 days</option>
            </select>
          </div>
        </div>

        <div className='glory-form-grid'>
          <div>
            <label style={labelStyle}>Return Policy</label>
            <select value={sellerProfile.returnPolicy} onChange={event => handleProfileChange('returnPolicy', event.target.value)} style={inputStyle}>
              <option value='not_specified'>Not specified</option>
              <option value='returns_accepted'>Returns accepted</option>
              <option value='contact_seller'>Contact me about returns</option>
              <option value='final_sale'>Final sale</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Return Policy Details</label>
            <input value={sellerProfile.returnPolicyDetail} onChange={event => handleProfileChange('returnPolicyDetail', event.target.value)} placeholder='e.g. Returns accepted within 14 days, unopened.' maxLength={500} style={inputStyle} />
          </div>
        </div>

      </>
    )}
  </>)
  const identityPanel = (
    <div className={`glory-hosted-identity is-${identityVerification.status}`}>
      <div className='glory-hosted-identity-heading'>
        <FiShield size={20} aria-hidden='true' />
        <div>
          <h3>Government photo ID</h3>
          <small>Stripe Identity checks your ID and a matching selfie.</small>
        </div>
        <span className='glory-seller-identity-status'>{sellerIdentityLabels[identityVerification.status] || 'Check needed'}</span>
      </div>
      <p>
        Submit your passport, driving licence or national ID directly to Stripe. Glory records the verification reference and result.
      </p>
      {identityVerification.lastErrorReason && <div className='glory-identity-error'>{identityVerification.lastErrorReason}</div>}
      {identityVerification.status !== 'verified' && (
        <label className='glory-identity-consent'>
          <input type='checkbox' checked={identityDisclosureAccepted} onChange={event => setIdentityDisclosureAccepted(event.target.checked)} />
          <span>I have read the <a href='/privacy'>privacy notice</a> and agree to continue to Stripe for this identity check.</span>
        </label>
      )}
      <button
        type='button'
        className={identityVerification.status === 'verified' ? 'glory-secondary-button' : 'glory-btn'}
        onClick={handleIdentityVerification}
        disabled={
          identityVerification.status === 'verified'
          || paymentAction !== ''
          || !identityDisclosureAccepted
          || !twoFactorEnabled
        }
      >
        <FiShield size={15} />
        {identityVerification.status === 'verified'
          ? 'Identity verified'
          : paymentAction === 'identity-start'
            ? 'Opening secure check...'
            : identityVerification.status === 'processing'
              ? 'Check processing'
              : 'Start secure identity check'}
      </button>
    </div>
  )
  const individualUkSeller = user?.sellerProfile?.marketCode === 'GB'
    && user.sellerProfile.businessType !== 'registered_business' && hasSellerIdentity(user.sellerProfile)
  const evidencePanel = openEvidence === undefined
    ? sellerDocuments.find(document => document.status === 'rejected' && documentRequirements.some(requirement => requirement.type === document.type))?.type
      || documentRequirements.find(requirement => requirement.required && !sellerDocuments.some(item => item.type === requirement.type))?.type
    : openEvidence
  const toggleEvidence = (event, panel) => {
    event.preventDefault()
    setOpenEvidence(evidencePanel === panel ? null : panel)
  }

  const businessEvidence = (
    <div className='glory-seller-documents'>
      <div className='glory-seller-documents-heading'>
        <div>
          <strong>Private business evidence</strong>
          <span>Upload a PDF, JPG, PNG or WebP up to 8 MB. PDFs must be unlocked and have 10 pages or fewer. Leave out passports, National Insurance numbers and bank-account details.</span>
        </div>
        <FiShield size={20} />
      </div>
      <div className='glory-evidence-list'>
        {documentRequirements.map(requirement => {
          const document = sellerDocuments.find(item => item.type === requirement.type)
          const status = documentUploading === requirement.type ? 'Uploading…'
            : document?.status || (requirement.required ? 'Required' : 'Optional')
          return (
            <details key={requirement.type} open={evidencePanel === requirement.type}>
              <summary onClick={event => toggleEvidence(event, requirement.type)}>
                <FiFileText size={17} aria-hidden='true' />
                <span>{requirement.label}</span>
                <small className={`is-${document?.status || 'missing'}`}>{status}</small>
                <FiChevronDown size={16} aria-hidden='true' />
              </summary>
              <div className='glory-seller-document-card'>
                <span>{document?.originalName || requirement.help}</span>
                <select
                  className='glory-seller-document-kind'
                  value={documentKinds[requirement.type]}
                  onChange={event => setDocumentKinds(current => ({
                    ...current,
                    [requirement.type]: event.target.value
                  }))}
                  aria-label={`${requirement.label} document kind`}
                  disabled={Boolean(documentUploading)}
                >
                  {requirement.options.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                {document?.note && <span className='glory-seller-document-note'>{document.note}</span>}
                <label className='glory-seller-document-upload'>
                  <span>{document?.status === 'rejected' ? 'Upload replacement' : document ? 'Replace document' : 'Choose document'}</span>
                  <input
                    type='file'
                    accept='.pdf,image/jpeg,image/png,image/webp'
                    disabled={Boolean(documentUploading)}
                    onChange={event => {
                      const file = event.target.files?.[0]
                      event.target.value = ''
                      handleDocumentUpload(requirement.type, file)
                    }}
                  />
                </label>
              </div>
            </details>
          )
        })}
        {individualUkSeller && (
          <details open={evidencePanel === 'uk-tax'}>
            <summary onClick={event => toggleEvidence(event, 'uk-tax')}>
              <FiShield size={17} aria-hidden='true' />
              <span>National Insurance number</span>
              <small>Optional</small>
              <FiChevronDown size={16} aria-hidden='true' />
            </summary>
            {evidencePanel === 'uk-tax' && <UkSellerTaxField />}
          </details>
        )}
      </div>
    </div>
  )


  const savedProfile = user?.sellerProfile
  const storeDetailsReady = ['brandName', 'storeName', 'businessEmail', 'phone', 'city', 'province']
    .every(field => String(savedProfile?.[field] || '').trim().length >= (field === 'brandName' ? 2 : 1))
  const emailReady = user?.isEmailVerified !== false
  const requiredEvidence = documentRequirements.filter(requirement => requirement.required)
  const rejectedEvidence = requiredEvidence.filter(requirement => (
    sellerDocuments.some(document => document.type === requirement.type && document.status === 'rejected')
  ))
  const reviewRejected = savedProfile?.verificationStatus === 'rejected' || rejectedEvidence.length > 0
  const reviewPending = savedProfile?.verificationStatus === 'pending' && !reviewRejected
  const nextStep = reviewPending && storeDetailsReady && twoFactorEnabled && emailReady && hasSellerIdentity(savedProfile)
    ? 4
    : !storeDetailsReady ? 0 : !twoFactorEnabled || !emailReady ? 1 : !hasSellerIdentity(savedProfile) ? 2 : 3
  const activeStep = chosenStep === null ? nextStep : Math.min(chosenStep, nextStep)
  const onboardingSteps = ['Store details', 'Account security', 'Photo ID', 'Business evidence', 'Glory review']
  const hasReplacement = sellerDocuments.some(document => (
    requiredEvidence.some(requirement => requirement.type === document.type)
    && Date.parse(document.uploadedAt) > Date.parse(savedProfile?.reviewedAt)
  ))
  const evidenceReady = !rejectedEvidence.length
    && (!reviewRejected || hasReplacement)
    && requiredEvidence.every(requirement => sellerDocuments.some(document => document.type === requirement.type))

  useEffect(() => {
    if (!onboarding || !reviewPending || paymentAction) return
    let active = true
    let timeout
    const check = async () => {
      try {
        const { data } = await checkSellerReview()
        if (!active) return
        if (data.sellerProfile?.verificationStatus !== 'pending') {
          setSellerProfile(normalizeSellerProfile(data.sellerProfile))
          login(data)
          setChosenStep(null)
          setSuccess('')
          return
        }
      } catch {
        // Leave the pending state visible during a temporary connection failure.
      }
      if (active) timeout = window.setTimeout(check, 15000)
    }
    timeout = window.setTimeout(check, 15000)
    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [onboarding, reviewPending, paymentAction, login])

  useEffect(() => {
    if (onboarding && lastStep.current !== null && lastStep.current !== activeStep) {
      stepHeading.current?.focus({ preventScroll: true })
      stepHeading.current?.scrollIntoView({ block: 'nearest' })
    }
    lastStep.current = activeStep
  }, [onboarding, activeStep])

  const refreshOnboardingStatus = async () => {
    setPaymentAction(activeStep === 4 ? 'review-status' : 'identity-status')
    setError('')
    setSuccess('')
    try {
      if (activeStep === 2) await getSellerIdentityStatus()
      const { data } = await (activeStep === 4 ? checkSellerReview() : getUserProfile())
      setSellerProfile(normalizeSellerProfile(data.sellerProfile))
      login(data)
      setChosenStep(null)

      if (activeStep === 4) {
        if (data.sellerProfile?.verificationStatus === 'pending') {
          setSuccess('Status checked. Glory is still reviewing your verification.')
        } else if (data.sellerProfile?.verificationStatus === 'incomplete') {
          setError('Your verification needs more information. Check your business evidence and submit it again.')
        }
      } else if (activeStep === 2) {
        setSuccess(hasSellerIdentity(data.sellerProfile)
          ? 'Your photo ID check is complete.'
          : 'Your photo ID check is still incomplete. See the current status below.')
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not refresh your verification status. Try again.'))
    } finally {
      setPaymentAction('')
    }
  }

  if (onboarding) {
    const returnPath = '/seller/onboarding' + (searchParams.toString() ? '?' + searchParams : '')
    return (
      <div className='glory-page glory-seller-workspace'>
        <Navbar />
        <main className='glory-seller-onboarding'>
          <Link className='glory-seller-back' to='/account'>Back to your account</Link>
          <header>
            <h1>Set up your seller account</h1>
            <p>Complete these steps to open your seller dashboard.</p>
            {requestedCampaign && <p>Complete verification before booking your selected campaign.</p>}
          </header>
          <ol className='glory-seller-steps' aria-label='Seller onboarding progress'>
            {onboardingSteps.map((label, index) => (
              <li key={label}>
                <button type='button' aria-current={index === activeStep ? 'step' : undefined}
                  disabled={index > nextStep || (reviewPending && nextStep === 4 && index !== 4)}
                  onClick={() => { setChosenStep(index); setError(''); setSuccess('') }}>
                  <span aria-hidden='true'>{index < nextStep ? <FiCheckCircle size={16} /> : index + 1}</span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
          <section className='glory-seller-onboarding-step' aria-labelledby='seller-step-title'>
            <h2 id='seller-step-title' ref={stepHeading} tabIndex={-1}>{activeStep === 2 ? 'Verify your identity' : onboardingSteps[activeStep]}</h2>
            {error && <Message type='error' text={error} />}
            {success && <Message type='success' text={success} />}
            {activeStep === 0 && (
              <form className='glory-seller-profile-body' onSubmit={event => { event.preventDefault(); handleSaveSellerProfile() }}>
                {storeFields}
                <div className='glory-profile-actions'>
                  <button type='submit' className='glory-btn' disabled={profileSubmitting}>Save and continue</button>
                </div>
              </form>
            )}
            {activeStep === 1 && (
              <>
                <p>{twoFactorEnabled && emailReady ? 'Your email is verified and two-factor authentication is enabled.'
                  : emailReady ? 'Enable two-factor authentication from your account security settings.' : 'Verify your account email before continuing.'}</p>
                <div className='glory-profile-actions'>
                  {twoFactorEnabled && emailReady
                    ? <button type='button' className='glory-btn' onClick={() => setChosenStep(null)}>Continue</button>
                    : <Link className='glory-btn' to='/account?tab=security' state={{ sellerReturn: returnPath }}>Open account security</Link>}
                </div>
              </>
            )}
            {activeStep === 2 && (
              <>
                {hasSellerIdentity(savedProfile) ? <p>Your identity has been verified.</p> : identityPanel}
                <div className='glory-profile-actions'>
                  {hasSellerIdentity(savedProfile)
                    ? <button type='button' className='glory-btn' onClick={() => setChosenStep(null)}>Continue</button>
                    : <button type='button' className='glory-secondary-button' disabled={paymentAction !== ''}
                      onClick={refreshOnboardingStatus}>Check verification status</button>}
                </div>
              </>
            )}
            {activeStep === 3 && (
              <>
                {reviewRejected && (
                  <Message type='error' text={savedProfile?.verificationNote
                    || (rejectedEvidence.length
                      ? `Replace the rejected evidence before submitting again: ${rejectedEvidence.map(requirement => requirement.label).join(', ')}.`
                      : 'Your application needs new evidence. Upload a replacement and submit it for review again.')} />
                )}
                {businessEvidence}
                <div className='glory-profile-actions'>
                  <button type='button' className='glory-btn' disabled={!evidenceReady || profileSubmitting || Boolean(documentUploading)}
                    onClick={() => handleSaveSellerProfile(true)}>Submit for verification</button>
                </div>
              </>
            )}
            {activeStep === 4 && (
              <>
                <p>Glory is reviewing your store details and business evidence. Check back here for the result.</p>
                <div className='glory-profile-actions'>
                  <button type='button' className='glory-secondary-button' disabled={paymentAction !== ''}
                    onClick={refreshOnboardingStatus}>
                    {paymentAction === 'review-status' ? 'Checking review status…' : 'Check review status'}
                  </button>
                </div>
              </>
            )}
          </section>
          <Link className='glory-seller-back glory-seller-support' to='/contact'>Get help with seller setup</Link>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className='glory-page glory-account-page glory-seller-workspace glory-seller-account'>
      <Navbar />

      <main className='glory-account-container glory-dashboard-container glory-seller-account-container'>
        <div className='glory-dashboard-header'>
          <div>
            <h1>Seller Dashboard</h1>
            <p>Welcome back, {user?.name}. Set up your store, submit listings and keep stock up to date.</p>
          </div>
          <div className='glory-dashboard-secondary-actions'>
            {activeSection === 'settings' && <Link to='/seller/storefront-builder' className='glory-secondary-button'>Build your storefront</Link>}
            {activeSection === 'listings' && (
              <button
                onClick={openNewProductForm}
                className='glory-btn glory-dashboard-primary-action'
                disabled={!sellerCanSubmitProducts}
                title={sellerCanSubmitProducts ? 'Add a listing' : 'Finish seller setup and activation first'}
              >
                <FiPlus size={16} /> Add Listing
              </button>
            )}
          </div>
        </div>

        <div className='glory-account-layout'>
          <aside className='glory-account-sidebar'>
            <div className='glory-seller-account-identity'>
              <span className='glory-seller-account-avatar' aria-hidden='true'>
                {(sellerProfile.brandName || user?.name || 'G').charAt(0).toUpperCase()}
              </span>
              <div>
                <strong>{sellerProfile.brandName || user?.name || 'My store'}</strong>
                <small>{operatingMarket.name} · {sellerCurrency}</small>
              </div>
            </div>
            <nav className='glory-seller-account-nav' aria-label='Seller dashboard sections'>
              {dashboardSections.filter(section => section.key !== 'orders' || sellerPayments.directCheckoutEnabled).map(({ key, label, icon: Icon }) => (
                <Link key={key} to={`/seller?section=${key}`} aria-current={activeSection === key ? 'page' : undefined}>
                  <Icon size={16} aria-hidden='true' /> {label}
                  <FiChevronRight size={14} aria-hidden='true' />
                </Link>
              ))}
              <Link to='/account' className='glory-seller-account-back'>
                <FiUser size={16} aria-hidden='true' /> My Account
                <FiChevronRight size={14} aria-hidden='true' />
              </Link>
            </nav>
          </aside>
          <div className='glory-account-main'>
            {error && !showProductForm && <Message type='error' text={error} />}
            {success && <Message type='success' text={success} />}

            {activeSection === 'listings' && <div className='glory-dashboard-stats'>
              {[
                { label: 'Total Listings', value: products.length, icon: <FiPackage size={22} /> },
                { label: 'Approved Live', value: approvedProducts.length, icon: <FiCheckCircle size={22} />, approved: true },
                { label: 'Pending Review', value: pendingProducts.length, icon: <FiClock size={22} /> },
                { label: 'Inventory Value', value: formatCurrency(inventoryValue, sellerCurrency), icon: <FiPackage size={22} /> }
              ].map(stat => (
                <div key={stat.label} className='glory-dashboard-stat'>
                  <div className={stat.approved ? 'is-approved' : undefined}>{stat.icon}</div>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>}

            {activeSection === 'listings' && !sellerCanSubmitProducts && (
              <div className='glory-dashboard-callout glory-dashboard-security-gate'>
                <span className='glory-dashboard-security-icon'><FiShield size={21} /></span>
                <div>
                  <strong>{sellerProfile.verificationStatus === 'verified' && twoFactorEnabled && !activationReady ? 'Activate selling before uploading products.' : 'Finish seller security before listing products.'}</strong>
                  <span>
                    Glory requires a hosted identity check, approved store evidence, verified email and 2FA before listing submissions open.
                    {!activationReady && sellerPayments.activation.feePence > 0 && ` A one-time activation fee of ${activationPrice} is due before your first upload.`}
                  </span>
                </div>
                <div className='glory-dashboard-security-actions'>
                  {sellerProfile.verificationStatus !== 'verified' && (
                    <button
                      type='button'
                      onClick={() => navigate('/seller?section=settings')}
                    >
                      Review store setup
                    </button>
                  )}
                  {!twoFactorEnabled && (
                    <button type='button' onClick={() => navigate('/account')}>
                      Set up 2FA
                    </button>
                  )}
                  {sellerProfile.verificationStatus === 'verified' && twoFactorEnabled && !activationReady && (
                    sellerPayments.activation.paymentAvailable
                      ? <button type='button' onClick={handleSellerActivation} disabled={paymentAction !== ''}>Pay {activationPrice} and activate selling</button>
                      : <span>Seller activation checkout is currently unavailable.</span>
                  )}
                </div>
              </div>
            )}

            {activeSection === 'settings' && sellerPayments.payouts.setupAvailable && (
              <section className='glory-dashboard-panel glory-seller-payouts' aria-labelledby='seller-payout-title'>
                <h2 id='seller-payout-title'>Seller payouts</h2>
                <p>Stripe Connect · {sellerCurrency} · {sellerPayments.payouts.status === 'active' ? 'Ready' : 'Setup required'}</p>
                <p>Glory takes {sellerPayments.platformCommissionBps / 100}% of the product subtotal, excluding delivery.</p>
                {!sellerPayments.directCheckoutEnabled && <p>Set up payouts ahead of buyer checkout.</p>}
                {!activationReady && <p>Complete seller activation in Listings to set up payouts.</p>}
                <div className='glory-seller-payout-actions'>
                  {activationReady && sellerPayments.payouts.status !== 'active' && <button type='button' className='glory-btn' disabled={Boolean(paymentAction)} onClick={async () => {
                    setPaymentAction('payout')
                    try {
                      const { data } = await initializeSellerPayouts()
                      window.location.assign(data.url)
                    } catch (err) {
                      setError(err.response?.data?.message || 'Payout setup could not open.')
                      setPaymentAction('')
                    }
                  }}>Set up payouts with Stripe</button>}
                  {activationReady && <button type='button' className='glory-outline-action' onClick={refreshPayoutStatus}>Check payout status</button>}
                </div>
              </section>
            )}
            {activeSection === 'settings' && <section id='seller-store-setup' className='glory-dashboard-panel glory-seller-profile-panel'>
              <div className='glory-dashboard-panel-header glory-dashboard-panel-header-split'>
                <div>
                  <span>Store Setup</span>
                  <small>Manage your store details and business evidence.</small>
                </div>
                <div className='glory-seller-settings-status'>
                  <span className={`glory-status-chip${sellerMeta.confirmed ? ' is-confirmed' : ''}`}>
                    {sellerMeta.icon} {sellerMeta.label}
                  </span>
                </div>
              </div>

              <div className='glory-seller-profile-body'>
                <details className='glory-safe-selling-details'>
                  <summary>Safe selling checklist</summary>
                  <p>Use clear packaging photos and accurate product details. <Link to='/contact'>Contact Glory support</Link> for help with a listing or purchase.</p>
                </details>
                {sellerProfile.verificationStatus === 'rejected' && sellerProfile.verificationNote && (
                  <div className='glory-dashboard-callout danger'>
                    <strong>Verification needs changes.</strong>
                    <span>{sellerProfile.verificationNote}</span>
                  </div>
                )}

                {storeFields}
                {businessEvidence}

                <div className='glory-profile-actions'>
                  <button
                    onClick={() => handleSaveSellerProfile(false)}
                    disabled={profileSubmitting}
                    className='glory-secondary-button'
                  >
                    <FiSave size={15} /> Save Draft
                  </button>
                  <button
                    onClick={() => handleSaveSellerProfile(true)}
                    disabled={profileSubmitting || sellerProfile.verificationStatus === 'verified'}
                    className='glory-btn'
                  >
                    <FiShield size={15} /> Submit for Verification
                  </button>
                </div>
              </div>
            </section>}

            {activeSection === 'plans' && <section id='seller-plans' className='glory-dashboard-panel glory-commerce-panel'>
              <div className='glory-dashboard-panel-header glory-dashboard-panel-header-split'>
                <div>
                  <span>Grow on Glory</span>
                  <small>Compare listing limits and manage your seller subscription.</small>
                </div>
                <FiTrendingUp size={19} />
              </div>

              {sellerPayments.membership.requestedPlanCode !== 'starter' &&
                ['active', 'past_due'].includes(sellerPayments.membership.status) && (
                  <div className='glory-dashboard-panel-header'>
                    {sellerPayments.membership.cancelAtPeriodEnd ? (
                      <p>Your paid plan is scheduled to end{sellerPayments.membership.currentPeriodEnd
                        ? ` on ${new Date(sellerPayments.membership.currentPeriodEnd).toLocaleDateString()}`
                        : ' at the end of your billing period'}.</p>
                    ) : (
                      <button type='button' className='glory-secondary-button' onClick={() => handleBillingPortal('cancel')} disabled={paymentAction !== ''}>
                        {paymentAction === 'membership-cancel' ? 'Opening cancellation…' : 'Cancel paid plan'}
                      </button>
                    )}
                  </div>
                )}

              <fieldset className='glory-seller-plan-grid'>
                <legend className='sr-only'>Seller plans</legend>
                {sellerPlans.map(plan => {
                  const isCurrent = activeSellerPlanCode === plan.code
                  const isSelected = chosenSellerPlan?.code === plan.code
                  return (
                    <label key={plan.code} className={`glory-seller-plan${isSelected ? ' is-selected' : ''}`}>
                      <input type='radio' name='seller-plan' value={plan.code} checked={isSelected}
                        aria-label={plan.label} disabled={paymentAction !== ''}
                        onChange={() => { setChosenPlanCode(plan.code); setPlanError('') }} />
                      <div className='glory-seller-plan-heading'>
                        <h3>{plan.label}</h3>
                        {isCurrent && <span className='glory-seller-plan-current'>Current</span>}
                      </div>
                      <div className='glory-seller-plan-price'>
                        <strong>{plan.feeMinor ? formatMinorCurrency(plan.feeMinor, plan.currency) : 'Free'}</strong>
                        {plan.interval && <span>/ month</span>}
                      </div>
                      <p>{plan.description}</p>
                      <ul>
                        {plan.features.map(feature => <li key={feature}><FiCheckCircle size={14} /> {feature}</li>)}
                      </ul>
                    </label>
                  )
                })}
              </fieldset>
              {chosenSellerPlan && (
                <div className='glory-plan-actions'>
                  {planError && <p role='alert'>{planError}</p>}
                  {activeSellerPlanCode !== 'starter' ? (
                    <button className='glory-btn' type='button' disabled={paymentAction !== ''} onClick={() => handleBillingPortal()}>
                      {paymentAction === 'membership-portal' ? 'Opening billing…' : 'Manage plan in billing'}
                    </button>
                  ) : chosenSellerPlan.code !== 'starter' && (
                    <>
                      <button className='glory-btn' type='button'
                        disabled={paymentAction !== '' || !sellerPayments.billingEnabled || sellerProfile.verificationStatus !== 'verified' || !twoFactorEnabled}
                        onClick={() => handleSellerSubscription(chosenSellerPlan.code)}>
                        {paymentAction.startsWith('membership-') ? 'Opening checkout…' : `Continue with ${chosenSellerPlan.label}`}
                      </button>
                      {!sellerPayments.billingEnabled && <p role='status'>Seller plan checkout is currently unavailable in this marketplace.</p>}
                    </>
                  )}
                </div>
              )}

              <div className='glory-commerce-grid'>
                {sellerPayments.activation.required && (
                  <article className='glory-commerce-card'>
                    <div className='glory-commerce-card-heading'>
                      <span><FiDollarSign size={18} /></span>
                      <div><strong>Seller activation</strong><small>One-time platform access</small></div>
                    </div>
                    {!activationReady && <div className='glory-commerce-amount'>{activationPrice}</div>}
                    <p>{activationReady ? 'Your selling access is active.' : 'Pay once after verification to unlock product uploads.'} Starter has no monthly subscription fee.</p>
                    {!activationReady && !sellerPayments.activation.paymentAvailable && <p role='status'>Seller activation checkout is currently unavailable.</p>}
                    {!activationReady && sellerPayments.activation.paymentAvailable && (
                      <button type='button' onClick={handleSellerActivation} disabled={paymentAction !== '' || sellerProfile.verificationStatus !== 'verified' || !twoFactorEnabled} className='glory-btn'>
                        {paymentAction.startsWith('activation') ? 'Checking payment...' : 'Pay activation fee'}
                      </button>
                    )}
                  </article>
                )}

              </div>
            </section>}

            {activeSection === 'orders' && sellerPayments.directCheckoutEnabled && <SellerOrders marketCode={sellerPayments.marketCode} />}
            {activeSection === 'advertising' && (
              <section id='homepage-advertising' className='glory-dashboard-panel glory-commerce-card glory-promotion-card'>
                  <div className='glory-commerce-card-heading'>
                    <span><FiTrendingUp size={18} /></span>
                    <div>
                      <strong>Advertising</strong>
                      <small>Homepage, Shop Brands and fragrance placements</small>
                    </div>
                  </div>
                  {homepagePromotionPlan ? (
                    <>
                      <div className='glory-commerce-amount'>
                        {formatMinorCurrency(promotionPriceMinor, homepagePromotionPlan.currency)}
                        {promotionDiscountBps > 0 && <small>{promotionDiscountBps / 100}% plan discount</small>}
                      </div>
                      <p>
                        {homepagePromotionPlan.requiresCreative
                          ? homepagePromotionPlan.placement === 'homepage_hero'
                            ? `Upload one 16:9 image or silent video for a labelled slide in the homepage hero carousel and a card on Shop Brands for ${homepagePromotionPlan.durationDays} days.`
                            : `Submit a video for review, then run it as a clearly labelled Sponsored campaign for ${homepagePromotionPlan.durationDays} days.`
                          : fragranceCampaign
                            ? 'Show one approved fragrance on Fragrance designers for 7 days. Seven spots per region. Choose an available start date.'
                            : `Feature one approved listing in the sponsored row below the homepage hero and on Shop Brands for ${homepagePromotionPlan.durationDays} days.`}
                        {' '}Paid placement never changes your verification status or organic ranking.
                      </p>
                      {activeHomepagePromotion && (
                        <span className='glory-commerce-status is-paid'>
                          {Date.parse(activeHomepagePromotion.endsAt) - Date.now() <= 48 * 60 * 60 * 1000 ? 'Ending soon · ' : 'Live until '}
                          {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(new Date(activeHomepagePromotion.endsAt))}
                        </span>
                      )}
                      {scheduledHomepagePromotion && (
                        <span className='glory-commerce-status is-pending'>
                          Booked for {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date(scheduledHomepagePromotion.startsAt))}
                        </span>
                      )}
                      <label className='glory-promotion-listing-select'>
                        <span>Campaign</span>
                        <select value={selectedPromotionPlanCode} disabled={videoUploading || paymentAction === 'promotion'} onChange={event => {
                          setSelectedPromotionPlanCode(event.target.value)
                          setSelectedPromotionStartDate('')
                          setPromotionStartDates([])
                          setCustomAdImage(false)
                          setVideoCreative(emptyCreative)
                        }}>
                          {promotionPlans.map(plan => <option key={plan.code} value={plan.code}>{plan.tier ? `${plan.tier.charAt(0).toUpperCase()}${plan.tier.slice(1)} · ` : ''}{plan.label} · {plan.durationDays} days</option>)}
                        </select>
                      </label>
                      {promotableProducts.length > 0 ? (
                        <div className='glory-promotion-options'>
                          <label className='glory-promotion-listing-select'>
                            <span>Start date</span>
                            <select
                              value={selectedPromotionStartDate}
                              onChange={(event) => setSelectedPromotionStartDate(event.target.value)}
                              disabled={promotionAvailabilityLoading || promotionStartDates.length === 0}
                            >
                              {promotionAvailabilityLoading && <option value=''>Checking availability...</option>}
                              {!promotionAvailabilityLoading && promotionStartDates.length === 0 && <option value=''>No dates currently available</option>}
                              {promotionStartDates.map((date) => (
                                <option key={date} value={date}>
                                  {new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${date}T12:00:00Z`))}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className='glory-promotion-listing-select'>
                            <span>Approved listing</span>
                            <select value={selectedPromotionListingId} onChange={(event) => setSelectedPromotionListingId(event.target.value)}>
                              {promotableProducts.map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}
                            </select>
                          </label>
                        </div>
                      ) : (
                        <small className='glory-dashboard-note'>{fragranceCampaign ? 'Add an approved, in-stock fragrance before booking.' : 'Add an approved, in-stock listing before booking.'}</small>
                      )}
                      {homepagePromotionPlan.placement === 'homepage_featured' && !selectedVideoPromotion && !bookedCampaign && promotableProducts.length > 0 && (
                        <label className='glory-promotion-consent'>
                          <input type='checkbox' checked={customAdImage} onChange={event => {
                            setCustomAdImage(event.target.checked)
                            setVideoCreative(emptyCreative)
                          }} disabled={videoUploading} />
                          Use my own ad image
                        </label>
                      )}
                      {campaignUsesCreative && !bookedCampaign && promotableProducts.length > 0 && (
                        <fieldset className='glory-video-campaign-form'>
                          <legend>Campaign creative</legend>
                          {selectedVideoPromotion && (
                            <>
                              <div className={`glory-commerce-status is-${selectedVideoPromotion.creativeReviewStatus}`}>
                                Creative {selectedVideoPromotion.creativeReviewStatus.replaceAll('_', ' ')}
                                {selectedVideoPromotion.status === 'approved_for_payment' && ' - ready for payment'}
                              </div>
                              {selectedVideoPromotion.sellerFeedback && (
                                <small className='glory-dashboard-note'>{selectedVideoPromotion.sellerFeedback}</small>
                              )}
                            </>
                          )}
                          {!selectedVideoPromotion && (
                            <>
                              <label>
                                <span>Campaign headline</span>
                                <input
                                  value={videoCreative.headline}
                                  onChange={event => setVideoCreative(current => ({ ...current, headline: event.target.value }))}
                                  maxLength={100}
                                  placeholder='A clear promise for this product'
                                />
                              </label>
                              <label>
                                <span>Campaign copy</span>
                                <textarea
                                  value={videoCreative.copy}
                                  onChange={event => setVideoCreative(current => ({ ...current, copy: event.target.value }))}
                                  maxLength={220}
                                  rows={3}
                                  placeholder='Describe the product truthfully and tell shoppers what they will discover.'
                                />
                              </label>
                              <label>
                                <span>Button label</span>
                                <input
                                  value={videoCreative.ctaLabel}
                                  onChange={event => setVideoCreative(current => ({ ...current, ctaLabel: event.target.value }))}
                                  maxLength={40}
                                />
                              </label>
                              <label className='glory-video-upload'>
                                <FiImage size={18} aria-hidden='true' />
                                <span>{videoUploading
                                  ? 'Uploading securely...'
                                  : videoCreative.mediaUrl
                                    ? 'Replace campaign creative'
                                    : homepagePromotionPlan.placement === 'homepage_hero'
                                      ? 'Upload 16:9 image or video (10 sec max)'
                                      : homepagePromotionPlan.placement === 'homepage_featured' ? 'Upload a 16:9 ad image' : 'Upload MP4 or WebM video (10 sec max)'}</span>
                                <input
                                  type='file'
                                  accept={campaignMediaTypes(homepagePromotionPlan.placement)}
                                  disabled={videoUploading}
                                  onChange={handlePromotionMediaUpload}
                                />
                              </label>
                              {videoCreative.mediaUrl && <CampaignMediaPreview placement={homepagePromotionPlan.placement} url={videoCreative.mediaUrl} type={videoCreative.mediaType} />}
                              {homepagePromotionPlan.placement === 'homepage_hero' && <small>Hero creatives are presented in a 16:9 frame on the homepage and Shop Brands. Keep important text and faces away from the outer edges.</small>}
                              <label className='glory-creative-safety-declaration'>
                                <input
                                  type='checkbox'
                                  checked={videoCreative.safetyDeclaration}
                                  onChange={event => setVideoCreative(current => ({ ...current, safetyDeclaration: event.target.checked }))}
                                />
                                <span>I confirm this creative contains no nudity, illegal content, prohibited products, deceptive claims or material I do not have permission to use.</span>
                              </label>
                              <small>Maximum 10 seconds for video. Every creative is manually reviewed before payment and can be rejected without going live.</small>
                            </>
                          )}
                        </fieldset>
                      )}
                      <Link to='/paid-promotion-terms' target='_blank' rel='noopener noreferrer'>Read the advertising policy</Link>
                      {!bookedCampaign && promotionNeedsPayment && (sellerPayments.promotionBillingEnabled ? (
                        <label className='glory-promotion-consent'>
                          <input type='checkbox' checked={promotionTermsAccepted} onChange={event => setAcceptedPromotionTerms(event.target.checked ? promotionTermsKey : '')} />
                          I accept the advertising terms for this one-time booking.
                        </label>
                      ) : <p role='status'>Advertising checkout is currently unavailable.</p>)}
                      {!bookedCampaign && <button
                        type='button'
                        onClick={handleHomepagePromotion}
                        disabled={
                          paymentAction !== ''
                          || !sellerCanSubmitProducts
                          || videoUploading
                          || !selectedPromotionListingId
                          || (promotionNeedsPayment && (!sellerPayments.promotionBillingEnabled || !promotionTermsAccepted))
                          || ['pending_review', 'pending_payment', 'scheduled', 'active'].includes(selectedVideoPromotion?.status)
                          || (promotionNeedsPayment && !selectedPromotionStartDate)
                          || (campaignUsesCreative
                            && !selectedVideoPromotion
                            && (!videoCreative.mediaUrl || !videoCreative.safetyDeclaration || videoCreative.headline.trim().length < 4 || videoCreative.copy.trim().length < 12))
                        }
                        className='glory-btn'
                      >
                        <FiTrendingUp size={15} /> {paymentAction.startsWith('promotion') ? 'Working...' : promotionActionLabel}
                      </button>}
                    </>
                  ) : (
                    <p>Advertising will appear here once Glory&apos;s promotion plans are available.</p>
                  )}
                  {sellerPayments.marketCode === 'NG' && promotions.filter(campaign => ['pending_review', 'pending_payment', 'approved_for_payment'].includes(campaign.status)).map(campaign => (
                    <div key={campaign._id} className='glory-nigeria-order'>
                      <strong>{campaign.label} · {campaign.listing?.name}</strong>
                      {campaign.checkoutReference && <button type='button' disabled={Boolean(paymentAction)} onClick={async () => {
                        setPaymentAction('promotion-verify')
                        try {
                          const { data } = await verifyHomepagePromotion(campaign.checkoutReference)
                          await refreshPromotions()
                          setSuccess(data.promotionStatus === 'scheduled' ? 'Campaign booked.' : 'Check your campaign status before paying again.')
                        } catch { setError('Payment could not be confirmed. Contact Glory support.') }
                        finally { setPaymentAction('') }
                      }}>Check payment</button>}
                      <button type='button' disabled={Boolean(paymentAction)} onClick={async () => {
                        if (!window.confirm('Cancel this unpaid campaign? If you already paid, check payment first.')) return
                        setPaymentAction('promotion-cancel')
                        try {
                          await cancelNigerianCampaign(campaign._id)
                          await refreshPromotions()
                          setSuccess('Campaign cancelled.')
                        } catch (err) { setError(err.response?.data?.message || 'Unable to cancel this campaign.') }
                        finally { setPaymentAction('') }
                      }}>Cancel campaign</button>
                    </div>
                  ))}
                  {paidCampaigns.map(campaign => <CampaignImageEditor key={campaign._id} campaign={campaign} onSubmitted={refreshPromotions} />)}
              </section>
            )}

            {activeSection === 'listings' && <section id='seller-listings' className='glory-dashboard-panel'>
              <div className='glory-dashboard-panel-header'>
                My Listings ({products.length})
              </div>

              {loading ? <Loader /> : products.length === 0 ? (
                <div className='glory-empty-state'>
                  <FiPackage size={42} />
                  <strong>No listings yet</strong>
                  <span>Upload your first listing and the Glory team will review the evidence before it goes live.</span>
                  <button onClick={openNewProductForm} className='glory-btn' disabled={!sellerCanSubmitProducts}>
                    <FiPlus size={16} /> Add Your First Listing
                  </button>
                </div>
              ) : (
                <div className='glory-table-wrap'>
                  <table className='glory-dashboard-table'>
                    <thead>
                      <tr>
                        {['Listing', 'Price', 'Stock', 'Status', 'Notes', 'Actions'].map(header => (
                          <th key={header}>{header}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(product => {
                        const meta = product.planVisibilityStatus === 'paused'
                          ? { label: 'Plan paused', icon: <FiClock size={14} />, note: 'Upgrade your plan or remove another listing to make this public.' }
                          : statusMeta(product.approvalStatus)
                        return (
                          <tr key={product._id}>
                            <td>
                              <div className='glory-dashboard-product-cell'>
                                <ListingThumbnail product={product} />
                                <div>
                                  <strong>{product.name}</strong>
                                  <span>{product.brand} - {product.category}</span>
                                </div>
                              </div>
                            </td>
                            <td><strong>{formatCurrency(product.price, sellerCurrency)}</strong></td>
                            <td>
                              <span className={product.countInStock <= (product.lowStockThreshold ?? 5) ? 'glory-low-stock' : ''}>
                                {product.countInStock}
                              </span>
                            </td>
                            <td>
                              <span className={`glory-status-chip${meta.confirmed ? ' is-confirmed' : ''}`}>
                                {meta.icon} {meta.label}
                              </span>
                            </td>
                            <td>
                              <span className='glory-dashboard-note'>
                                {product.approvalStatus === 'rejected' && product.rejectionReason
                                  ? product.rejectionReason
                                  : meta.note}
                              </span>
                            </td>
                            <td>
                              <div className='glory-table-actions'>
                                <button onClick={event => openEditProductForm(product, event.currentTarget)} className='neutral' aria-label={`Edit ${product.name}`}>
                                  <FiEdit3 size={15} />
                                </button>
                                <button onClick={() => handleDeleteProduct(product._id)} className='danger' aria-label={`Delete ${product.name}`}>
                                  <FiTrash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>}

            {activeSection === 'listings' && rejectedProducts.length > 0 && (
              <div className='glory-dashboard-callout'>
                <strong>{rejectedProducts.length} product{rejectedProducts.length === 1 ? '' : 's'} need attention.</strong>
                <span>Edit and resubmit rejected products with clearer photos, descriptions or inventory details.</span>
              </div>
            )}
          </div>
        </div>
      </main>

      {showProductForm && (
        <dialog ref={productDialogRef} className='glory-listing-dialog' aria-labelledby='listing-dialog-title'
          onCancel={event => { event.preventDefault(); if (!submitting) closeProductForm() }}>
          <div className='glory-modal-header'>
            <div>
              <h2 id='listing-dialog-title'>{editingProduct ? 'Edit listing' : 'Create listing'}</h2>
              <span>
                {editingProduct
                  ? 'Saving changes sends this listing back to review.'
                  : 'Listings are reviewed before they appear in the storefront.'}
              </span>
            </div>
            <button type='button' onClick={closeProductForm} disabled={submitting} aria-label='Close product form'>
              <FiX size={20} />
            </button>
          </div>

          <div className='glory-product-form' tabIndex={0} role='region' aria-label='Listing form fields'>
            <section className='glory-listing-section' aria-labelledby='listing-photos'>
              <h3 id='listing-photos'>Product photos</h3>
              <div>
                <label htmlFor='listing-primary-image'>Main product photo</label>
                <div className='glory-upload-box'>
                  {image ? (
                    <img src={image} alt='Product preview' />
                  ) : (
                    <div>
                      <FiImage size={28} />
                      <span>{uploading ? 'Uploading...' : 'Click to upload listing image'}</span>
                    </div>
                  )}
                  <input id='listing-primary-image' type='file' accept='image/*' onChange={handleImageUpload} />
                </div>
                {image && (
                  <section className='glory-image-processing-panel' aria-label='Glory product image optimisation'>
                    <div className='glory-image-processing-heading'>
                      <div>
                        <strong>Glory Optimised</strong>
                        <span>
                          {imageProcessing.processingStatus === 'processing'
                            ? 'Removing the background and preparing your cutout…'
                            : imageProcessing.processingStatus === 'pending'
                              ? 'The cutout is taking longer than usual. Check again or save the listing with the original for now.'
                              : imageProcessing.processingStatus === 'failed'
                                ? 'Glory kept the original photo. Retry background removal or upload a photo on a plain backdrop.'
                                : 'Your product image is ready.'}
                        </span>
                      </div>
                      <span className={`glory-image-processing-status is-${imageProcessing.processingStatus}`}>
                        {imageProcessing.processingStatus.replaceAll('_', ' ')}
                      </span>
                    </div>

                    <div className='glory-image-processing-compare'>
                      <figure>
                        <img src={image} alt='Original product upload' />
                        <figcaption>Original</figcaption>
                      </figure>
                      <figure style={{ background: PRODUCT_IMAGE_BACKGROUNDS[imageProcessing.presentationBackground] }}>
                        {imageProcessing.processedImageUrl && imageProcessing.processingStatus === 'completed' ? (
                          <img
                            src={imageProcessing.processedImageUrl}
                            alt='Glory optimised product preview'
                            onError={() => setImageProcessing(current => current.processedImageUrl === imageProcessing.processedImageUrl
                              ? { ...current, processingStatus: 'processing' }
                              : current)}
                          />
                        ) : <span>{imageProcessing.processingStatus === 'processing' ? 'Preparing cutout…' : 'Original fallback'}</span>}
                        <figcaption>Glory Optimised</figcaption>
                      </figure>
                    </div>

                    <div className='glory-image-processing-checks' aria-label='Image processing checks'>
                      <span className={imageProcessing.backgroundRemoved ? 'is-ready' : ''}>Background removed</span>
                      <span className={imageProcessing.processingStatus === 'completed' ? 'is-ready' : ''}>Product centred</span>
                      <span className={imageProcessing.processingStatus === 'completed' ? 'is-ready' : ''}>Image optimised</span>
                    </div>

                    <div className='glory-image-processing-options'>
                      <div className='glory-image-processing-choice-group' role='group' aria-label='Listing gallery image preference'>
                        <button
                          type='button'
                          className={imageProcessing.useProcessedImage ? 'is-active' : ''}
                          onClick={() => setImageProcessing(current => ({ ...current, useProcessedImage: true }))}
                        >Use cutout in gallery</button>
                        <button
                          type='button'
                          className={!imageProcessing.useProcessedImage ? 'is-active' : ''}
                          onClick={() => setImageProcessing(current => ({ ...current, useProcessedImage: false }))}
                        >Use original in gallery</button>
                        <button type='button' onClick={handleReprocessImage} disabled={uploading || !imageProcessing.sourcePublicId || imageProcessing.processingStatus === 'processing'}>Reprocess image</button>
                      </div>
                      <div className='glory-image-processing-backgrounds' role='group' aria-label='Listing gallery backdrop'>
                        <span>Gallery backdrop</span>
                        {Object.entries(PRODUCT_IMAGE_BACKGROUNDS).map(([key, color]) => (
                          <button
                            key={key}
                            type='button'
                            className={imageProcessing.presentationBackground === key ? 'is-active' : ''}
                            onClick={() => setImageProcessing(current => ({ ...current, presentationBackground: key }))}
                            aria-label={`${key} product backdrop`}
                            aria-pressed={imageProcessing.presentationBackground === key}
                            style={{ '--glory-image-background': color }}
                          />
                        ))}
                      </div>
                    </div>
                    {imageProcessing.processingError && <p className='glory-image-processing-error'>{imageProcessing.processingError}</p>}
                  </section>
                )}
              </div>

              <div role='group' aria-labelledby='listing-gallery-title' aria-describedby='listing-gallery-help listing-photo-count'>
                <strong id='listing-gallery-title'>Gallery photos</strong>
                <p id='listing-gallery-help' className='glory-form-help'>
                  Add a front, back and side photo of the exact product. A close-up of the label also helps.
                </p>
                <p className='glory-form-help'>Glory removes backgrounds from listing photos where possible and keeps the original as a fallback.</p>
                <p id='listing-photo-count' className='glory-form-help' role='status'>
                  {productPhotoCount < MIN_PRODUCT_PHOTOS
                    ? `${productPhotoCount} of ${MIN_PRODUCT_PHOTOS} required photos uploaded`
                    : `${productPhotoCount} photos uploaded · ${image ? 'Minimum met' : 'Main photo still required'}`}
                </p>
                <div className='glory-gallery-uploader'>
                  {galleryPhotos.map((galleryImage, index) => (
                    <div key={galleryImage}>
                      <img
                        src={getGalleryImageUrl({ galleryImageProcessing }, galleryImage, 'thumbnail')}
                        alt={`Gallery ${index + 1}`}
                        onError={event => {
                          const photo = event.currentTarget
                          if (photo.getAttribute('src') !== galleryImage) photo.src = galleryImage
                        }}
                      />
                      <button
                        type='button'
                        onClick={() => {
                          setImages(current => current.filter(item => item !== galleryImage))
                          setGalleryImageProcessing(current => current.filter(photo => photo.originalImageUrl !== galleryImage))
                        }}
                        aria-label={`Remove gallery image ${index + 1}`}
                      >
                        <FiX size={14} />
                      </button>
                    </div>
                  ))}
                  {galleryPhotos.length < MAX_GALLERY_PHOTOS && (
                    <label>
                      <FiPlus size={19} />
                      <span>{uploading ? 'Uploading' : 'Add photos'}</span>
                      <input type='file' multiple accept='image/*' disabled={uploading} onChange={handleGalleryUpload} />
                    </label>
                  )}
                </div>
              </div>
            </section>

            <section className='glory-listing-section' aria-labelledby='listing-details'>
              <h3 id='listing-details'>Product details</h3>
              <div className='glory-form-grid'>
                <div>
                  <label htmlFor='listing-field-title'>Listing Title</label>
                  <input id='listing-field-title' value={name} onChange={event => setName(event.target.value)} placeholder='e.g. Vitamin C Serum' />
                </div>
                <div>
                  <label htmlFor='listing-field-brand'>Brand</label>
                  <input id='listing-field-brand' value={brand} readOnly placeholder='Set your brand in Store Setup' />
                  <div className='glory-form-help'>Managed from Store Setup so buyers always see the verified seller brand.</div>
                </div>
              </div>

              <div className='glory-form-grid'>
                <div>
                  <label htmlFor='listing-field-category'>Category</label>
                  <select id='listing-field-category' value={category} onChange={event => {
                    setCategory(event.target.value)
                    setProductType('')
                    if (event.target.value !== 'Jewellery') setSelectedJewelleryMaterials([])
                  }}>
                    <option value=''>Select category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor='listing-field-type'>Product Type</label>
                  <select id='listing-field-type' value={productType} onChange={event => setProductType(event.target.value)} disabled={!category}>
                    <option value=''>{category ? 'Select product type' : 'Select category first'}</option>
                    {productType && !productTypesForCategory(category).includes(productType) && (
                      <option value={productType}>{productType} (update type)</option>
                    )}
                    {productTypesForCategory(category).map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              {isJewellery && (
                <fieldset className='glory-payment-method-picker glory-listing-payment-picker'>
                  <legend>Materials and stones</legend>
                  <p className='glory-form-help'>Select everything that applies to this finished piece. Name the specific stone and describe any plating in the listing.</p>
                  {Object.entries(jewelleryMaterials).map(([value, label]) => (
                    <label key={value}>
                      <input type='checkbox' checked={selectedJewelleryMaterials.includes(value)}
                        onChange={event => {
                          const checked = event.target.checked
                          setSelectedJewelleryMaterials(current => checked ? [...current, value] : current.filter(item => item !== value))
                        }} />
                      {label}
                    </label>
                  ))}
                </fieldset>
              )}

              <div className='glory-form-grid'>
                <div>
                  <label htmlFor='listing-field-price'>Price ({sellerCurrency}) · Required</label>
                  <input id='listing-field-price' value={price} onChange={event => setPrice(event.target.value)} placeholder={sellerCurrency === 'NGN' ? 'e.g. 12500' : 'e.g. 18'} type='number' min='0.01' step='0.01' required />
                  <div className='glory-form-help'>You set the final selling price. Glory does not change it.</div>
                </div>
                <div>
                  <label htmlFor='listing-field-stock'>Stock Quantity</label>
                  <input id='listing-field-stock' value={countInStock} onChange={event => setCountInStock(event.target.value)} placeholder='e.g. 50' type='number' min='0' />
                </div>
              </div>

              {currentPriceGuidance && (
                <div className={`glory-price-guidance ${Number(price) > currentPriceGuidance[1] * 2 ? 'is-warning' : ''}`}>
                  <FiDollarSign size={17} />
                  <span>
                    <strong>Pricing reference</strong>
                    Comparable {category.toLowerCase()} listings in {operatingMarket.name} often sit around {formatCurrency(currentPriceGuidance[0], sellerCurrency)} - {formatCurrency(currentPriceGuidance[1], sellerCurrency)}. You set the real price; Glory only flags unusual values for an extra check.
                  </span>
                </div>
              )}

              <fieldset className='glory-payment-method-picker glory-listing-payment-picker'>
                <legend>Payment available for this product</legend>
                <p>Only selected methods appear to buyers on this listing. Glory does not receive or split this product payment.</p>
                <div>
                  {(sellerPayments.sellerAcceptedPaymentMethods || []).map(method => (
                    <label key={method.code}>
                      <input
                        type='checkbox'
                        checked={listingPaymentMethods.includes(method.code)}
                        onChange={() => toggleListingPaymentMethod(method.code)}
                      />
                      <span><strong>{method.label}</strong><small>{method.description}</small></span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className='glory-form-grid'>
                <div>
                  <label htmlFor='listing-field-compare-price'>Compare-at Price (Optional)</label>
                  <input id='listing-field-compare-price' value={compareAtPrice} onChange={event => setCompareAtPrice(event.target.value)} placeholder='e.g. 24' type='number' min='0' step='0.01' />
                  <div className='glory-form-help'>Only use this when the regular price is genuinely higher.</div>
                </div>
                <div>
                  <label htmlFor='listing-field-sku'>SKU (Optional)</label>
                  <input id='listing-field-sku' value={sku} onChange={event => setSku(event.target.value)} placeholder='e.g. GLW-SERUM-30' maxLength={64} />
                </div>
              </div>

              <div className='glory-form-grid'>
                <div>
                  <label htmlFor='listing-field-barcode'>Barcode / UPC (Optional)</label>
                  <input id='listing-field-barcode' value={barcode} onChange={event => setBarcode(event.target.value)} placeholder='Product barcode' maxLength={64} />
                </div>
                <div>
                  <label htmlFor='listing-field-low-stock'>Low-stock Alert</label>
                  <input id='listing-field-low-stock' value={lowStockThreshold} onChange={event => setLowStockThreshold(event.target.value)} type='number' min='0' max='1000' />
                  <div className='glory-form-help'>Glory alerts you when total stock reaches this number.</div>
                </div>
              </div>

              <div className='glory-form-grid'>
                <div>
                  <label htmlFor='listing-field-origin'>Country of Origin</label>
                  <input id='listing-field-origin' value={countryOfOrigin} onChange={event => setCountryOfOrigin(event.target.value)} placeholder='e.g. United Kingdom, France, Canada' maxLength={100} />
                </div>
                <div>
                  <label htmlFor='listing-field-size'>Size / Volume (Optional)</label>
                  <input id='listing-field-size' value={size} onChange={event => setSize(event.target.value)} placeholder='e.g. 30 ml, 250 g, One size' maxLength={80} />
                </div>
              </div>

              <div>
                <label htmlFor='listing-field-description'>Description</label>
                <textarea id='listing-field-description'
                  value={description}
                  onChange={event => setDescription(event.target.value)}
                  placeholder={isJewellery ? 'Describe the finished piece, measurements, metal and any stones.' : 'Describe texture, size, shade, ingredients, usage or what makes it special.'}
                  rows={4}

                />
              </div>

              {!isJewellery && <div>
                <label htmlFor='listing-field-ingredients'>Ingredients (Optional)</label>
                <textarea id='listing-field-ingredients'
                  value={ingredients}
                  onChange={event => setIngredients(event.target.value)}
                  placeholder='List ingredients exactly as they appear on the product packaging.'
                  rows={3}
                  maxLength={2000}

                />
              </div>}

              <div>
                <label htmlFor='listing-field-directions'>{isJewellery ? 'Care instructions (optional)' : 'How to Use (Optional)'}</label>
                <textarea id='listing-field-directions'
                  value={howToUse}
                  onChange={event => setHowToUse(event.target.value)}
                  placeholder='Give clear, safe usage instructions for the customer.'
                  rows={3}
                  maxLength={1200}

                />
              </div>

              <div>
                <label htmlFor='listing-field-benefits'>Key Benefits (One per line)</label>
                <textarea id='listing-field-benefits'
                  value={keyBenefits}
                  onChange={event => setKeyBenefits(event.target.value)}
                  placeholder={'Hydrates without residue\nSupports the skin barrier\nSuitable for sensitive skin'}
                  rows={4}
                  maxLength={960}

                />
                <div className='glory-form-help'>Add up to eight specific, supportable benefits. Avoid medical claims.</div>
              </div>
            </section>

            <section className='glory-listing-section' aria-labelledby='listing-evidence'>
              <h3 id='listing-evidence'>Evidence for Glory review</h3>
              <div className='glory-listing-evidence-form'>
                <p>These private fields support the listing review. Never put invoice numbers or identity documents in public images.</p>
                <div className='glory-form-grid'>
                  <div>
                    <label htmlFor='listing-condition'>Product condition</label>
                    <select
                      id='listing-condition'
                      value={listingEvidence.condition}
                      onChange={event => setListingEvidence(current => ({ ...current, condition: event.target.value }))}

                    >
                      <option value='new_sealed'>New and sealed</option>
                      <option value='new_unsealed'>New, unsealed</option>
                      <option value='sample'>Sample or tester</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor='listing-batch-code'>{isJewellery ? 'Item reference or lot code' : 'Batch or lot code'}</label>
                    <input
                      id='listing-batch-code'
                      value={listingEvidence.batchCode}
                      onChange={event => setListingEvidence(current => ({ ...current, batchCode: event.target.value }))}
                      placeholder={isJewellery ? 'Item reference on your stock or supplier record' : 'Exactly as shown on the packaging'}
                      maxLength={80}

                    />
                  </div>
                </div>
                <div className='glory-form-grid'>
                  {!isJewellery && <div>
                    <label htmlFor='listing-expiry'>Expiry or PAO</label>
                    <input
                      id='listing-expiry'
                      value={listingEvidence.expiryOrPao}
                      onChange={event => setListingEvidence(current => ({ ...current, expiryOrPao: event.target.value }))}
                      placeholder='e.g. 12M after opening or 2027-05'
                      maxLength={80}

                    />
                    <div className='glory-form-help'>Required for cosmetics; use the expiry date or period-after-opening mark.</div>
                  </div>}
                  <div>
                    <label htmlFor='listing-invoice-reference'>Supplier invoice reference (private)</label>
                    <input
                      id='listing-invoice-reference'
                      value={listingEvidence.supplierInvoiceReference}
                      onChange={event => setListingEvidence(current => ({ ...current, supplierInvoiceReference: event.target.value }))}
                      placeholder='Optional internal reference'
                      maxLength={160}

                    />
                  </div>
                </div>
                <div>
                  <label htmlFor='listing-responsible-person'>Responsible Person or brand</label>
                  <input
                    id='listing-responsible-person'
                    value={listingEvidence.responsiblePersonName}
                    onChange={event => setListingEvidence(current => ({ ...current, responsiblePersonName: event.target.value }))}
                    placeholder='Name printed on the product packaging'
                    maxLength={160}

                    />
                </div>
                <label className='glory-listing-evidence-check'>
                  <input
                    type='checkbox'
                    checked={listingEvidence.supplierInvoiceAvailable}
                    onChange={event => setListingEvidence(current => ({ ...current, supplierInvoiceAvailable: event.target.checked }))}
                  />
                  <span>I can provide a supplier invoice, receipt, or other proof of source if Glory asks.</span>
                </label>
                {isCosmeticProduct(category, productType) && (
                  <label className='glory-listing-evidence-check'>
                    <input
                      type='checkbox'
                      checked={listingEvidence.safetyDocumentationAvailable}
                      onChange={event => setListingEvidence(current => ({ ...current, safetyDocumentationAvailable: event.target.checked }))}
                    />
                    <span>I can provide safety, labelling, responsible-person, or compliance information if Glory asks.</span>
                  </label>
                )}
                <label className='glory-listing-evidence-check'>
                  <input
                    type='checkbox'
                    checked={listingEvidence.packagingPhotosConfirmed}
                    onChange={event => setListingEvidence(current => ({ ...current, packagingPhotosConfirmed: event.target.checked }))}
                  />
                  <span>I confirm these photos show the exact product, shade and size I sell from different angles. The packaging, labels and batch or lot code are clear.</span>
                </label>
                <label className='glory-listing-evidence-check'>
                  <input
                    type='checkbox'
                    checked={listingEvidence.declarationAccepted}
                    onChange={event => setListingEvidence(current => ({ ...current, declarationAccepted: event.target.checked }))}
                  />
                  <span>I confirm this listing is accurate, the item is lawful to sell, and I can provide more evidence if Glory asks.</span>
                </label>
              </div>
            </section>

            <section className='glory-listing-section' aria-labelledby='listing-variants'>
              <h3 id='listing-variants'>Product options (optional)</h3>
              <div className='glory-variant-builder'>
                <div className='glory-variant-builder-heading'>
                  <div>

                    <span>Add shades, sizes, or scents with their own price and stock.</span>
                  </div>
                  <button
                    type='button'
                    disabled={variants.length >= 30}
                    onClick={() => setVariants(current => [...current, { name: '', sku: '', price: '', countInStock: 0, image: '' }])}
                  >
                    <FiPlus size={14} /> Add option
                  </button>
                </div>
                {variants.map((variant, index) => (
                  <div key={variant._id || index} className='glory-variant-row'>
                    <input value={variant.name} onChange={event => updateVariant(index, 'name', event.target.value)} placeholder='Option name' aria-label={`Option ${index + 1} name`} />
                    <input value={variant.sku} onChange={event => updateVariant(index, 'sku', event.target.value)} placeholder='SKU' aria-label={`Option ${index + 1} SKU`} />
                    <input value={variant.price} onChange={event => updateVariant(index, 'price', event.target.value)} type='number' min='0' step='.01' placeholder='Price' aria-label={`Option ${index + 1} price`} />
                    <input value={variant.countInStock} onChange={event => updateVariant(index, 'countInStock', event.target.value)} type='number' min='0' placeholder='Stock' aria-label={`Option ${index + 1} stock`} />
                    <button type='button' onClick={() => setVariants(current => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove option ${index + 1}`}>
                      <FiTrash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

          </div>
          <div className='glory-listing-footer'>
            {error && <Message type='error' text={error} />}
            <div className='glory-listing-modal-actions'>
              <button type='button' className='glory-secondary-button' onClick={closeProductForm} disabled={submitting}>Cancel</button>
              <button type='button' onClick={handleSaveProduct} disabled={submitting || uploading} className='glory-btn'>
                {submitting ? 'Saving…' : editingProduct ? 'Save and Resubmit Listing' : 'Submit Listing for Review'}
              </button>
            </div>
          </div>
        </dialog>
      )}

      <Footer />
    </div>
  )
}

const labelStyle = {
  display: 'block',
  fontSize: '12px',
  fontWeight: '600',
  color: '#444',
  marginBottom: '6px'
}

const inputStyle = {
  width: '100%',
  padding: '12px 16px',
  border: '0.5px solid #ddd',
  borderRadius: '10px',
  fontSize: '13px',
  color: '#111',
  outline: 'none',
  background: '#fafaf9',
  boxSizing: 'border-box',
  fontFamily: 'inherit'
}

export default SellerDashboardPage
