import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { FiCheckCircle, FiShoppingBag, FiX } from 'react-icons/fi'
import { useMarketplaceCart } from '../context/CartContext'

const CartNotice = () => {
  const { cartNotice, dismissCartNotice } = useMarketplaceCart()
  const { pathname } = useLocation()

  useEffect(() => {
    if (!cartNotice) return undefined
    const timer = window.setTimeout(dismissCartNotice, 5000)
    return () => window.clearTimeout(timer)
  }, [cartNotice, dismissCartNotice])

  const visible = cartNotice && pathname !== '/cart' && pathname !== '/checkout'
  return (
    <aside className={visible ? 'glory-cart-notice is-visible' : 'glory-cart-notice'}>
      <div role='status' aria-atomic='true'>
        {visible && (
          <>
            {cartNotice.added ? <FiCheckCircle size={20} aria-hidden='true' /> : <FiShoppingBag size={20} aria-hidden='true' />}
            <div><strong>{cartNotice.text}</strong><span>{cartNotice.product.name}</span></div>
          </>
        )}
      </div>
      {visible && (
        <>
          <Link to='/cart' onClick={dismissCartNotice}>View cart</Link>
          <button type='button' aria-label='Dismiss cart notification' onClick={dismissCartNotice}><FiX size={18} /></button>
        </>
      )}
    </aside>
  )
}

export default CartNotice
