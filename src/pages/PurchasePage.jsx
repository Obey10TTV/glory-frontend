import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getProduct } from '../api'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { PurchaseItems, PurchaseTotals } from '../components/PurchaseItems'
import { useCart } from '../context/CartContext'
import { productCartItem } from '../utils/purchase'

const BuyNow = ({ id, requestedVariant }) => {
  const [result, setResult] = useState({ loading: true })
  const [variantId, setVariantId] = useState(requestedVariant || '')

  useEffect(() => {
    let cancelled = false
    getProduct(encodeURIComponent(id))
      .then(({ data }) => { if (!cancelled) setResult({ product: data }) })
      .catch(() => { if (!cancelled) setResult({ loading: false }) })
    return () => { cancelled = true }
  }, [id])

  if (result.loading) return <p role='status'>Loading product…</p>
  if (!result.product?._id) return <p role='alert'>We couldn’t load this product. Return to the catalogue and try again.</p>

  const { product } = result
  const variants = product.variants || []
  const variant = variants.find(option => option._id === variantId)
  const selectionRequired = variants.length > 0 && !variant
  const stock = variant?.countInStock ?? product.countInStock

  return (
    <>
      {variants.length > 0 && (
        <label className='glory-order-option'>
          Product option
          <select value={variant?._id || ''} onChange={event => setVariantId(event.target.value)}>
            <option value='' disabled>Choose an option</option>
            {variants.map(option => (
              <option key={option._id} value={option._id} disabled={!(option.countInStock > 0)}>
                {option.name}{option.countInStock > 0 ? '' : ' (out of stock)'}
              </option>
            ))}
          </select>
        </label>
      )}
      {selectionRequired ? <p>Select a product option to see your order summary.</p> : (
        <OrderReview items={[productCartItem(product, variant)]} outOfStock={!(stock > 0)} />
      )}
    </>
  )
}

const OrderReview = ({ items, outOfStock }) => (
  <div className='glory-order-layout'>
    <PurchaseItems items={items} />
    <PurchaseTotals items={items}>
      {outOfStock && <p>This product is out of stock.</p>}
      <p className='glory-order-unavailable'>Online payments are currently unavailable.</p>
    </PurchaseTotals>
  </div>
)

const PurchasePage = () => {
  const [params] = useSearchParams()
  const id = params.get('product')
  const variant = params.get('variant')
  const { cartItems } = useCart()

  return (
    <div className='glory-page'>
      <Navbar />
      <main className='glory-order-page'>
        <Link className='glory-order-back' to={id ? '/products' : '/cart'}>{id ? 'Continue shopping' : 'Back to cart'}</Link>
        <h1>Checkout</h1>
        {id
          ? <BuyNow key={params.toString()} id={id} requestedVariant={variant} />
          : cartItems.length > 0
            ? <OrderReview items={cartItems} />
            : <p>Your cart is empty. <Link to='/products'>Browse products</Link></p>}
      </main>
      <Footer />
    </div>
  )
}

export default PurchasePage
