import { Outlet } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'

export default function StoreLayout() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header />
      <main><Outlet /></main>
      <Footer />
    </div>
  )
}
