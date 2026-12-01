import { useCallback, useEffect, useState } from 'react'
import { BarChart3, Boxes, CircleDollarSign, Package, Pencil, Plus, RotateCcw, ShoppingBag, ShieldCheck, ShieldOff, Trash2, Users, X } from 'lucide-react'
import api from '../services/api'
import { EmptyState, Loading, Notice, PageIntro, Price } from '../components/common'

const nextStatuses = (order) => {
  if (order.status === 'pending') {
    return order.paymentStatus === 'paid' ? ['processing'] : ['cancelled']
  }
  if (order.status === 'processing') return order.paymentStatus === 'paid' ? ['shipped'] : ['shipped', 'cancelled']
  if (order.status === 'shipped') return ['delivered']
  return []
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState(null)
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showProductForm, setShowProductForm] = useState(false)
  const [savingProduct, setSavingProduct] = useState(false)
  const [productForm, setProductForm] = useState({ name: '', description: '', price: '', category: '', subcategory: '', stock: '', image: null })
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '' })
  const [customerBusyId, setCustomerBusyId] = useState('')
  const [cancellationReviewOrder, setCancellationReviewOrder] = useState(null)
  const [refundReference, setRefundReference] = useState('')
  const [reviewingCancellation, setReviewingCancellation] = useState(false)

  const loadDashboard = useCallback(async () => {
    setError('')
    try {
      const [analyticsResponse, ordersResponse, productsResponse, customersResponse] = await Promise.all([
        api.get('/analytics'),
        api.get('/orders'),
        api.get('/products'),
        api.get('/users/AllUsers')
      ])
      setMetrics(analyticsResponse.data)
      setOrders(ordersResponse.data.orders || [])
      setProducts(productsResponse.data.products || [])
      setCustomers(customersResponse.data.users || [])
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Dashboard data could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadDashboard() }, [loadDashboard])

  const updateStatus = async (orderId, status) => {
    setError('')
    try {
      await api.patch(`/orders/${orderId}/status`, { status })
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Order status could not be updated.')
    }
  }

  const openCustomerEditor = (customer) => {
    setError('')
    setEditingCustomer(customer)
    setCustomerForm({ name: customer.name, phone: customer.phone || '' })
  }

  const saveCustomer = async (event) => {
    event.preventDefault()
    if (!editingCustomer) return

    setCustomerBusyId(editingCustomer._id)
    setError('')
    try {
      await api.patch(`/users/${editingCustomer._id}`, customerForm)
      setEditingCustomer(null)
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Customer details could not be updated.')
    } finally {
      setCustomerBusyId('')
    }
  }

  const toggleCustomerBlock = async (customer) => {
    setCustomerBusyId(customer._id)
    setError('')
    try {
      await api.patch(`/users/${customer._id}/status`, { isBlocked: !customer.isBlocked })
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Customer access could not be updated.')
    } finally {
      setCustomerBusyId('')
    }
  }

  const archiveCustomer = async (customer) => {
    const confirmed = window.confirm(`Delete ${customer.name}'s account? Their order history will be preserved and the account can be restored.`)
    if (!confirmed) return

    setCustomerBusyId(customer._id)
    setError('')
    try {
      await api.delete(`/users/${customer._id}`)
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Customer account could not be archived.')
    } finally {
      setCustomerBusyId('')
    }
  }

  const restoreCustomer = async (customer) => {
    setCustomerBusyId(customer._id)
    setError('')
    try {
      await api.patch(`/users/${customer._id}/restore`)
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Customer account could not be restored.')
    } finally {
      setCustomerBusyId('')
    }
  }

  const reviewCancellation = async (action) => {
    if (!cancellationReviewOrder) return
    setReviewingCancellation(true)
    setError('')
    try {
      await api.patch(`/orders/${cancellationReviewOrder._id}/cancellation`, {
        action,
        refundReference
      })
      setCancellationReviewOrder(null)
      setRefundReference('')
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Cancellation request could not be reviewed.')
    } finally {
      setReviewingCancellation(false)
    }
  }

  const createProduct = async (event) => {
    event.preventDefault()
    setError('')
    setSavingProduct(true)
    const formData = new FormData()
    Object.entries(productForm).forEach(([key, value]) => {
      if (value !== null) formData.append(key, value)
    })

    try {
      await api.post('/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      setProductForm({ name: '', description: '', price: '', category: '', subcategory: '', stock: '', image: null })
      setShowProductForm(false)
      await loadDashboard()
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.errors || 'Product could not be created.')
    } finally {
      setSavingProduct(false)
    }
  }

  if (loading) return <section className="page-container"><Loading label="Setting up your dashboard…" /></section>

  const stats = [
    { label: 'Customers', value: metrics?.totalUsers ?? 0, icon: Users, note: 'Registered shoppers' },
    { label: 'Orders', value: metrics?.totalOrders ?? 0, icon: ShoppingBag, note: 'Across all statuses' },
    { label: 'Products', value: metrics?.totalProducts ?? 0, icon: Boxes, note: 'In your catalogue' },
    { label: 'Paid revenue', value: <Price value={metrics?.totalRevenue} />, icon: CircleDollarSign, note: 'Verified payments only' }
  ]
  const cancellationRequests = orders.filter((order) => order.cancellationRequestStatus === 'requested')
  const recentOrders = [
    ...cancellationRequests,
    ...orders.filter((order) => order.cancellationRequestStatus !== 'requested')
      .slice(0, Math.max(0, 10 - cancellationRequests.length))
  ]

  return (
    <section className="page-container py-12 sm:py-16">
      <PageIntro label="ShopNest control room" title="A good day to grow." description="Your store at a glance. Keep the good things moving." />
      {error && <div className="mb-6"><Notice>{error}</Notice></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, note }) => (
          <article key={label} className="stat-card">
            <div className="flex items-start justify-between"><span className="text-sm font-bold uppercase tracking-[.13em] text-muted">{label}</span><span className="grid h-11 w-11 place-items-center rounded-xl bg-lime/50 text-forest"><Icon size={21} /></span></div>
            <p className="mt-5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{value}</p>
            <p className="mt-1 text-sm font-medium text-muted">{note}</p>
          </article>
        ))}
      </div>

      <div className="mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="eyebrow">People who shop here</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Customers <span className="text-muted">({customers.length})</span></h2></div>
      </div>
      <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
        {customers.length === 0 ? (
          <EmptyState title="No customers yet" description="Customer accounts will appear here after registration." />
        ) : (
          <div className="divide-y divide-line">
            {customers.map((customer) => (
              <article key={customer._id} className="flex flex-col gap-4 px-5 py-5 sm:px-6 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-extrabold">{customer.name}</p>
                  <p className="mt-1 truncate text-sm font-semibold text-muted">{customer.email}</p>
                  <p className="mt-1 text-sm font-medium text-muted">{customer.phone || 'No phone number'}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className={`status-pill ${customer.verified ? 'status-success' : 'status-waiting'}`}>{customer.verified ? 'Verified' : 'Unverified'}</span>
                  {customer.isArchived ? (
                    <span className="status-pill status-neutral">Archived</span>
                  ) : customer.isBlocked ? (
                    <span className="status-pill status-waiting">Blocked</span>
                  ) : (
                    <span className="status-pill status-neutral">Active</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  {customer.isArchived ? (
                    <button disabled={customerBusyId === customer._id} onClick={() => restoreCustomer(customer)} className="button-outline px-3 py-2 text-xs">
                      <RotateCcw size={15} /> Restore
                    </button>
                  ) : (
                    <>
                      <button disabled={customerBusyId === customer._id} onClick={() => openCustomerEditor(customer)} className="button-outline px-3 py-2 text-xs">
                        <Pencil size={15} /> Edit
                      </button>
                      <button disabled={customerBusyId === customer._id} onClick={() => toggleCustomerBlock(customer)} className="button-outline px-3 py-2 text-xs">
                        {customer.isBlocked ? <ShieldCheck size={15} /> : <ShieldOff size={15} />}
                        {customer.isBlocked ? 'Unblock' : 'Block'}
                      </button>
                      <button disabled={customerBusyId === customer._id} onClick={() => archiveCustomer(customer)} className="button-outline px-3 py-2 text-xs text-[#9b432b]">
                        <Trash2 size={15} /> Delete
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="eyebrow">What’s moving</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Recent orders</h2></div>
        <span className="inline-flex items-center gap-2 text-sm font-bold text-forest"><BarChart3 size={18} /> Paid-only revenue tracking</span>
      </div>
      <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
        {orders.length === 0 ? <EmptyState title="No orders yet" description="Orders will show here as customers check out." /> : (
          <>
            <div className="hidden grid-cols-[1.2fr_1fr_.8fr_.8fr_1fr] gap-4 border-b border-line bg-[#f0f1eb] px-6 py-4 text-xs font-extrabold uppercase tracking-[.13em] text-muted md:grid">
              <span>Order</span><span>Placed</span><span>Payment</span><span>Total</span><span>Fulfilment</span>
            </div>
            <div className="divide-y divide-line">
              {recentOrders.map((order) => (
                <div key={order._id}>
                  <div className="grid gap-3 px-5 py-5 md:grid-cols-[1.2fr_1fr_.8fr_.8fr_1fr] md:items-center md:gap-4 md:px-6">
                    <div><p className="font-display font-extrabold">#{order._id.slice(-8)}</p><p className="mt-1 text-xs font-semibold text-muted">{order.orderItems.length} line item(s)</p></div>
                    <p className="text-sm font-semibold text-muted">{new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
                    <span className={`status-pill w-fit ${order.paymentStatus === 'paid' || order.paymentStatus === 'refunded' ? 'status-success' : 'status-waiting'}`}>{order.paymentStatus}</span>
                    <Price value={order.totalPrice} className="font-display font-extrabold" />
                    {nextStatuses(order).length ? (
                      <select className="status-select" value="" onChange={(event) => updateStatus(order._id, event.target.value)} aria-label={`Update status for order ${order._id}`}>
                        <option value="" disabled>{order.status} · update</option>
                        {nextStatuses(order).map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    ) : <span className="status-pill status-neutral w-fit capitalize">{order.status}</span>}
                  </div>
                  {order.cancellationRequestStatus === 'requested' && (
                    <div className="flex flex-col gap-3 border-t border-line bg-[#fff0d6] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <div>
                        <p className="font-extrabold">Cancellation requested</p>
                        <p className="text-sm font-medium text-muted">Review the request and record the refund before cancelling.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setError('')
                          setCancellationReviewOrder(order)
                          setRefundReference('')
                        }}
                        className="button-dark px-4 py-2.5 text-sm"
                      >
                        Review request
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="eyebrow">The catalogue</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Products <span className="text-muted">({products.length})</span></h2></div>
        <button onClick={() => setShowProductForm(true)} className="button-dark"><Plus size={18} /> Add a product</button>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.slice(0, 6).map((product) => (
          <article key={product._id} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
            <img src={product.imageUrl} alt="" className="h-16 w-16 rounded-xl bg-paper object-cover" />
            <div className="min-w-0 flex-1"><p className="truncate font-display font-extrabold">{product.name}</p><p className="mt-1 text-sm font-semibold text-muted">{product.stock} in stock · <Price value={product.price} /></p></div>
            <Package size={18} className="shrink-0 text-forest" />
          </article>
        ))}
      </div>

      {showProductForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-3xl bg-paper p-6 shadow-soft sm:p-8">
            <div className="flex items-start justify-between gap-4"><div><p className="eyebrow">Catalogue</p><h2 className="mt-2 font-display text-3xl font-extrabold">Add a good thing.</h2></div><button onClick={() => setShowProductForm(false)} className="icon-button" aria-label="Close form"><X size={20} /></button></div>
            <form onSubmit={createProduct} className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="field-label">Product name<input required value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /></label>
              <label className="field-label">Section<input required placeholder="Clothing, Electronics, Home & Living" value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })} /></label>
              <label className="field-label">Category<input placeholder="Men's, Smartphones, Laptops…" value={productForm.subcategory} onChange={(event) => setProductForm({ ...productForm, subcategory: event.target.value })} /></label>
              <label className="field-label">Price (₹)<input required type="number" min="0" step="0.01" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /></label>
              <label className="field-label">Stock<input required type="number" min="0" step="1" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label>
              <label className="field-label sm:col-span-2">Description<textarea required rows="3" value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /></label>
              <label className="field-label sm:col-span-2">Product image<input required type="file" accept="image/*" onChange={(event) => setProductForm({ ...productForm, image: event.target.files?.[0] || null })} /></label>
              <button disabled={savingProduct} className="button-dark mt-2 sm:col-span-2">{savingProduct ? 'Saving product…' : 'Create product'} <Plus size={18} /></button>
            </form>
          </div>
        </div>
      )}

      {editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="edit-customer-title" className="my-auto w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div><p className="eyebrow">Customer account</p><h2 id="edit-customer-title" className="mt-2 font-display text-3xl font-extrabold">Edit customer</h2></div>
              <button type="button" onClick={() => setEditingCustomer(null)} className="icon-button" aria-label="Close customer editor"><X size={20} /></button>
            </div>
            <form onSubmit={saveCustomer} className="mt-6 space-y-4">
              {error && <Notice>{error}</Notice>}
              <label className="field-label">Name<input required minLength={2} maxLength={100} value={customerForm.name} onChange={(event) => setCustomerForm({ ...customerForm, name: event.target.value })} /></label>
              <label className="field-label">Phone number<input type="tel" value={customerForm.phone} onChange={(event) => setCustomerForm({ ...customerForm, phone: event.target.value })} /></label>
              <p className="text-sm font-medium text-muted">Email and account role are kept unchanged.</p>
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setEditingCustomer(null)} className="button-outline">Cancel</button>
                <button type="submit" disabled={customerBusyId === editingCustomer._id} className="button-dark">
                  {customerBusyId === editingCustomer._id ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {cancellationReviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="review-cancellation-title" className="my-auto w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div><p className="eyebrow">Order #{cancellationReviewOrder._id.slice(-8)}</p><h2 id="review-cancellation-title" className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Review cancellation</h2></div>
              <button type="button" onClick={() => setCancellationReviewOrder(null)} className="icon-button" aria-label="Close cancellation review"><X size={20} /></button>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">
              Issue the full refund in Razorpay first, then enter its refund ID here. The order will be cancelled and stock restored after you confirm.
            </p>
            {error && <div className="mt-4"><Notice>{error}</Notice></div>}
            <label className="field-label mt-5">Razorpay refund ID<input required value={refundReference} onChange={(event) => setRefundReference(event.target.value)} placeholder="rfnd_…" /></label>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button type="button" disabled={reviewingCancellation} onClick={() => reviewCancellation('reject')} className="button-outline text-[#9b432b]">
                Decline request
              </button>
              <button type="button" disabled={reviewingCancellation || !refundReference.trim()} onClick={() => reviewCancellation('approve')} className="button-dark">
                {reviewingCancellation ? 'Updating…' : 'Refund done & cancel'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
