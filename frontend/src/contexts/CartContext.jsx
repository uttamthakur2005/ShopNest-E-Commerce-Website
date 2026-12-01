import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('shopnest_cart')) || []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('shopnest_cart', JSON.stringify(items))
  }, [items])

  const addItem = (product, quantity = 1) => {
    if (product.stock < 1) return

    setItems((current) => {
      const existing = current.find((item) => item.product._id === product._id)
      if (existing) {
        return current.map((item) => item.product._id === product._id
          ? { ...item, quantity: Math.min(item.quantity + quantity, product.stock) }
          : item)
      }
      return [...current, { product, quantity: Math.min(quantity, product.stock) }]
    })
  }

  const setQuantity = (productId, quantity) => {
    setItems((current) => current.map((item) => item.product._id === productId
      ? { ...item, quantity: Math.min(Math.max(1, quantity), item.product.stock) }
      : item))
  }

  const removeItem = (productId) => {
    setItems((current) => current.filter((item) => item.product._id !== productId))
  }

  const clearCart = () => setItems([])
  const count = items.reduce((total, item) => total + item.quantity, 0)
  const subtotal = items.reduce((total, item) => total + item.product.price * item.quantity, 0)
  const value = useMemo(
    () => ({ items, count, subtotal, addItem, setQuantity, removeItem, clearCart }),
    [items, count, subtotal]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  return useContext(CartContext)
}
