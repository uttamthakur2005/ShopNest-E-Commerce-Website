import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Leaf, ShieldCheck, Truck } from 'lucide-react'
import api from '../services/api'
import { ProductGrid } from '../components/catalog'
import { Loading, Notice } from '../components/common'

const collections = [
  { title: "Men's style", detail: 'Easy layers and everyday essentials', category: 'Clothing', subcategory: "Men's", image: 'photo-1521572163474-6864f9cf17ab' },
  { title: "Women's style", detail: 'Comfortable pieces with a little polish', category: 'Clothing', subcategory: "Women's", image: 'photo-1490481651871-ab68de25d43d' },
  { title: "Kids' picks", detail: 'Ready for play, school, and everywhere', category: 'Clothing', subcategory: "Kids'", image: 'photo-1519238263530-99bdd11df2ea' },
  { title: 'Everyday electronics', detail: 'Mobiles, laptops, TVs, and more', category: 'Electronics', image: 'photo-1496181133206-80ce9b88a853' },
  { title: 'Home & living', detail: 'Thoughtful upgrades for your space', category: 'Home & Living', image: 'photo-1555041469-a586c61ea9bc' },
  { title: 'Bags & accessories', detail: 'Useful favourites, ready to go', category: 'Accessories', image: 'photo-1548036328-c9fa89d128fa' }
]

export default function HomePage() {
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const featuredProducts = useMemo(() => {
    const featuredSections = ['Clothing', 'Electronics', 'Home & Living', 'Accessories']
    const featured = featuredSections
      .map((category) => products.find((product) => product.category === category))
      .filter(Boolean)
    return featured.length === featuredSections.length ? featured : products.slice(0, 4)
  }, [products])

  useEffect(() => {
    api.get('/products')
      .then(({ data }) => setProducts(data.products || []))
      .catch(() => setError('We couldn’t load products right now. Please try again in a moment.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <section className="hero-section">
        <div className="hero-grain" />
        <div className="page-container relative z-10 grid min-h-[620px] items-center gap-8 py-16 lg:grid-cols-[1.05fr_.95fr] lg:py-20">
          <motion.div initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-bold tracking-wide text-lime"><Leaf size={16} /> THE GOOD STUFF, GATHERED</p>
            <h1 className="mt-7 max-w-3xl font-display text-5xl font-extrabold leading-[0.99] tracking-[-0.065em] text-white sm:text-6xl md:text-7xl xl:text-[82px]">
              Everyday things.<br /><span className="text-lime">A little more</span><br />extraordinary.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-white/75 sm:text-xl">A thoughtful edit of useful, lovely things made to bring a little joy to the everyday.</p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link to="/shop" className="button-lime">Explore the collection <ArrowRight size={18} /></Link>
              <Link to="/shop" className="inline-flex items-center gap-2 px-3 py-3 text-base font-bold text-white transition hover:text-lime">See what’s new <ArrowUpRight size={17} /></Link>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-4 text-sm font-semibold text-white/75">
              <span className="inline-flex items-center gap-2"><Truck size={18} className="text-lime" /> Thoughtful delivery</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck size={18} className="text-lime" /> Secure checkout</span>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.94, rotate: 2 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="hero-art relative mx-auto h-[360px] w-full max-w-[540px] sm:h-[440px]"
          >
            <div className="hero-photo">
              <img src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1200&q=85" alt="Beautifully arranged everyday home objects" />
            </div>
            <div className="hero-sticker"><span>GOOD<br />THINGS</span><span className="text-3xl">✳</span></div>
            <div className="hero-note"><span className="text-xs font-bold uppercase tracking-[.16em] text-muted">The ShopNest edit</span><strong>Made for your<br />kind of everyday.</strong></div>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-3 bg-lime" />
      </section>

      <section className="page-container py-20 sm:py-24">
        <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="eyebrow">A few good picks</p><h2 className="section-title mt-3">Little things. Big <span className="text-forest">good energy.</span></h2></div>
          <Link to="/shop" className="inline-flex items-center gap-2 text-base font-extrabold transition hover:gap-3">View all products <ArrowRight size={18} /></Link>
        </div>
        {error && <Notice>{error}</Notice>}
        {loading ? <Loading /> : <ProductGrid products={featuredProducts} />}
      </section>

      <section className="page-container pb-20">
        <div className="mb-8">
          <p className="eyebrow">Find your corner</p>
          <h2 className="section-title mt-3">Shop by <span className="text-forest">section.</span></h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => {
            const query = new URLSearchParams({ category: collection.category })
            if (collection.subcategory) query.set('subcategory', collection.subcategory)
            return (
              <Link
                key={collection.title}
                to={`/shop?${query.toString()}`}
                className="group relative min-h-[250px] overflow-hidden rounded-3xl bg-ink"
              >
                <img
                  src={`https://images.unsplash.com/${collection.image}?auto=format&fit=crop&w=900&q=80`}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover opacity-75 transition duration-700 group-hover:scale-105 group-hover:opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
                  <div>
                    <h3 className="font-display text-2xl font-extrabold text-white sm:text-3xl">{collection.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-white/75">{collection.detail}</p>
                  </div>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-lime text-ink transition group-hover:translate-x-1"><ArrowRight size={19} /></span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="page-container pb-20">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="story-banner">
          <div className="max-w-2xl">
            <p className="eyebrow text-lime">A little more intentional</p>
            <h2 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-[-0.05em] text-white sm:text-5xl">Buy less ordinary.<br />Keep what you love.</h2>
            <p className="mt-5 max-w-xl text-lg leading-8 text-white/70">We look for pieces that feel good to use, easy to live with, and worth keeping around.</p>
            <Link to="/shop" className="button-lime mt-8">Find your next favourite <ArrowRight size={18} /></Link>
          </div>
          <div className="story-orbit" aria-hidden><span>GOOD</span><span>BY</span><span>DESIGN</span><i>✳</i></div>
        </motion.div>
      </section>
    </>
  )
}
