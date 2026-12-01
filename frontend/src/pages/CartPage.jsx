import { Link } from 'react-router-dom'
import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react'
import { useCart } from '../contexts/CartContext'
import { EmptyState, PageIntro, Price } from '../components/common'

export default function CartPage() {
  const { items, subtotal, setQuantity, removeItem } = useCart()

  if (!items.length) {
    return (
      <section className="page-container py-12 sm:py-16">
        <PageIntro label="Your bag" title="A little room for good things." />
        <EmptyState
          title="Your bag is taking a breather"
          description="Find something useful, lovely, or just a little bit you."
          action={<Link to="/shop" className="button-dark mt-6">Explore the shop <ArrowRight size={17} /></Link>}
        />
      </section>
    )
  }

  return (
    <section className="page-container py-12 sm:py-16">
      <PageIntro label="Your bag" title="Good picks." description={`${items.length} ${items.length === 1 ? 'kind' : 'kinds'} of good things, ready when you are.`} />
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="divide-y divide-line border-y border-line">
          {items.map(({ product, quantity }) => (
            <article key={product._id} className="flex gap-4 py-5 sm:gap-6">
              <Link to={`/product/${product._id}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#e8e8df] sm:h-36 sm:w-32">
                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col justify-between sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.15em] text-muted">{product.category}</p>
                  <Link to={`/product/${product._id}`} className="mt-1 block font-display text-lg font-extrabold sm:text-xl">{product.name}</Link>
                  <Price value={product.price} className="mt-2 block text-base font-bold" />
                </div>
                <div className="mt-4 flex items-center justify-between gap-5 sm:mt-0">
                  <div className="quantity-control">
                    <button onClick={() => setQuantity(product._id, quantity - 1)} aria-label="Decrease quantity"><Minus size={15} /></button>
                    <span>{quantity}</span>
                    <button onClick={() => setQuantity(product._id, quantity + 1)} disabled={quantity >= product.stock} aria-label="Increase quantity"><Plus size={15} /></button>
                  </div>
                  <Price value={product.price * quantity} className="font-display text-lg font-extrabold" />
                  <button onClick={() => removeItem(product._id)} aria-label={`Remove ${product.name}`} className="text-muted transition hover:text-clay"><Trash2 size={19} /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <aside className="h-fit rounded-3xl bg-white p-6 shadow-soft sm:p-7">
          <p className="eyebrow">The numbers</p>
          <div className="mt-6 flex justify-between text-base font-semibold"><span>Subtotal</span><Price value={subtotal} /></div>
          <div className="mt-4 flex justify-between text-base font-semibold text-muted"><span>Shipping</span><span>{subtotal >= 1499 ? 'On us' : 'Calculated at checkout'}</span></div>
          <div className="my-6 border-t border-line" />
          <div className="flex justify-between font-display text-xl font-extrabold"><span>Total</span><Price value={subtotal} /></div>
          <Link to="/checkout" className="button-dark mt-7 w-full">Continue to checkout <ArrowRight size={18} /></Link>
          <Link to="/shop" className="mt-5 block text-center text-sm font-bold text-muted hover:text-ink">Keep browsing</Link>
        </aside>
      </div>
    </section>
  )
}
