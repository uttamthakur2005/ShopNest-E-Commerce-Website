import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react'
import api from '../services/api'
import { completeRazorpayPayment, createRazorpayOrder } from '../services/razorpay'
import { useCart } from '../contexts/CartContext'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { EmptyState, Notice, PageIntro, Price } from '../components/common'
import PaymentSuccessModal from '../components/common/PaymentSuccessModal'

const initialAddress = {
  recipientName: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India'
}

const formatAddress = (savedAddress) => ({
  recipientName: savedAddress.recipientName,
  phone: savedAddress.phone,
  address: savedAddress.address,
  city: savedAddress.city,
  state: savedAddress.state || '',
  postalCode: savedAddress.postalCode,
  country: savedAddress.country
})

export default function CheckoutPage() {
  const { items, clearCart } = useCart()
  const { user } = useAuth()
  const { showToast } = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const buyNowItem = location.state?.buyNowItem
  const checkoutItems = buyNowItem ? [buyNowItem] : items
  const subtotal = checkoutItems.reduce((total, item) => total + item.product.price * item.quantity, 0)
  const defaultAddress = user?.savedAddresses?.find((savedAddress) => savedAddress.isDefault)
    || user?.savedAddresses?.[0]
  const [address, setAddress] = useState(() => defaultAddress ? formatAddress(defaultAddress) : {
    ...initialAddress,
    recipientName: user?.name || '',
    phone: user?.phone || ''
  })
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddress?._id || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingOrderId, setPendingOrderId] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(null)

  if (paymentSuccess) {
    return (
      <PaymentSuccessModal
        payment={paymentSuccess}
        onDone={() => navigate('/')}
        onViewOrders={() => navigate('/orders')}
      />
    )
  }

  if (!checkoutItems.length) {
    return (
      <section className="page-container py-12 sm:py-16">
        <PageIntro label="Checkout" title="Nothing to check out yet." />
        <EmptyState title="Your bag is empty" description="Add a few good things before heading to checkout." />
      </section>
    )
  }

  const updateAddress = (event) => {
    setSelectedAddressId('')
    setAddress((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const chooseAddress = (event) => {
    const savedAddress = user?.savedAddresses?.find((item) => item._id === event.target.value)
    setSelectedAddressId(savedAddress?._id || '')
    if (savedAddress) setAddress(formatAddress(savedAddress))
  }

  const startCheckout = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)

    try {
      let orderId = pendingOrderId
      if (!orderId) {
        const { data: created } = await api.post('/orders', {
          orderItems: checkoutItems.map(({ product, quantity }) => ({
            productId: product._id,
            quantity
          })),
          shippingAddress: address
        })
        orderId = created.order._id
        setPendingOrderId(orderId)
      }

      const checkout = await createRazorpayOrder(orderId)
      const verifiedPayment = await completeRazorpayPayment(checkout)
      if (!buyNowItem) clearCart()
      setPaymentSuccess({
        transactionId: verifiedPayment.paymentId,
        orderId: verifiedPayment.orderId,
        amount: subtotal
      })
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not start checkout.')
      showToast(requestError.response?.data?.message || requestError.message || 'Payment could not be completed.', 'error')
      setBusy(false)
    }
  }

  return (
    <section className="page-container py-12 sm:py-16">
      <PageIntro label="Almost yours" title="Make it yours." description="Add a delivery address, then continue securely with Razorpay." />
      <div className="grid gap-8 lg:grid-cols-[1fr_390px]">
        <form onSubmit={startCheckout} className="rounded-3xl border border-line bg-white p-6 sm:p-8">
          <h2 className="font-display text-2xl font-extrabold">Delivery details</h2>
          {user?.savedAddresses?.length > 0 && (
            <label className="field-label mt-6">Use a saved address
              <select value={selectedAddressId} onChange={chooseAddress}>
                <option value="">Enter a different address</option>
                {user.savedAddresses.map((savedAddress) => (
                  <option key={savedAddress._id} value={savedAddress._id}>
                    {savedAddress.label} · {savedAddress.address}, {savedAddress.city}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="field-label">Recipient name<input required name="recipientName" value={address.recipientName} onChange={updateAddress} autoComplete="name" placeholder="Name on the delivery" /></label>
            <label className="field-label">Phone number<input required name="phone" type="tel" value={address.phone} onChange={updateAddress} autoComplete="tel" placeholder="+91 98765 43210" /></label>
            <label className="field-label sm:col-span-2">Street address<input required name="address" value={address.address} onChange={updateAddress} autoComplete="street-address" placeholder="House, street, area" /></label>
            <label className="field-label">City<input required name="city" value={address.city} onChange={updateAddress} autoComplete="address-level2" placeholder="Your city" /></label>
            <label className="field-label">State<input name="state" value={address.state} onChange={updateAddress} autoComplete="address-level1" placeholder="Your state" /></label>
            <label className="field-label">Postal code<input required name="postalCode" value={address.postalCode} onChange={updateAddress} autoComplete="postal-code" inputMode="numeric" placeholder="6-digit PIN code" /></label>
            <label className="field-label">Country<input required name="country" value={address.country} onChange={updateAddress} autoComplete="country-name" /></label>
          </div>
          {error && <Notice>{error}</Notice>}
          <button type="submit" disabled={busy} className="button-dark mt-7 w-full sm:w-auto">
            {busy ? 'Opening secure checkout…' : 'Continue to payment'} <ArrowRight size={18} />
          </button>
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-muted"><LockKeyhole size={15} /> Payment is securely handled by Razorpay.</p>
        </form>

        <aside className="h-fit rounded-3xl bg-[#e9eee6] p-6 sm:p-7">
          <h2 className="font-display text-2xl font-extrabold">Your order</h2>
          <div className="mt-5 space-y-4">
            {checkoutItems.map(({ product, quantity }) => (
              <div key={product._id} className="flex justify-between gap-4 text-base">
                <span className="font-semibold">{product.name} <span className="text-muted">× {quantity}</span></span>
                <Price value={product.price * quantity} className="shrink-0 font-bold" />
              </div>
            ))}
          </div>
          <div className="my-6 border-t border-ink/10" />
          <div className="flex justify-between font-display text-xl font-extrabold"><span>Total</span><Price value={subtotal} /></div>
          <button type="button" onClick={() => navigate('/cart')} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-muted hover:text-ink"><ArrowLeft size={16} /> Back to bag</button>
        </aside>
      </div>
    </section>
  )
}
