import { Link, Navigate, useSearchParams } from 'react-router'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { PurchaseItems, PurchaseTotals } from '../components/PurchaseItems'
import { useMarketplaceCart } from '../context/CartContext'

const PurchasePage = () => {
  const [params] = useSearchParams()
  const { cartItems } = useMarketplaceCart()

  if (params.has('product')) return <Navigate to='/cart' replace />

  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-order-page'>
        <Link className='glory-order-back' to='/cart'>Back to cart</Link>
        <h1>Checkout</h1>
        {cartItems.length > 0 ? (
          <div className='glory-order-layout'>
            <PurchaseItems items={cartItems} />
            <PurchaseTotals items={cartItems}>
              <p className='glory-order-unavailable'>Online payments are currently unavailable.</p>
            </PurchaseTotals>
          </div>
        ) : <p>Your cart is empty. <Link to='/products'>Browse products</Link></p>}
      </main>
      <Footer />
    </div>
  )
}

export default PurchasePage
