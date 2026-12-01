import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Minus, Plus, ShoppingBag, Truck } from 'lucide-react'
import api from '../services/api'
import { useCart } from '../contexts/CartContext'
import { useToast } from '../contexts/ToastContext'
import { Loading, Notice, Price } from '../components/common'

export default function ProductPage() {
  const { id } = useParams()
  const { addItem } = useCart()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    api.get(`/products/${id}`)
      .then(({ data }) => setProduct(data.productsById))
      .catch((requestError) => setError(requestError.response?.data?.message || 'This product could not be found.'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <Loading label="Finding the details…" />
  if (error || !product) return <section className="page-container py-14"><Notice>{error || 'Product not found'}</Notice><Link to="/shop" className="button-dark mt-6">Back to shop</Link></section>

  const addToBag = () => {
    addItem(product, quantity)
    showToast(`${quantity} × ${product.name} added to your bag`)
  }

  const buyNow = () => navigate('/checkout', {
    state: { buyNowItem: { product, quantity } }
  })

  return (
    <section className="page-container py-8 sm:py-12">
      <Link to="/shop" className="mb-8 inline-flex items-center gap-2 text-base font-bold text-muted hover:text-ink"><ArrowLeft size={18} /> Back to the shop</Link>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="product-detail-image"><img src={product.imageUrl} alt={product.name} /></div>
        <div className="flex flex-col justify-center py-4">
          <p className="eyebrow">{product.subcategory ? `${product.subcategory} · ${product.category}` : product.category}</p>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.04] tracking-[-0.055em] sm:text-5xl lg:text-6xl">{product.name}</h1>
          <Price value={product.price} className="mt-6 font-display text-3xl font-extrabold" />
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted">{product.description}</p>
          <p className="mt-5 text-base font-bold">{product.stock > 0 ? `${product.stock} in stock` : 'Currently out of stock'}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <div className="quantity-control">
              <button onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus size={17} /></button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity((value) => Math.min(product.stock, value + 1))} disabled={quantity >= product.stock} aria-label="Increase quantity"><Plus size={17} /></button>
            </div>
            <button onClick={addToBag} disabled={!product.stock} className="button-outline flex-1 sm:flex-none">
              <ShoppingBag size={18} /> Add to bag
            </button>
            <button onClick={buyNow} disabled={!product.stock} className="button-dark flex-1 sm:flex-none">
              Buy now
            </button>
          </div>
          <div className="mt-8 flex items-center gap-3 border-t border-line pt-6 text-base font-semibold text-muted"><Truck size={21} className="text-forest" /> Free delivery over ₹1,499</div>
        </div>
      </div>
    </section>
  )
}
