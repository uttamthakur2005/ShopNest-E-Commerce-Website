import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { useCart } from '../../contexts/CartContext'
import { useToast } from '../../contexts/ToastContext'
import { Price } from '../common'

export default function ProductCard({ product, index = 0 }) {
  const { addItem } = useCart()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const handleAdd = () => {
    addItem(product)
    showToast(`${product.name} added to your bag`)
  }

  const handleBuyNow = () => navigate('/checkout', {
    state: { buyNowItem: { product, quantity: 1 } }
  })

  return (
    <motion.article
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.06, 0.24) }}
      className="group"
    >
      <div className="product-image-wrap">
        <Link to={`/product/${product._id}`} className="block h-full w-full">
          <img src={product.imageUrl} alt={product.name} className="product-image" loading="lazy" />
        </Link>
        <div className="absolute bottom-4 left-3 right-3 grid grid-cols-2 gap-2 sm:left-4 sm:right-4">
          <button onClick={handleAdd} disabled={!product.stock} className="rounded-full bg-white px-2 py-3 text-xs font-extrabold shadow-soft transition hover:bg-lime disabled:opacity-70 sm:text-sm">
            {product.stock ? 'Add to bag +' : 'Sold out'}
          </button>
          <button onClick={handleBuyNow} disabled={!product.stock} className="rounded-full bg-ink px-2 py-3 text-xs font-extrabold text-white shadow-soft transition hover:bg-forest disabled:opacity-70 sm:text-sm">
            Buy now
          </button>
        </div>
        <button className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink shadow-sm transition hover:bg-lime" aria-label="Save product">
          <Heart size={18} />
        </button>
        {product.stock > 0 && product.stock < 5 && <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1.5 text-xs font-bold">Only {product.stock} left</span>}
      </div>
      <div className="flex items-start justify-between gap-3 pt-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{product.subcategory ? `${product.subcategory} · ${product.category}` : product.category}</p>
          <Link to={`/product/${product._id}`} className="mt-1 block truncate font-display text-lg font-bold tracking-tight hover:text-forest sm:text-xl">{product.name}</Link>
        </div>
        <Price value={product.price} className="shrink-0 pt-4 font-display text-lg font-extrabold" />
      </div>
    </motion.article>
  )
}
