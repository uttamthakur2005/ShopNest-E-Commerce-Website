import { Link } from 'react-router-dom'
import { PackageCheck } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-[#eeeee7]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Link to="/" className="font-display text-2xl font-extrabold tracking-[-0.06em]">shopnest<span className="text-clay">.</span></Link>
          <p className="mt-3 max-w-sm text-base leading-7 text-muted">Good things for the everyday. Carefully picked, made to last, and a little more joyful.</p>
        </div>
        <div>
          <p className="eyebrow">Explore</p>
          <div className="mt-4 flex flex-col gap-3 text-base font-semibold">
            <Link to="/shop" className="hover:text-forest">All products</Link>
            <Link to="/orders" className="hover:text-forest">Your orders</Link>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl bg-white/70 p-5">
          <PackageCheck className="mt-1 shrink-0 text-forest" size={23} />
          <div><p className="font-display text-lg font-bold">Made for real life</p><p className="mt-1 text-sm leading-6 text-muted">Secure checkout and friendly support, every step of the way.</p></div>
        </div>
      </div>
      <div className="border-t border-line px-5 py-4 text-center text-sm font-medium text-muted">© {new Date().getFullYear()} ShopNest. Find your everyday.</div>
    </footer>
  )
}
