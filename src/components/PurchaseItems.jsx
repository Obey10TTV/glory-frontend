import { useState } from 'react'
import { Link } from 'react-router'
import { FiMinus, FiPlus, FiTrash2 } from 'react-icons/fi'
import { formatCurrency, formatMinorCurrency } from '../utils/currency'
import { orderSubtotals } from '../utils/purchase'
import { getProductReferenceImage } from '../utils/productImage'
import ProductPhotoPlaceholder from './ProductPhotoPlaceholder'

const PurchasePhoto = ({ item }) => {
  const [failedImages, setFailedImages] = useState([])
  const reference = getProductReferenceImage(item)
  const image = [item.image, reference?.image].find(url => url && !failedImages.includes(url))
  const label = image === reference?.image && reference ? (reference.illustration ? 'AI illustration' : 'Reference photo') : item.imageLabel
  return (
    <div className='glory-order-image'>
      {image
        ? <img src={image} alt={label ? `${item.name}, ${label}` : item.name} onError={() => setFailedImages(current => [...current, image])} />
        : <ProductPhotoPlaceholder />}
    </div>
  )
}

export const PurchaseItems = ({ items, onQuantity, onRemove }) => (
  <ul className='glory-order-items' aria-label='Products'>
    {items.map(item => {
      const key = item.cartKey || item._id
      return (
        <li key={key} className='glory-order-item'>
          <Link to={`/products/${item._id}`} aria-label={`View ${item.name}`}><PurchasePhoto item={item} /></Link>
          <div className='glory-order-item-info'>
            {item.brand && <span>{item.brand}</span>}
            <Link to={`/products/${item._id}`}>{item.name}</Link>
            {item.variantName && <span>{item.variantName}</span>}
            {item.imageLabel && <span>{item.imageLabel}</span>}
          </div>
          {onQuantity ? (
            <div className='glory-order-item-controls'>
              <div className='glory-order-quantity'>
                <button type='button' aria-label={`Decrease quantity of ${item.name}`} disabled={item.quantity <= 1} onClick={() => onQuantity(key, item.quantity - 1)}><FiMinus /></button>
                <span aria-label='Quantity'>{item.quantity}</span>
                <button type='button' aria-label={`Increase quantity of ${item.name}`} disabled={item.quantity >= (item.countInStock ?? 99)} onClick={() => onQuantity(key, item.quantity + 1)}><FiPlus /></button>
              </div>
              <button type='button' aria-label={`Remove ${item.name} from cart`} onClick={() => onRemove(key)}><FiTrash2 /></button>
            </div>
          ) : <span>Qty {item.quantity}</span>}
          <strong>{formatCurrency(item.price * item.quantity, item.currency)}</strong>
        </li>
      )
    })}
  </ul>
)

export const PurchaseTotals = ({ items, children }) => (
  <section className='glory-order-totals' aria-label='Order summary'>
    <h2>Order summary</h2>
    {[...orderSubtotals(items)].map(([currency, amount]) => (
      <div key={currency}><span>Subtotal ({currency})</span><strong>{formatMinorCurrency(amount, currency)}</strong></div>
    ))}
    {children}
  </section>
)
