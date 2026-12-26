import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Loader from '../components/Loader'
import Message from '../components/Message'
import { useUser } from '../context/UserContext'
import {
  addAdminOrderNote,
  backfillProductImages,
  deleteAdminProduct,
  deleteUser,
  getAdminAccessCapability,
  getAdminAudit,
  getAdminListingReports,
  getAdminReviews,
  getAdminProducts,
  getAdminPromotions,
  getAdminStats,
  getAllOrders,
  getAllUsers,
  getFraudCaseEvidence,
  getSellerDocumentUrl,
  makeSeller,
  resolveCancellation,
  resolveDispute,
  updateProductStatus,
  updateListingReport,
  updateAdminReview,
  reviewPromotionCreative,
  updateSellerDocumentStatus,
  updateSellerStatus
} from '../api'
import {
  FiActivity,
  FiAlertTriangle,
  FiCheckCircle,
  FiChevronDown,
  FiClock,
  FiDollarSign,
  FiDownload,
  FiFileText,
  FiFlag,
  FiMessageSquare,
  FiGrid,
  FiPackage,
  FiSearch,
  FiShield,
  FiShoppingBag,
  FiTrash2,
  FiUserPlus,
  FiUsers,
  FiVideo,
  FiXCircle
} from 'react-icons/fi'
import { useMarket } from '../context/MarketContext'
import RegionalSummary from '../components/RegionalSummary'
import { formatCurrency } from '../utils/currency'
import './AdminOperations.css'

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`

const downloadCsv = (filename, rows) => {
  const content = rows.map(row => row.map(csvCell).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

const productQuality = (product) => {
  const checks = [
    product.description?.length >= 40,
    product.ingredients,
    product.howToUse,
    product.productType,
    product.countryOfOrigin,
    product.size,
    product.image,
    (product.images || []).length >= 2,
    (product.keyBenefits || []).length >= 2,
    product.sku || product.barcode,
    product.listingEvidence?.packagingPhotosConfirmed,
    product.listingEvidence?.batchCode,
    product.listingEvidence?.responsiblePersonName,
    product.listingEvidence?.declarationAccepted
  ]
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
}

const adminTabs = [
  ['overview', 'Overview', FiGrid],
  ['reports', 'Reports', FiFlag],
  ['reviews', 'Reviews', FiMessageSquare],
  ['promotions', 'Promotions', FiVideo],
  ['products', 'Products', FiPackage],
  ['users', 'Users', FiUsers],
  ['orders', 'Orders', FiShoppingBag],
  ['audit', 'Audit trail', FiActivity]
]

const AdminDashboardPage = () => {
  const navigate = useNavigate()
  const { user } = useUser()
  const [canManageAccess, setCanManageAccess] = useState(false)
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [reports, setReports] = useState([])
  const [reviews, setReviews] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [promotions, setPromotions] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [search, setSearch] = useState('')
  const [orderFilter, setOrderFilter] = useState('all')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [backfillRunning, setBackfillRunning] = useState(false)

  const fetchData = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true)
      const [statsRes, usersRes, ordersRes, productsRes, auditRes, reportsRes, reviewsRes, promotionsRes] = await Promise.all([
        getAdminStats(), getAllUsers(), getAllOrders(), getAdminProducts(), getAdminAudit({ limit: 100 }), getAdminListingReports().catch(() => ({ data: [] })), getAdminReviews().catch(() => ({ data: [] })), getAdminPromotions().catch(() => ({ data: [] }))
      ])
      setStats(statsRes.data)
      setUsers(usersRes.data)
      setOrders(ordersRes.data)
      setProducts(productsRes.data)
      setAuditLogs(auditRes.data.items || [])
      setReports(Array.isArray(reportsRes.data) ? reportsRes.data : [])
      setReviews(Array.isArray(reviewsRes.data) ? reviewsRes.data : [])
      setPromotions(Array.isArray(promotionsRes.data) ? promotionsRes.data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user) return navigate('/login')
    if (!user.isAdmin) return navigate('/')
    fetchData()
  }, [user, navigate, fetchData])

  useEffect(() => {
    if (!user?.isAdmin) return undefined
    const controller = new AbortController()
    getAdminAccessCapability(controller.signal)
      .then(({ data }) => setCanManageAccess(data.canManage === true))
      .catch(() => {})
    return () => controller.abort()
  }, [user?.isAdmin])

  const refreshAfter = async (message) => {
    setSuccess(message)
    setError('')
    await fetchData(false)
  }

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this account? Seller accounts, open fraud cases and accounts with order history require privacy review.')) return
    try {
      await deleteUser(id)
      await refreshAfter('User deleted successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user')
    }
  }

  const handleMakeSeller = async (id) => {
    try {
      await makeSeller(id)
      await refreshAfter('User is now a seller')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update seller role')
    }
  }

  const handlePromotionReview = async (id, decision, replacementUrl) => {
    const note = window.prompt(
      decision === 'approved' ? 'Optional internal approval note:' : 'Tell the seller what must change:',
      decision === 'approved' ? '' : 'Creative does not yet meet Glory advertising requirements.'
    )
    if (note === null) return
    try {
      const { data } = await reviewPromotionCreative(id, { decision, note, replacementUrl })
      await refreshAfter(data.message || 'Campaign review saved')
    } catch (err) {
      setError(err.response?.data?.message || 'Campaign review could not be saved')
    }
  }

  const handleSellerStatus = async (id, verificationStatus) => {
    const verificationNote = verificationStatus === 'rejected'
      ? window.prompt('Reason for rejection:', 'Please complete the missing verification requirements.')
      : ''
    if (verificationNote === null) return
    try {
      await updateSellerStatus(id, { verificationStatus, verificationNote })
      await refreshAfter(`Seller ${verificationStatus}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update seller verification')
    }
  }

  const handleOpenDocument = async (userId, documentId) => {
    try {
      const { data } = await getSellerDocumentUrl(userId, documentId)
      window.open(data.url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not open this private document')
    }
  }

  const handleDocumentStatus = async (account, document, status) => {
    const marketCode = account.sellerProfile?.marketCode
    const addressApproval = document.type === 'address' && status === 'approved'
    if (addressApproval && !window.confirm(`Does the document show an operating address for this seller in marketplace ${marketCode}?`)) return
    const note = window.prompt(status === 'rejected' ? 'Reason for rejection:' : 'Optional review note:', '')
    if (note === null) return
    try {
      const { data } = await updateSellerDocumentStatus(account._id, document._id, {
        status, note, ...(addressApproval ? { confirmedMarketCode: marketCode } : {})
      })
      await refreshAfter(status === 'approved' && data?.sellerProfile?.verificationStatus === 'verified'
        ? 'Document approved. Seller verification is complete.'
        : `Document ${status}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not review this document')
    }
  }

  const handleProductStatus = async (product, approvalStatus) => {
    const rejectionReason = approvalStatus === 'rejected'
      ? window.prompt('Reason for rejection:', 'Please improve the product photo or listing details.')
      : ''
    if (rejectionReason === null) return
    const brandAuthorisationChecked = approvalStatus === 'approved'
      ? window.confirm('Have you reviewed evidence that this seller is authorised to represent this brand? Choose Cancel when that evidence was not provided.')
      : false
    try {
      await updateProductStatus(product._id, { approvalStatus, rejectionReason, brandAuthorisationChecked })
      await refreshAfter(`Product ${approvalStatus}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update product status')
    }
  }

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return
    try {
      await deleteAdminProduct(id)
      await refreshAfter('Product deleted successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product')
    }
  }

  const handleImageBackfill = async () => {
    if (!window.confirm('Queue up to 25 legacy product images for Glory Optimised processing? Original source URLs are kept.')) return
    setBackfillRunning(true)
    setError('')
    try {
      const { data } = await backfillProductImages({ limit: 25 })
      await refreshAfter(`${data.queued} legacy image${data.queued === 1 ? '' : 's'} queued for optimisation${data.skipped ? `; ${data.skipped} skipped` : ''}.`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not queue legacy images for optimisation')
    } finally {
      setBackfillRunning(false)
    }
  }

  const handleListingReport = async (id, status, listingAction = 'none') => {
    if (listingAction === 'remove' && !window.confirm('Remove this listing from Glory after the Trust & Safety review?')) return
    const adminNote = window.prompt(
      status === 'dismissed' ? 'Reason for dismissing this report:' : 'Trust & Safety review note:',
      ''
    )
    if (adminNote === null) return
    try {
      await updateListingReport(id, { status, listingAction, adminNote })
      await refreshAfter(`Listing report ${status}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update this listing report')
    }
  }

  const handleReviewDecision = async (id, status, reportDecision) => {
    const moderationNote = window.prompt(
      status === 'published' ? 'Optional publication note:' : 'Reason for this moderation decision:',
      ''
    )
    if (moderationNote === null) return
    try {
      await updateAdminReview(id, { status, moderationNote, reportDecision })
      await refreshAfter(`Review ${status}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update this review')
    }
  }

  const handleCancellation = async (orderId, payload) => {
    try {
      await resolveCancellation(orderId, payload)
      await refreshAfter(payload.decision === 'approve' ? 'Cancellation approved' : 'Cancellation rejected')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resolve cancellation')
    }
  }

  const handleDispute = async (orderId, payload) => {
    try {
      await resolveDispute(orderId, payload)
      await refreshAfter(`Dispute marked ${payload.status}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update dispute')
    }
  }

  const handleOrderNote = async (orderId, payload) => {
    try {
      await addAdminOrderNote(orderId, payload)
      await refreshAfter('Support note added')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add support note')
    }
  }

  const term = search.trim().toLowerCase()
  const filteredProducts = useMemo(() => products.filter(product => !term || [
    product.name, product.brand, product.category, product.sku,
    product.seller?.name, product.seller?.email, product.seller?.sellerProfile?.storeName
  ].some(value => String(value || '').toLowerCase().includes(term))), [products, term])
  const filteredUsers = useMemo(() => users.filter(account => !term || [
    account.name, account.email, account.sellerProfile?.storeName,
    account.sellerProfile?.verificationStatus
  ].some(value => String(value || '').toLowerCase().includes(term))), [users, term])
  const filteredOrders = useMemo(() => orders.filter(order => {
    const matchesTerm = !term || [order._id, order.buyer?.name, order.buyer?.email, order.status]
      .some(value => String(value || '').toLowerCase().includes(term))
    const matchesFilter = orderFilter === 'all'
      || (orderFilter === 'cancellations' && order.status === 'CancellationRequested')
      || (orderFilter === 'disputes' && ['Open', 'UnderReview'].includes(order.dispute?.status))
      || (orderFilter === 'refunds' && order.refundStatus && order.refundStatus !== 'None')
      || order.status === orderFilter
    return matchesTerm && matchesFilter
  }), [orders, term, orderFilter])
  const filteredAudit = useMemo(() => auditLogs.filter(log => !term || [
    log.action, log.summary, log.actor?.name, log.actor?.email, log.entityId
  ].some(value => String(value || '').toLowerCase().includes(term))), [auditLogs, term])
  const filteredReports = useMemo(() => reports.filter(report => !term || [
    report.reason, report.detail, report.status, report.listing?.name,
    report.seller?.name, report.seller?.email, report.reporter?.name, report.reporter?.email, report.reportedAccount, report._id
  ].some(value => String(value || '').toLowerCase().includes(term))), [reports, term])
  const filteredReviews = useMemo(() => reviews.filter(review => !term || [
    review.reviewerName, review.comment, review.status, review.listing?.name,
    review.reviewer?.email, review.seller?.email, ...(review.riskSignals || [])
  ].some(value => String(value || '').toLowerCase().includes(term))), [reviews, term])
  const filteredPromotions = useMemo(() => promotions.filter(promotion => !term || [
    promotion.creativeHeadline, promotion.creativeCopy, promotion.status, promotion.marketCode,
    promotion.listing?.name, promotion.seller?.email, promotion.seller?.sellerProfile?.brandName
  ].some(value => String(value || '').toLowerCase().includes(term))), [promotions, term])

  const exportCurrent = () => {
    const date = new Date().toISOString().slice(0, 10)
    if (activeTab === 'products') {
      downloadCsv(`glory-products-${date}.csv`, [
        ['Product', 'Brand', 'Category', 'Seller', 'Price', 'Stock', 'Threshold', 'Quality', 'Status'],
        ...filteredProducts.map(product => [product.name, product.brand, product.category, product.seller?.email, product.price, product.countInStock, product.lowStockThreshold, productQuality(product), product.approvalStatus])
      ])
    } else if (activeTab === 'users') {
      downloadCsv(`glory-users-${date}.csv`, [
        ['Name', 'Email', 'Role', 'Seller status', 'Orders', 'Listings', 'Privacy request', 'Joined'],
        ...filteredUsers.map(account => [account.name, account.email, account.isAdmin ? 'Admin' : account.isSeller ? 'Seller' : 'Buyer', account.sellerProfile?.verificationStatus, orders.filter(order => order.buyer?._id === account._id).length, products.filter(product => product.seller?._id === account._id).length, account.privacy?.deletionStatus, account.createdAt])
      ])
    } else if (activeTab === 'audit') {
      downloadCsv(`glory-audit-${date}.csv`, [
        ['Date', 'Actor', 'Action', 'Entity', 'Entity ID', 'Summary'],
        ...filteredAudit.map(log => [log.createdAt, log.actor?.email, log.action, log.entityType, log.entityId, log.summary])
      ])
    } else if (activeTab === 'reports') {
      downloadCsv(`glory-listing-reports-${date}.csv`, [
        ['Date', 'Listing', 'Seller', 'Reporter', 'Reason', 'Status', 'Detail'],
        ...filteredReports.filter(report => !['payment_fraud', 'counterfeit', 'suspected_scam'].includes(report.reason))
          .map(report => [report.createdAt, report.listing?.name, report.seller?.email, report.reporter?.email, report.reason, report.status, report.detail])
      ])
    } else if (activeTab === 'reviews') {
      downloadCsv(`glory-reviews-${date}.csv`, [
        ['Date', 'Listing', 'Reviewer', 'Seller', 'Rating', 'Status', 'Signals', 'Reports', 'Comment'],
        ...filteredReviews.map(review => [review.createdAt, review.listing?.name, review.reviewer?.email, review.seller?.email, review.rating, review.status, (review.riskSignals || []).join('; '), review.reportCount || 0, review.comment])
      ])
    } else if (activeTab === 'promotions') {
      downloadCsv(`glory-promotions-${date}.csv`, [
        ['Date', 'Market', 'Seller', 'Listing', 'Placement', 'Plan', 'Creative status', 'Campaign status', 'Headline'],
        ...filteredPromotions.map(promotion => [promotion.createdAt, promotion.marketCode, promotion.seller?.email, promotion.listing?.name, promotion.placement, promotion.planCode, promotion.creativeReviewStatus, promotion.status, promotion.creativeHeadline])
      ])
    } else {
      downloadCsv(`glory-orders-${date}.csv`, [
        ['Order', 'Customer', 'Email', 'Amount', 'Payment', 'Status', 'Refund status', 'Dispute', 'Date'],
        ...filteredOrders.map(order => [order._id, order.buyer?.name, order.buyer?.email, order.totalPrice, order.isPaid ? 'Paid' : 'Unpaid', order.status, order.refundStatus, order.dispute?.status, order.createdAt])
      ])
    }
  }

  const handleTabKey = event => {
    const current = adminTabs.findIndex(([id]) => id === activeTab)
    const direction = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key]
    if (!direction && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const last = adminTabs.length - 1
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : (current + direction + adminTabs.length) % adminTabs.length
    setActiveTab(adminTabs[next][0])
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus()
  }

  const pendingProducts = products.filter(product => product.approvalStatus === 'pending')
  const openReports = reports.filter(report => ['received', 'in_review'].includes(report.status))

  return (
    <div className='glory-page glory-admin-operations'>
      <Navbar />
      <main className='glory-container glory-dashboard-container glory-admin-shell'>
        <header className='glory-admin-heading'>
          <div>
            <h1>Admin operations</h1>
            {canManageAccess && <Link className='glory-secondary-button glory-admin-access-link' to='/admin/access'>Manage admin access</Link>}
          </div>
          <p className='glory-admin-pending'>
            <strong>{pendingProducts.length}</strong> listings pending <span aria-hidden='true'>·</span> <strong>{openReports.length}</strong> open reports
          </p>
        </header>

        <div className='glory-admin-layout'>
          <div className='glory-admin-navigation' role='tablist' aria-label='Admin sections' onKeyDown={handleTabKey}>
            {adminTabs.map(([id, label, Icon]) => (
              <button key={id} id={`admin-tab-${id}`} type='button' role='tab'
                aria-selected={activeTab === id} aria-controls='admin-active-panel'
                tabIndex={activeTab === id ? 0 : -1} onClick={() => setActiveTab(id)}>
                <Icon aria-hidden='true' /> {label}
              </button>
            ))}
          </div>

          <section id='admin-active-panel' className='glory-admin-view' role='tabpanel' aria-labelledby={`admin-tab-${activeTab}`} tabIndex={0}>
            {error && <Message type='error' text={error} />}
            {success && <Message type='success' text={success} />}
            {activeTab !== 'overview' && (
              <div className='glory-admin-toolbar'>
                <label>
                  <FiSearch size={17} />
                  <span className='sr-only'>Search this section</span>
                  <input value={search} onChange={event => setSearch(event.target.value)} placeholder={`Search ${activeTab}`} />
                </label>
                {activeTab === 'orders' && (
                  <select value={orderFilter} onChange={event => setOrderFilter(event.target.value)} aria-label='Filter orders'>
                    <option value='all'>All orders</option>
                    <option value='cancellations'>Cancellation queue</option>
                    <option value='disputes'>Active disputes</option>
                    <option value='refunds'>Refund activity</option>
                    <option value='Processing'>Processing</option>
                    <option value='Shipped'>Shipped</option>
                    <option value='Delivered'>Delivered</option>
                    <option value='Cancelled'>Cancelled</option>
                  </select>
                )}
                <button type='button' className='glory-outline-action' onClick={exportCurrent}>
                  <FiDownload size={16} /> Export CSV
                </button>
              </div>
            )}

            {loading ? <Loader /> : (
              <>
                {activeTab === 'overview' && <Overview stats={stats} orders={orders} owner={canManageAccess} />}
                {activeTab === 'orders' && (
                  <OrdersTable orders={filteredOrders} onCancellation={handleCancellation} onDispute={handleDispute} onNote={handleOrderNote} />
                )}
                {activeTab === 'products' && (
                  <ProductsTable products={filteredProducts} onApprove={product => handleProductStatus(product, 'approved')} onReject={product => handleProductStatus(product, 'rejected')} onDelete={handleDeleteProduct} onBackfill={handleImageBackfill} backfillRunning={backfillRunning} />
                )}
                {activeTab === 'reports' && <ReportsTable reports={filteredReports} onReview={handleListingReport} />}
                {activeTab === 'reviews' && <ReviewsTable reviews={filteredReviews} onDecision={handleReviewDecision} />}
                {activeTab === 'promotions' && <PromotionsTable promotions={filteredPromotions} onDecision={handlePromotionReview} />}
                {activeTab === 'users' && (
                  <AccountsList users={filteredUsers} orders={orders} products={products} currentUserId={user?._id} onDelete={handleDeleteUser} onMakeSeller={handleMakeSeller} onSellerStatus={handleSellerStatus} onOpenDocument={handleOpenDocument} onDocumentStatus={handleDocumentStatus} />
                )}
                {activeTab === 'audit' && <AuditTable logs={filteredAudit} />}
              </>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  )
}

const Overview = ({ stats, orders, owner }) => {
  const { market } = useMarket()
  const sales = stats?.salesByMarket?.[market.code]
  return (
  <>
    <div className='glory-dashboard-stats'>
      {[
        { label: 'Total users', value: stats?.totalUsers || 0, icon: <FiUsers size={21} /> },
        { label: 'Opt-in page views · last 30 days', value: stats?.pageViews30Days ?? 'Unavailable', icon: <FiFileText size={21} /> },
        { label: 'Products', value: stats?.totalProducts || 0, icon: <FiPackage size={21} /> },
        { label: 'Orders', value: stats?.totalOrders || 0, icon: <FiShoppingBag size={21} /> },
        { label: market.name + ' sales', value: sales ? formatCurrency(sales.totalRevenue, market.currency) : 'Unavailable', icon: <FiDollarSign size={21} /> }
      ].map(stat => <div key={stat.label} className='glory-dashboard-stat'><div>{stat.icon}</div><strong>{stat.value}</strong><span>{stat.label}</span></div>)}
    </div>
    <div className='glory-operations-queue'>
      {[
        { label: 'Cancellation requests', value: stats?.cancellationRequests || 0, icon: <FiClock /> },
        { label: 'Active disputes', value: stats?.activeDisputes || 0, icon: <FiMessageSquare /> },
        { label: 'Low-stock products', value: stats?.lowStockProducts || 0, icon: <FiAlertTriangle /> },
        { label: 'Seller reviews', value: stats?.pendingSellers || 0, icon: <FiShield /> },
        {
          label: market.name + ' platform fees',
          value: sales ? formatCurrency(sales.platformFeesCollectedPence / 100, market.currency) : 'Unavailable',
          icon: <FiDollarSign />
        },
        { label: 'Privacy requests', value: stats?.privacyRequests || 0, icon: <FiFileText /> }
      ].map(item => <div key={item.label}>{item.icon}<span><strong>{item.value}</strong><small>{item.label}</small></span></div>)}
    </div>
    {owner && <RegionalSummary />}
    <section className='glory-dashboard-panel'>
      <div className='glory-dashboard-panel-header'>Recent order activity</div>
      <OrderRows orders={orders.slice(0, 6)} />
    </section>
  </>
  )
}

const OrderRows = ({ orders }) => (
  <div className='glory-table-wrap'>
    <table className='glory-dashboard-table'>
      <thead><tr>{['Order', 'Customer', 'Amount', 'Payment', 'Status', 'Date'].map(header => <th key={header}>{header}</th>)}</tr></thead>
      <tbody>{orders.map(order => (
        <tr key={order._id}>
          <td>#{order._id.slice(-8).toUpperCase()}</td><td>{order.buyer?.name || 'N/A'}</td>
          <td><strong>{formatCurrency(order.totalPrice, order.currency)}</strong></td><td>{order.isPaid ? 'Paid' : 'Unpaid'}</td>
          <td><span className='glory-status-chip'>{order.status}</span></td><td>{new Date(order.createdAt).toLocaleDateString('en-GB')}</td>
        </tr>
      ))}</tbody>
    </table>
  </div>
)

const OrdersTable = ({ orders, onCancellation, onDispute, onNote }) => (
  <section className='glory-dashboard-panel'>
    <div className='glory-dashboard-panel-header'>Order operations ({orders.length})</div>
    {orders.length === 0 ? <div className='glory-admin-empty'>No orders match this view.</div> : orders.map(order => (
      <OrderOperation key={order._id} order={order} onCancellation={onCancellation} onDispute={onDispute} onNote={onNote} />
    ))}
  </section>
)

const OrderOperation = ({ order, onCancellation, onDispute, onNote }) => {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [reference, setReference] = useState('')
  const [refundAmount, setRefundAmount] = useState('')
  const [visibility, setVisibility] = useState('admin')
  return (
    <article className='glory-order-operation'>
      <button type='button' className='glory-order-operation-summary' onClick={() => setOpen(!open)} aria-expanded={open}>
        <span><strong>#{order._id.slice(-8).toUpperCase()}</strong><small>{order.buyer?.name} · {order.buyer?.email}</small></span>
        <span><strong>{formatCurrency(order.totalPrice, order.currency)}</strong><small>{order.status} · {new Date(order.createdAt).toLocaleDateString('en-GB')}</small></span>
        <span className='glory-status-chip'>{order.dispute?.status || order.refundStatus || 'No issue'}</span>
      </button>
      {open && (
        <div className='glory-order-operation-body'>
          <div className='glory-order-facts'>
            <span><b>Payment</b>{order.isPaid ? 'Paid' : 'Unpaid'} via {order.paymentMethod}</span>
            <span><b>Fulfilment</b>{order.orderItems.map(item => `${item.name}: ${item.fulfillmentStatus}`).join(', ')}</span>
            <span><b>Cancellation reason</b>{order.cancellationReason || 'None'}</span>
            <span><b>Refunded</b>{formatCurrency(order.refundedAmount || 0, order.currency)} · {order.refundStatus || 'None'}</span>
          </div>
          {order.dispute?.openedAt && <div className='glory-admin-dispute'><strong>{order.dispute.type?.replaceAll('_', ' ')} · {order.dispute.status}</strong><p>{order.dispute.message}</p>{order.dispute.resolution && <small>Resolution: {order.dispute.resolution}</small>}</div>}
          {(order.supportNotes || []).length > 0 && <div className='glory-admin-note-list'>{order.supportNotes.map(item => <div key={item._id}><strong>{item.authorRole}{item.visibility === 'admin' ? ' · private' : ''}</strong><p>{item.message}</p></div>)}</div>}
          <div className='glory-order-admin-form'>
            <label>Resolution or note<textarea value={note} maxLength={1000} onChange={event => setNote(event.target.value)} placeholder='Write a concise operational record.' /></label>
            {order.marketCode === 'NG' && <p>Paystack reference {order.paymentReference}. Process the refund in Paystack, then enter the processed refund ID below.</p>}
            <label>Provider refund reference<input value={reference} onChange={event => setReference(event.target.value)} placeholder='Required before recording a refund' /></label>
            {order.dispute?.openedAt && <label>Refund amount<input type='number' min='0' step='0.01' value={refundAmount} onChange={event => setRefundAmount(event.target.value)} /></label>}
            <label>Note visibility<select value={visibility} onChange={event => setVisibility(event.target.value)}><option value='admin'>Admin only</option><option value='participants'>Buyer and seller</option></select></label>
          </div>
          <div className='glory-order-admin-actions'>
            {order.status === 'CancellationRequested' && <><button type='button' className='glory-btn' onClick={() => onCancellation(order._id, { decision: 'approve', note, providerReference: reference })}>Confirm refund & cancel</button><button type='button' className='glory-outline-action' onClick={() => onCancellation(order._id, { decision: 'reject', note })}>Decline cancellation</button></>}
            {order.dispute?.openedAt && !['Resolved', 'Closed'].includes(order.dispute.status) && <><button type='button' className='glory-btn' onClick={() => onDispute(order._id, { status: 'Resolved', resolution: note, refundAmount: refundAmount || 0, providerReference: reference })}>Resolve dispute</button><button type='button' className='glory-outline-action' onClick={() => onDispute(order._id, { status: 'UnderReview', resolution: note })}>Mark under review</button></>}
            <button type='button' className='glory-outline-action' disabled={note.trim().length < 2} onClick={() => onNote(order._id, { message: note, visibility })}>Add support note</button>
          </div>
        </div>
      )}
    </article>
  )
}

const ProductsTable = ({ products, onApprove, onReject, onDelete, onBackfill, backfillRunning }) => (
  <section className='glory-dashboard-panel'>
    <div className='glory-dashboard-panel-header'><span>Product moderation ({products.length})</span><button type='button' className='glory-outline-action' onClick={onBackfill} disabled={backfillRunning}>{backfillRunning ? 'Queuing images...' : 'Optimise legacy images'}</button></div>
    <div className='glory-table-wrap'><table className='glory-dashboard-table'>
      <thead><tr>{['Product', 'Seller', 'Price', 'Inventory', 'Quality', 'Status', 'Actions'].map(header => <th key={header}>{header}</th>)}</tr></thead>
      <tbody>{products.map(product => {
        const quality = productQuality(product)
        const lowStock = product.countInStock <= (product.lowStockThreshold ?? 5)
        return <tr key={product._id}>
          <td><div className='glory-dashboard-product-cell'><img src={product.image} alt='' loading='lazy' width='48' height='48' /><div><strong>{product.name}</strong><span>{product.brand} · {product.category}{product.productType ? ` · ${product.productType}` : ''}</span></div></div></td>
          <td><div className='glory-dashboard-seller-cell'><strong>{product.seller?.sellerProfile?.storeName || product.seller?.name || 'Admin'}</strong><span>{product.seller?.email || 'Platform product'}</span></div></td>
          <td><strong>{product.price == null ? '—' : formatCurrency(product.price, product.currency)}</strong></td>
          <td><span className={lowStock ? 'glory-low-stock' : ''}>{product.countInStock} / alert at {product.lowStockThreshold ?? 5}</span></td>
          <td><span className={`glory-quality-score is-${quality >= 80 ? 'good' : quality >= 50 ? 'fair' : 'poor'}`}>{quality}%</span></td>
          <td><span className='glory-status-chip'>{product.approvalStatus || 'pending'}</span></td>
          <td><div className='glory-table-actions'>{product.approvalStatus !== 'approved' && <button onClick={() => onApprove(product)} className='success' aria-label={`Approve ${product.name}`}><FiCheckCircle /></button>}{product.approvalStatus !== 'rejected' && <button onClick={() => onReject(product)} className='warning' aria-label={`Reject ${product.name}`}><FiXCircle /></button>}<button onClick={() => onDelete(product._id)} className='danger' aria-label={`Delete ${product.name}`}><FiTrash2 /></button></div></td>
        </tr>
      })}</tbody>
    </table></div>
  </section>
)

const ReportsTable = ({ reports, onReview }) => (
  <section className='glory-dashboard-panel'>
    <div className='glory-dashboard-panel-header'><FiFlag /> Trust &amp; Safety reports ({reports.length})</div>
    {reports.length === 0 ? <div className='glory-admin-empty'>No reports match this view.</div> : (
      <div className='glory-table-wrap'><table className='glory-dashboard-table'>
        <thead><tr>{['Listing', 'Report', 'Seller', 'Reporter', 'SLA', 'Status', 'Actions'].map(header => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{reports.map(report => (
          <tr key={report._id}>
            <td><div className='glory-dashboard-product-cell'>{report.listing?.image && <img src={report.listing.image} alt='' loading='lazy' width='48' height='48' />}<div><strong>{report.listing?.name || 'Removed listing'}</strong><span>{report.listing?.brand || report.listing?.category || 'Listing unavailable'}</span></div></div></td>
            <td>
              <strong>{report.reason.replaceAll('_', ' ')}</strong><br />
              <span className='glory-dashboard-note'>{report.detail || 'No additional detail.'}</span>
              {report.reportedRole && <p><small>Reported {report.reportedRole} · {report.reportedAccount}</small></p>}
              {['payment_fraud', 'counterfeit', 'suspected_scam'].includes(report.reason) && <FraudCaseEvidence id={report._id} />}
            </td>
            <td>{report.seller?.sellerProfile?.storeName || report.seller?.name || 'Unknown seller'}<br /><small>{report.seller?.email || ''}</small></td>
            <td>{report.reporter?.name || 'Confidential reporter'}<br /><small>{report.reporter?.email || ''}</small></td>
            <td><span className={`glory-priority-chip is-${report.priority || 'standard'}`}>{report.priority || 'standard'}</span><br /><small className={String(report.slaState).includes('breached') ? 'glory-sla-breached' : ''}>{report.slaState === 'closed' ? 'Closed' : `${String(report.slaState || 'on_track').replaceAll('_', ' ')} · ${report.triageDueAt ? new Date(report.triageDueAt).toLocaleString('en-GB') : 'legacy report'}`}</small></td>
            <td><span className='glory-status-chip'>{report.status.replaceAll('_', ' ')}</span>
              {report.evidenceReviewAt && <p><small>Retention review due {new Date(report.evidenceReviewAt).toLocaleDateString()}</small></p>}
            </td>
            <td><div className='glory-table-actions'>
              {report.status === 'received' && <button type='button' className='neutral' onClick={() => onReview(report._id, 'in_review')} aria-label='Mark report under review'><FiClock /></button>}
              {!['actioned', 'dismissed'].includes(report.status) && report.reportedRole !== 'buyer' && <button type='button' className='warning' onClick={() => onReview(report._id, 'in_review', 'pause')} aria-label='Pause listing for review'><FiAlertTriangle /></button>}
              {!['actioned', 'dismissed'].includes(report.status) && report.reportedRole !== 'buyer' && <button type='button' className='danger' onClick={() => onReview(report._id, 'actioned', 'remove')} aria-label='Remove listing'><FiTrash2 /></button>}
              {report.reportedRole && !['actioned', 'dismissed'].includes(report.status) && <button type='button' className='neutral' onClick={() => onReview(report._id, 'actioned')} aria-label='Resolve fraud case'>Resolve</button>}
              {!['actioned', 'dismissed'].includes(report.status) && <button type='button' className='success' onClick={() => onReview(report._id, 'dismissed')} aria-label='Dismiss report'><FiCheckCircle /></button>}
            </div></td>
          </tr>
        ))}</tbody>
      </table></div>
    )}
  </section>
)

const FraudCaseEvidence = ({ id }) => {
  const [evidence, setEvidence] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await getFraudCaseEvidence(id)
      setEvidence(data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load case evidence.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {evidence ? (
        <>
          <button type='button' onClick={() => setEvidence(null)}>Hide evidence</button>
          <p>Seller ID {evidence.sellerId}{evidence.storeName && ` · ${evidence.storeName}`}</p>
          {evidence.verification?.status && <p>Verification {evidence.verification.status}{evidence.verification.reference && ` · ${evidence.verification.reference}`}</p>}
          {evidence.listing?.name && <p>Listing at time of report · {evidence.listing.name}</p>}
          {evidence.conversation?.messages?.map((message, index) => (
            <p key={index}><small>{new Date(message.sentAt).toLocaleString()} · {String(message.sender) === evidence.sellerId ? 'Seller' : 'Buyer'}</small><br />{message.body}</p>
          ))}
        </>
      ) : (
        <button type='button' onClick={load} disabled={loading}>{loading ? 'Loading…' : 'View restricted evidence'}</button>
      )}
      {error && <small role='alert'>{error}</small>}
    </div>
  )
}

const ReviewsTable = ({ reviews, onDecision }) => (
  <section className='glory-dashboard-panel'>
    <div className='glory-dashboard-panel-header'><FiMessageSquare /> Review moderation ({reviews.length})</div>
    {reviews.length === 0 ? <div className='glory-admin-empty'>No reviews match this view.</div> : (
      <div className='glory-table-wrap'><table className='glory-dashboard-table'>
        <thead><tr>{['Listing', 'Review', 'Interaction', 'Detection', 'Status', 'Actions'].map(header => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{reviews.map(review => (
          <tr key={review._id}>
            <td><div className='glory-dashboard-product-cell'>{review.listing?.image && <img src={review.listing.image} alt='' loading='lazy' width='48' height='48' />}<div><strong>{review.listing?.name || 'Removed listing'}</strong><span>{review.seller?.sellerProfile?.storeName || review.seller?.email || 'Unknown seller'}</span></div></div></td>
            <td><strong>{review.rating}/5 · {review.reviewerName}</strong><br /><span className='glory-dashboard-note'>{review.comment}</span></td>
            <td><span className='glory-status-chip'>{review.verifiedPurchase ? 'Verified purchase' : review.verifiedInteraction ? 'Verified interaction' : 'Community review'}</span><br /><small>{review.reviewer?.email || ''}</small></td>
            <td>{(review.riskSignals || []).length ? <div className='glory-review-signals'>{review.riskSignals.map(signal => <span key={signal}>{signal.replaceAll('_', ' ')}</span>)}</div> : <small>No automated signals</small>}{review.reportCount > 0 && <small className='glory-review-report-count'>{review.reportCount} member report{review.reportCount === 1 ? '' : 's'}</small>}</td>
            <td><span className='glory-status-chip'>{review.status}</span></td>
            <td><div className='glory-table-actions'>
              {review.status !== 'published' && <button type='button' className='success' onClick={() => onDecision(review._id, 'published', 'dismissed')} aria-label='Publish review'><FiCheckCircle /></button>}
              {review.status !== 'rejected' && <button type='button' className='warning' onClick={() => onDecision(review._id, 'rejected', 'actioned')} aria-label='Reject review'><FiXCircle /></button>}
              {review.status === 'published' && <button type='button' className='danger' onClick={() => onDecision(review._id, 'removed', 'actioned')} aria-label='Remove published review'><FiTrash2 /></button>}
            </div></td>
          </tr>
        ))}</tbody>
      </table></div>
    )}
  </section>
)

const PromotionsTable = ({ promotions, onDecision }) => (
  <section className='glory-dashboard-panel'>
    <div className='glory-dashboard-panel-header'><FiVideo /> Promotion review ({promotions.length})</div>
    {promotions.length === 0 ? <div className='glory-admin-empty'>No campaigns match this view.</div> : (
      <div className='glory-table-wrap'><table className='glory-dashboard-table glory-promotion-review-table'>
        <thead><tr>{['Creative', 'Campaign', 'Seller', 'Market', 'Status', 'Actions'].map(header => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{promotions.map(promotion => {
          const replacement = promotion.creativeReplacement
          const mediaUrl = replacement?.url || promotion.creativeMediaUrl
          const mediaType = replacement?.mediaType || promotion.creativeType
          return (
          <tr key={promotion._id}>
            <td>
              {mediaUrl
                ? mediaType === 'image'
                  ? <img src={mediaUrl} alt={replacement?.url ? 'Proposed replacement' : 'Campaign creative'} loading='lazy' />
                  : <video src={mediaUrl} muted controls playsInline preload='metadata' />
                : promotion.listing?.image && <img src={promotion.listing.image} alt='' loading='lazy' />}
            </td>
            <td><strong>{promotion.creativeHeadline || promotion.label}</strong><br /><span className='glory-dashboard-note'>{promotion.creativeCopy || promotion.listing?.name}</span><br /><small>{promotion.planCode.replaceAll('_', ' ')}</small><br /><small>{promotion.creativeSafetyDeclared ? 'Seller safety declaration received' : 'Safety declaration missing'}</small></td>
            <td>{promotion.seller?.sellerProfile?.brandName || promotion.seller?.sellerProfile?.storeName || promotion.seller?.name}<br /><small>{promotion.seller?.email}</small></td>
            <td><strong>{promotion.marketCode}</strong><br /><small>{promotion.currency}</small></td>
            <td><span className='glory-status-chip'>{promotion.creativeReviewStatus.replaceAll('_', ' ')}</span><br /><small>{promotion.status.replaceAll('_', ' ')}</small></td>
            <td><div className='glory-table-actions'>
              {replacement?.url && ['active', 'scheduled'].includes(promotion.status) && Date.parse(promotion.endsAt) > Date.now() && <>
                <button type='button' className='success' onClick={() => onDecision(promotion._id, 'approved', replacement.url)} aria-label='Approve replacement'><FiCheckCircle /></button>
                <button type='button' className='warning' onClick={() => onDecision(promotion._id, 'rejected', replacement.url)} aria-label='Reject replacement'><FiXCircle /></button>
              </>}
              {promotion.status === 'pending_review' && <button type='button' className='success' onClick={() => onDecision(promotion._id, 'approved')} aria-label='Approve campaign for payment'><FiCheckCircle /></button>}
              {promotion.status === 'pending_review' && <button type='button' className='warning' onClick={() => onDecision(promotion._id, 'rejected')} aria-label='Reject campaign before payment'><FiXCircle /></button>}
            </div></td>
          </tr>
          )
        })}</tbody>
      </table></div>
    )}
  </section>
)

const documentLabels = {
  business: 'Business evidence',
  address: 'Proof of address',
  tax: 'Tax registration',
  identity: 'Photo ID'
}

const formatAdminLabel = value => value.replaceAll('_', ' ').replace(/^./, character => character.toUpperCase())

const SellerDocuments = ({ account, documents, canReview, onOpen, onReview }) => {
  const [reviewing, setReviewing] = useState('')
  const pending = documents.filter(document => document.status === 'pending').length

  const review = async (document, status) => {
    setReviewing(document._id)
    try {
      await onReview(account, document, status)
    } finally {
      setReviewing('')
    }
  }

  return (
    <details className='glory-admin-evidence'>
      <summary>
        <FiFileText size={18} aria-hidden='true' />
        <strong>Verification documents</strong>
        <small>{documents.length} {documents.length === 1 ? 'file' : 'files'}{pending > 0 && ` · ${pending} pending`}</small>
        <FiChevronDown className='glory-admin-evidence-chevron' size={18} aria-hidden='true' />
      </summary>
      <ul className='glory-admin-documents' aria-label='Verification documents'>
        {documents.map(document => {
          const name = documentLabels[document.type] || formatAdminLabel(document.type)
          const state = document.status || 'pending'
          return (
            <li key={document._id} className='glory-admin-document-row' aria-busy={reviewing === document._id}>
              <button className='glory-admin-document-open' type='button'
                aria-label={`Open ${name} document`} onClick={() => onOpen(account._id, document._id)}>
                <span className='glory-admin-document-icon'><FiFileText size={18} aria-hidden='true' /></span>
                <span><strong>{name}</strong>{document.kind && <small>{formatAdminLabel(document.kind)}</small>}</span>
              </button>
              <span className='glory-admin-status' data-status={state}>{formatAdminLabel(state)}</span>
              <div className='glory-admin-document-actions'>
                {canReview && state === 'pending' && (
                  <button type='button' aria-label={`Approve ${name}`} disabled={Boolean(reviewing)} onClick={() => review(document, 'approved')}>
                    <FiCheckCircle aria-hidden='true' /> Approve
                  </button>
                )}
                {canReview && state !== 'rejected' && (
                  <button type='button' aria-label={`Reject ${name}`} disabled={Boolean(reviewing)} onClick={() => review(document, 'rejected')}>
                    <FiXCircle aria-hidden='true' /> Reject
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </details>
  )
}

const AccountsList = ({ users, orders, products, currentUserId, onDelete, onMakeSeller, onSellerStatus, onOpenDocument, onDocumentStatus }) => (
  <section className='glory-dashboard-panel glory-admin-accounts' aria-labelledby='admin-accounts-title'>
    <header className='glory-dashboard-panel-header'>
      <h2 id='admin-accounts-title'>Accounts</h2>
      <span>{users.length} {users.length === 1 ? 'account' : 'accounts'}</span>
    </header>
    {users.length === 0 && <p className='glory-admin-empty'>No accounts match this search.</p>}
    {users.map(account => {
      const { sellerProfile } = account
      const orderCount = orders.filter(order => order.buyer?._id === account._id).length
      const listingCount = products.filter(product => product.seller?._id === account._id).length
      const role = account.isAdmin ? 'Admin' : account.isSeller ? 'Seller' : 'Buyer'
      const status = account.isSeller ? sellerProfile?.verificationStatus || 'incomplete'
        : account.isEmailVerified === false ? 'email pending' : 'verified email'
      return (
        <article className='glory-admin-account' key={account._id} aria-label={account.name || account.email}>
          <div className='glory-admin-account-summary'>
            <div className='glory-admin-account-identity'>
              <span className='glory-admin-account-avatar' aria-hidden='true'>{(account.name || account.email || 'G').charAt(0).toUpperCase()}</span>
              <div>
                <h3>{account.name || 'Unnamed account'}</h3>
                <p>{account.email}</p>
              </div>
            </div>
            <div className='glory-admin-account-facts'>
              <span>{role}</span>
              <span>{orderCount} orders · {listingCount} listings</span>
              <span className='glory-admin-status' data-status={status}>{formatAdminLabel(status)}</span>
              {account.privacy?.deletionStatus === 'pending' && <span className='glory-privacy-request'>Deletion requested</span>}
            </div>
            {account._id !== currentUserId && (
              <div className='glory-admin-account-actions'>
                {!account.isSeller && <button type='button' onClick={() => onMakeSeller(account._id)} aria-label={`Make ${account.name} a seller`}><FiUserPlus aria-hidden='true' /> Make seller</button>}
                {account.isSeller && status !== 'verified' && <button type='button' onClick={() => onSellerStatus(account._id, 'verified')} aria-label={`Verify ${account.name}`}><FiCheckCircle aria-hidden='true' /> Verify seller</button>}
                {account.isSeller && status !== 'rejected' && <button type='button' onClick={() => onSellerStatus(account._id, 'rejected')} aria-label={`Reject ${account.name}`}><FiXCircle aria-hidden='true' /> Reject seller</button>}
                <button type='button' className='glory-admin-delete-account' onClick={() => onDelete(account._id)} aria-label={`Delete ${account.name}`}><FiTrash2 aria-hidden='true' /></button>
              </div>
            )}
          </div>
          {sellerProfile?.documents?.length > 0 && (
            <SellerDocuments account={account} documents={sellerProfile.documents} canReview={account._id !== currentUserId} onOpen={onOpenDocument} onReview={onDocumentStatus} />
          )}
        </article>
      )
    })}
  </section>
)

const AuditTable = ({ logs }) => (
  <section className='glory-dashboard-panel'>
    <div className='glory-dashboard-panel-header'><FiActivity /> Administrative audit trail ({logs.length})</div>
    <div className='glory-audit-list'>{logs.length ? logs.map(log => <article key={log._id}><FiActivity /><div><strong>{log.action.replaceAll('_', ' ')}</strong><p>{log.summary}</p><small>{log.actor?.name || 'System'} · {new Date(log.createdAt).toLocaleString('en-GB')} · {log.entityType} {log.entityId.slice(-8)}</small></div></article>) : <div className='glory-admin-empty'>No audit events match this search.</div>}</div>
  </section>
)

export default AdminDashboardPage
