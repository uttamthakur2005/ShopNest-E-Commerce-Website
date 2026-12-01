import ProductCard from './ProductCard'
import { EmptyState } from '../common'
import { Link } from 'react-router-dom'

export default function ProductGrid({ products, emptyTitle = 'Nothing here yet', emptyDescription = 'Check back soon for new finds.' }) {
  if (!products.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={<Link to="/shop" className="button-dark mt-6">Explore the shop <span>→</span></Link>}
      />
    )
  }

  return <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((product, index) => <ProductCard key={product._id} product={product} index={index} />)}</div>
}
