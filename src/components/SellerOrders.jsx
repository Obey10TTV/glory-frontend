import { Link } from 'react-router'
import { useEffect, useState } from 'react'
import { getSellerOrders, updateSellerOrderStatus } from '../api'
import { formatCurrency } from '../utils/currency'

export default function SellerOrders({ marketCode }) {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    getSellerOrders().then(({ data }) => {
      if (active) setOrders(data.filter(order => order.marketCode === marketCode && order.isPaid))
    }).catch(() => { if (active) setError('Orders could not load. Refresh to try again.') })
    return () => { active = false }
  }, [marketCode])

  const dispatch = async (event, order, item) => {
    event.preventDefault()
    const trackingNumber = new FormData(event.currentTarget).get('tracking').trim()
    setBusy(true)
    setError('')
    try {
      const { data } = await updateSellerOrderStatus(order._id, { itemId: item._id, trackingNumber, status: 'Shipped' })
      setOrders(current => current.map(entry => entry._id === data._id ? data : entry))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save dispatch. Check the order before retrying.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section id='seller-orders' className='glory-dashboard-panel'>
      <h2>Orders</h2>
      {error && <p role='alert'>{error}</p>}
      {!orders && !error && <p role='status'>Loading orders…</p>}
      {orders?.length === 0 && <p>Paid orders will appear here.</p>}
      {orders?.map(order => {
        const address = order.shippingAddress
        const canShip = ['Processing', 'Shipped'].includes(order.status) && order.refundStatus === 'None'
        return (
          <article key={order._id} className='glory-nigeria-order'>
            <Link to="/contact">Contact Glory support about this order</Link>
            <h3>Order {order._id.slice(-8)} · {order.status}</h3>
            <p>{formatCurrency(order.totalPrice, order.currency)} · Paid through {order.paymentMethod}</p>
            {canShip && <p>{address.fullName} · {address.address}, {address.city}, {address.state} {address.postalCode}</p>}
            {order.orderItems.map(item => (
              <div key={item._id}>
                <p>{item.name} × {item.quantity} · {item.fulfillmentStatus} {item.trackingNumber}</p>
                {canShip && item.fulfillmentStatus === 'Processing' && (
                  <form onSubmit={event => dispatch(event, order, item)}>
                    <label>Tracking number<input className='glory-input' name='tracking' minLength={3} maxLength={64} pattern="[a-zA-Z0-9-]{3,64}" title="Use letters, digits or hyphens" required /></label>
                    <button className='glory-btn' disabled={busy}>Mark as shipped</button>
                  </form>
                )}
              </div>
            ))}
            {order.status === 'Shipped' && <p>The buyer confirms delivery in My Orders.</p>}
          </article>
        )
      })}
    </section>
  )
}
