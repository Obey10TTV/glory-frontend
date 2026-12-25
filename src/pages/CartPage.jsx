import { Link } from 'react-router'
import { useMarket } from '../context/MarketContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { PurchaseItems, PurchaseTotals } from '../components/PurchaseItems'
import { useMarketplaceCart } from '../context/CartContext'

const CartPage = () => {
  const { market, checkoutEnabled } = useMarket()
  const { cartItems, removeFromCart, updateQuantity, totalItems } = useMarketplaceCart()

  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-order-page'>
        <Link className='glory-order-back' to='/products'>Continue shopping</Link>
        <h1>Your cart</h1>
        {totalItems === 0 ? <p>Your cart is empty.</p> : (
          <div className='glory-order-layout'>
            <PurchaseItems items={cartItems} onQuantity={updateQuantity} onRemove={removeFromCart} />
            <PurchaseTotals items={cartItems}>
              {!checkoutEnabled ? <p>Checkout is currently unavailable in {market.name}.</p> : <Link className='glory-order-primary' to='/checkout'>Go to checkout</Link>}
            </PurchaseTotals>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}

export default CartPage
