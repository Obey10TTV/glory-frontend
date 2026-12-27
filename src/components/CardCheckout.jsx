import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { checkoutNigeria, createOrder, getCheckoutOptions, initializeStripePayment } from '../api'
import { useUser } from '../context/UserContext'
import { formatCurrency } from '../utils/currency'
import './NigeriaCheckout.css'

const fields = [
  ['fullName', 'Full name', 'name'],
  ['address', 'Street address', 'street-address'],
  ['city', 'City or town', 'address-level2'],
  ['state', 'State', 'address-level1'],
  ['postalCode', 'Postal code', 'postal-code'],
  ['phone', 'Phone number', 'tel']
]

export default function CardCheckout({ items, market }) {
  const nigeria = market.code === 'NG'
  const provider = nigeria ? 'Paystack' : 'Stripe'
  const { user } = useUser()
  const [quote, setQuote] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const key = useRef(null)
  if (!key.current) {
    key.current = crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)),
      byte => byte.toString(16).padStart(2, '0')).join('')
  }
  const basket = JSON.stringify(items.map(item => ({
    product: item._id, quantity: item.quantity, variantId: item.variantId
  })))

  useEffect(() => {
    if (!user) return
    let active = true
    setQuote(null)
    setError('')
    getCheckoutOptions({ marketCode: market.code, shippingAddress: { country: market.name }, orderItems: JSON.parse(basket) })
      .then(({ data }) => {
        if (!active) return
        if (data.currency !== market.currency || !data.compatibleMethods?.includes('card')) {
          setError('Card checkout is unavailable for this basket. Check the seller and country.')
          return
        }
        setQuote(data)
      })
      .catch(err => {
        if (active) setError(err.response?.data?.message || 'Glory could not check this basket. Try again shortly.')
      })
    return () => { active = false }
  }, [basket, user, market])

  const pay = async event => {
    event.preventDefault()
    if (busy || !quote) return
    setBusy(true)
    setError('')
    try {
      const shippingAddress = Object.fromEntries(new FormData(event.currentTarget))
      const order = {
        marketCode: market.code, paymentMethod: provider, orderItems: JSON.parse(basket),
        shippingAddress: { ...shippingAddress, country: market.name }, totalPrice: quote.totalPrice
      }
      const { data } = nigeria ? await checkoutNigeria(order, key.current) : await createOrder(order, key.current)
      const payment = nigeria ? data : (await initializeStripePayment({ orderId: data._id })).data
      window.location.assign(payment.url)
    } catch (err) {
      setError(err.response?.data?.message || 'Check My Orders before trying to pay again.')
      setBusy(false)
    }
  }

  if (!user) return <Link className='glory-order-primary' to='/login'>Sign in to check out</Link>
  return (
    <form className='glory-ng-checkout' onSubmit={pay}>
      {error && <p role='alert'>{error}</p>}
      {!quote && !error && <p role='status'>Checking prices and stock…</p>}
      {quote && <>
        <p>Delivery within {market.name} {nigeria ? 'is included' : 'costs ' + formatCurrency(quote.shippingPrice, market.currency)}. Track your order in My Orders.</p>
        {fields.map(([name, label, autoComplete]) => (
          <label key={name}>{label}
            <input required name={name} autoComplete={autoComplete} type={name === 'phone' ? 'tel' : 'text'}
              maxLength={name === 'postalCode' ? 16 : 120} />
          </label>
        ))}
        <button className='glory-order-primary' disabled={busy}>
          {busy ? 'Opening ' + provider + '…' : 'Pay ' + formatCurrency(quote.totalPrice, market.currency) + ' with ' + provider}
        </button>
      </>}
      {error && <Link to='/account'>Check My Orders</Link>}
    </form>
  )
}
