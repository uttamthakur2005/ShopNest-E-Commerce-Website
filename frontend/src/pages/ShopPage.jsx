import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import api from '../services/api'
import { ProductGrid } from '../components/catalog'
import { Loading, Notice, PageIntro } from '../components/common'

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Everything')
  const [subcategory, setSubcategory] = useState('Everything')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/products')
      .then(({ data }) => setProducts(data.products || []))
      .catch(() => setError('Products could not be loaded. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    setCategory(searchParams.get('category') || 'Everything')
    setSubcategory(searchParams.get('subcategory') || 'Everything')
  }, [searchParams])

  const categories = useMemo(() => ['Everything', ...new Set(products.map((product) => product.category).filter(Boolean))], [products])
  const subcategories = useMemo(() => category === 'Everything'
    ? []
    : [...new Set(products
      .filter((product) => product.category === category)
      .map((product) => product.subcategory)
      .filter(Boolean))], [products, category])
  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === 'Everything' || product.category === category
    const matchesSubcategory = subcategory === 'Everything' || product.subcategory === subcategory
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || `${product.name} ${product.description} ${product.category} ${product.subcategory || ''}`.toLowerCase().includes(query)
    return matchesCategory && matchesSubcategory && matchesSearch
  }), [products, category, subcategory, search])

  const selectCategory = (value) => {
    setCategory(value)
    setSubcategory('Everything')
    const nextParams = new URLSearchParams(searchParams)
    if (value === 'Everything') nextParams.delete('category')
    else nextParams.set('category', value)
    nextParams.delete('subcategory')
    setSearchParams(nextParams)
  }

  const selectSubcategory = (value) => {
    setSubcategory(value)
    const nextParams = new URLSearchParams(searchParams)
    if (value === 'Everything') nextParams.delete('subcategory')
    else nextParams.set('subcategory', value)
    setSearchParams(nextParams)
  }

  return (
    <section className="page-container py-12 sm:py-16">
      <PageIntro label="The good stuff" title="Shop the edit" description="Useful little upgrades, considered classics, and new favourites for every day." />
      <div className="mb-9 flex flex-col gap-5 border-y border-line py-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <SlidersHorizontal size={19} className="mr-2 shrink-0 text-muted" />
          {categories.map((item) => (
            <button key={item} onClick={() => selectCategory(item)} className={`category-chip ${category === item ? 'category-chip-active' : ''}`}>{item}</button>
          ))}
        </div>
        {subcategories.length > 0 && (
          <div className="mb-7 flex flex-wrap gap-2">
            {['Everything', ...subcategories].map((item) => (
              <button key={item} onClick={() => selectSubcategory(item)} className={`rounded-full px-4 py-2 text-sm font-bold transition ${subcategory === item ? 'bg-lime text-ink' : 'bg-white text-muted hover:bg-[#e9eee6] hover:text-ink'}`}>
                {item}
              </button>
            ))}
          </div>
        )}
        <label className="search-field w-full lg:max-w-[330px]">
          <Search size={19} className="shrink-0 text-muted" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find your next favourite" aria-label="Search products" />
        </label>
      </div>
      {error && <Notice>{error}</Notice>}
      {loading ? <Loading /> : (
        <>
          <p className="mb-5 text-sm font-semibold text-muted">{visibleProducts.length} {visibleProducts.length === 1 ? 'good find' : 'good finds'}</p>
          <ProductGrid products={visibleProducts} emptyTitle="No matches this time" emptyDescription="Try a different search or category." />
        </>
      )}
    </section>
  )
}
