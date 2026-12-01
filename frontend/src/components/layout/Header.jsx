import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleUserRound, Leaf, Menu, Search, ShoppingBag, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useCart } from '../../contexts/CartContext'

export default function Header() {
  const { user, logout } = useAuth()
  const { count } = useCart()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()
      setLogoutError('')
    } catch {
      setLogoutError('Signed out on this device, but the server could not clear the session cookie. Please sign in again if needed.')
    } finally {
      setMenuOpen(false)
      navigate('/')
    }
  }

  const closeMenu = () => setMenuOpen(false)

  return (
    <>
      <div className="flex min-h-9 items-center justify-center bg-forest px-4 text-center text-xs font-bold tracking-[0.12em] text-white sm:text-sm">
        THOUGHTFUL FINDS. EVERYDAY GOOD.
        <span className="ml-2 hidden font-medium tracking-normal text-lime sm:inline">Free delivery on orders over ₹1,499</span>
      </div>
      <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/95 backdrop-blur-xl">
        <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link to="/" className="flex items-center gap-2 font-display text-[25px] font-extrabold tracking-[-0.06em]">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime text-forest">
              <Leaf size={21} strokeWidth={2.6} />
            </span>
            shopnest<span className="text-clay">.</span>
          </Link>
          <div className="hidden items-center gap-9 md:flex">
            <NavLink to="/" end className="nav-link">Discover</NavLink>
            <NavLink to="/shop" className="nav-link">Shop all</NavLink>
            {user && <NavLink to="/orders" className="nav-link">My orders</NavLink>}
            {user?.role === 'admin' && <NavLink to="/admin/dashboard" className="nav-link">Admin</NavLink>}
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <Link to="/shop" aria-label="Search products" className="icon-button"><Search size={20} /></Link>
            <CartButton count={count} />
            {user ? (
              <>
                <Link to="/account" className="button-outline gap-2 px-3"><CircleUserRound size={18} /> My account</Link>
                <button onClick={handleLogout} className="button-outline">Log out</button>
              </>
            ) : (
              <Link to="/login" className="button-dark ml-2">Sign in <span aria-hidden>→</span></Link>
            )}
          </div>
          <div className="flex items-center gap-2 md:hidden">
            <CartButton count={count} />
            <button className="icon-button" aria-label="Toggle navigation" onClick={() => setMenuOpen((open) => !open)}>
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </nav>
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-line bg-paper md:hidden"
            >
              <div className="flex flex-col gap-1 px-5 py-4">
                <Link onClick={closeMenu} className="mobile-link" to="/">Discover</Link>
                <Link onClick={closeMenu} className="mobile-link" to="/shop">Shop all</Link>
                {user && <Link onClick={closeMenu} className="mobile-link" to="/orders">My orders</Link>}
                {user && <Link onClick={closeMenu} className="mobile-link" to="/account">My account</Link>}
                {user?.role === 'admin' && <Link onClick={closeMenu} className="mobile-link" to="/admin/dashboard">Admin dashboard</Link>}
                {user ? (
                  <button className="mobile-link text-left" onClick={handleLogout}>Log out</button>
                ) : (
                  <Link onClick={closeMenu} className="mobile-link" to="/login">Sign in</Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      {logoutError && <p role="alert" className="bg-clay/10 px-4 py-3 text-center text-sm font-bold text-[#9b432b]">{logoutError}</p>}
    </>
  )
}

function CartButton({ count }) {
  return (
    <Link to="/cart" aria-label="Shopping bag" className="icon-button relative">
      <ShoppingBag size={20} />
      {count > 0 && <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-clay px-1 text-[10px] font-bold text-white">{count}</span>}
    </Link>
  )
}
