import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { getOrder, verifyStripePayment } from '../api'
import { useCart } from '../context/CartContext'
import { useUser } from '../context/UserContext'
import { formatCurrency } from '../utils/currency'

function StatusPage({ title, children }) {
  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-status-page'>
        <h1>{title}</h1>
        {children}
      </main>
      <Footer />
    </div>
  )
}

export function NotFoundPage() {
  return <StatusPage title='Page not found'>
    <p>This page may have moved.</p>
    <Link to='/products' className='glory-btn'>Browse beauty products</Link>
    <Link to='/'>Back to Glory home</Link>
  </StatusPage>
}

export function WelcomePage() {
  return <StatusPage title='Welcome to Glory'>
    <p>Thank you for joining. Your account is ready.</p>
    <Link to='/products' className='glory-btn'>Shop the catalogue</Link>
    <Link to='/account'>Go to your account</Link>
  </StatusPage>
}

export function PaymentReturnPage() {
  const [params] = useSearchParams()
  const session = params.get('session_id')
  const valid = params.get('provider') === 'stripe' && /^cs_[a-zA-Z0-9_]{8,240}$/.test(session || '')
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!valid) return undefined
    const controller = new AbortController()
    verifyStripePayment(session, controller.signal)
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ session, orderId: data.paymentStatus === 'paid' ? data.orderId : null })
      })
      .catch(() => { if (!controller.signal.aborted) setResult({ session, orderId: null }) })
    return () => controller.abort()
  }, [session, valid])

  const current = result?.session === session ? result : null
  if (valid && current?.orderId) return <Navigate to={`/order-confirmation?order=${encodeURIComponent(current.orderId)}`} replace />

  return <StatusPage title='Payment status'>
    {valid && !current
      ? <p role='status'>Checking your payment…</p>
      : <p>We couldn’t confirm a paid order. Check your account or contact Glory support if you were charged.</p>}
    <Link to='/account' className='glory-btn'>View your orders</Link>
  </StatusPage>
}

export function OrderConfirmationPage() {
  const [params] = useSearchParams()
  const { user } = useUser()
  const orderId = params.get('order')
  const valid = /^[a-f0-9]{24}$/i.test(orderId || '')
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!valid) return undefined
    const controller = new AbortController()
    getOrder(orderId, controller.signal)
      .then(({ data }) => {
        const buyer = data.buyer?._id || data.buyer
        if (!controller.signal.aborted) setResult({
          orderId, order: data.isPaid === true && String(buyer) === String(user._id) ? data : null
        })
      })
      .catch(() => { if (!controller.signal.aborted) setResult({ orderId, order: null }) })
    return () => controller.abort()
  }, [orderId, valid, user._id])

  const current = result?.orderId === orderId ? result : null
  const order = current?.order
  const { removePurchased } = useCart()
  useEffect(() => {
    if (!order?.isPaid) return
    const key = 'glory-paid-' + order._id
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    removePurchased(order)
  }, [order, removePurchased])
  return <StatusPage title={order ? 'Thank you for your order' : 'Order confirmation'}>
    {valid && !current && <p role='status'>Checking payment confirmation…</p>}
    {(!valid || (current && !order)) && <p>There is no confirmed payment to show for this order.</p>}
    {order && (
      <>
        <p>Your payment has been confirmed.</p>
        <p>Order {order._id.slice(-8).toUpperCase()} · {formatCurrency(order.totalPrice, order.currency)}</p>
      </>
    )}
    <Link to='/account' className='glory-btn'>View your orders</Link>
  </StatusPage>
}
