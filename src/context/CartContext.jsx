import { createContext, useState, useContext, useRef, useCallback } from 'react'

import { useMarket } from './MarketContext'

const CartContext = createContext()

const readCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('gloryCart') || '[]')
    return Array.isArray(saved) ? saved.filter(item => item?._id && Number.isInteger(item.quantity) && item.quantity > 0) : []
  } catch {
    return []
  }
}

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(readCart)
  const currentCart = useRef(cartItems)
  const [cartNotice, setCartNotice] = useState(null)
  const dismissCartNotice = useCallback(() => setCartNotice(null), [])

  const saveCart = (items) => {
    currentCart.current = items
    setCartItems(items)
    try {
      localStorage.setItem('gloryCart', JSON.stringify(items))
    } catch {
      // The cart still works in this session when browser storage is unavailable.
    }
  }

  const addToCart = (product) => {
    const cartKey = product.cartKey || `${product._id}:${product.variantId || 'default'}`
    const items = currentCart.current
    const existing = items.find(item => (item.cartKey || `${item._id}:${item.variantId || 'default'}`) === cartKey)
    const existingQuantity = existing?.quantity || 0
    const limit = product.countInStock ?? 99
    const quantity = Math.min(limit, existingQuantity + (product.quantity || 1))
    if (quantity <= existingQuantity) {
      setCartNotice({ text: limit <= 0 ? 'This item is out of stock.' : 'All available stock is already in your cart.', product, added: false })
      return
    }

    const line = { ...product, cartKey, quantity }
    saveCart(existing ? items.map(item => item === existing ? line : item) : [...items, line])
    setCartNotice({ text: 'Added to cart', product, added: true })
  }

  const removeFromCart = (key) => {
    saveCart(currentCart.current.filter(item => (item.cartKey || item._id) !== key))
  }

  const updateQuantity = (key, quantity) => {
    saveCart(currentCart.current.map(item => (item.cartKey || item._id) === key
      ? { ...item, quantity: Math.max(1, Math.min(quantity, item.countInStock ?? 99)) }
      : item))
  }

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const totalPrice = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return (
    <CartContext.Provider value={{
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart: () => saveCart([]),
      removePurchased: order => saveCart(currentCart.current.flatMap(item => {
        const purchased = order.orderItems.find(line => line.product === item._id && (line.variantId || '') === (item.variantId || ''))
        if (!purchased || item.marketCode !== order.marketCode) return [item]
        return item.quantity > purchased.quantity ? [{ ...item, quantity: item.quantity - purchased.quantity }] : []
      })),
      totalItems,
      totalPrice,
      cartNotice,
      dismissCartNotice,
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)

export const useMarketplaceCart = () => {
  const cart = useCart()
  const { market } = useMarket()
  const nigeria = market.code === 'NG'

  const isNigerianItem = item => item.currency === 'NGN' && (!item.marketCode || item.marketCode === 'NG')
  const visible = item => nigeria ? isNigerianItem(item) : (!item.marketCode || item.marketCode === market.code) && (!item.currency || item.currency === market.currency)
  const cartItems = cart.cartItems.filter(visible)
  return {
    ...cart,
    cartItems,
    totalPrice: cartItems.reduce((total, item) => total + item.quantity * item.price, 0),
    totalItems: cartItems.reduce((total, item) => total + item.quantity, 0),
    cartNotice: cart.cartNotice && visible(cart.cartNotice.product) ? cart.cartNotice : null,
  }
}
