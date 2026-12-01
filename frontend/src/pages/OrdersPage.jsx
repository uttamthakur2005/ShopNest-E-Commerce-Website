import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, PackageCheck, RefreshCw } from 'lucide-react'
import api from '../services/api'
import { completeRazorpayPayment, createRazorpayOrder } from '../services/razorpay'
import { useToast } from '../contexts/ToastContext'
import { EmptyState, Loading, Notice, PageIntro, Price } from '../components/common'
import PaymentSuccessModal from '../components/common/PaymentSuccessModal'
import OrderCancellationModal from '../components/common/OrderCancellationModal'

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [payingId, setPayingId] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(null)
  const [payments, setPayments] = useState([])
  const [orderToCancel, setOrderToCancel] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const { showToast } = useToast()

  const loadOrders = useCallback(async () => {
    setError('')
    try {
      const { data } = await api.get('/orders/myOrders')
      setOrders(data.orders || [])
      try {
        const { data: paymentData } = await api.get('/payment/myPayments')
        setPayments(paymentData.transactions || [])
      } catch (requestError) {
        setPayments([])
        setError(requestError.response?.data?.message || 'Payment details could not be loaded.')
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Your orders could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const retryPayment = async (order) => {
    setError('')
    setPayingId(order._id)
    try {
      const checkout = await createRazorpayOrder(order._id)
      const verifiedPayment = await completeRazorpayPayment(checkout)
      setPaymentSuccess({
        transactionId: verifiedPayment.paymentId,
        orderId: verifiedPayment.orderId,
        amount: order.totalPrice
      })
      await loadOrders()
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not start payment.')
    } finally {
      setPayingId('')
    }
  }

  const cancelOrder = async () => {
    if (!orderToCancel) return
    setCancelling(true)
    setError('')
    try {
      const { data } = await api.post(`/orders/${orderToCancel._id}/cancellation`)
      setOrderToCancel(null)
      showToast(data.message)
      await loadOrders()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'This order could not be cancelled.')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <section className="page-container"><Loading label="Fetching your orders…" /></section>

  return (
    <section className="page-container py-12 sm:py-16">
      {orderToCancel && (
        <OrderCancellationModal
          order={orderToCancel}
          busy={cancelling}
          onClose={() => setOrderToCancel(null)}
          onConfirm={cancelOrder}
        />
      )}
      {paymentSuccess && (
        <PaymentSuccessModal
          payment={paymentSuccess}
          onDone={() => setPaymentSuccess(null)}
          onViewOrders={() => setPaymentSuccess(null)}
        />
      )}
      <PageIntro label="Your ShopNest" title="Orders, in one place." description="A little update on the good things coming your way." />
      {error && <div className="mb-6"><Notice>{error}</Notice></div>}
      {orders.length === 0 ? (
        <EmptyState title="No orders just yet" description="Your first good find is waiting." />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const payment = payments.find((transaction) => transaction.order?._id === order._id)
            const isRefunded = order.paymentStatus === 'refunded'
            const canCancel = ['pending', 'processing'].includes(order.status)
              && order.cancellationRequestStatus !== 'requested'

            return (
              <article key={order._id} className="overflow-hidden rounded-3xl border border-line bg-white">
              <div className="flex flex-col justify-between gap-4 border-b border-line px-5 py-5 sm:flex-row sm:items-center sm:px-7">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[.13em] text-muted">Order #{order._id.slice(-8)}</p>
                  <p className="mt-1 text-sm font-medium text-muted">{new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className={`status-pill ${order.paymentStatus === 'paid' || isRefunded ? 'status-success' : 'status-waiting'}`}>{isRefunded ? 'Refunded' : order.paymentStatus === 'paid' ? 'Paid' : 'Payment pending'}</span>
                  <span className="status-pill status-neutral">{order.status}</span>
                </div>
              </div>
              <div className="space-y-4 px-5 py-5 sm:px-7">
                <div className="rounded-2xl bg-paper p-4 text-sm">
                  <p className="font-extrabold">Order ID</p>
                  <p className="mt-1 break-all font-medium text-muted">{order._id}</p>
                </div>
                {order.orderItems.map((item, index) => (
                  <div key={`${item.product}-${index}`} className="flex items-center gap-4">
                    <img src={item.imageUrl} alt="" className="h-16 w-16 rounded-xl bg-paper object-cover" />
                    <div className="min-w-0 flex-1"><p className="truncate font-display text-base font-extrabold sm:text-lg">{item.name}</p><p className="text-sm font-semibold text-muted">Qty {item.quantity}</p></div>
                    <Price value={item.price * item.quantity} className="font-bold" />
                  </div>
                ))}
                <div className="grid gap-4 rounded-2xl bg-paper p-4 sm:grid-cols-2 sm:p-5">
                  <div>
                    <p className="text-sm font-extrabold">Delivery address</p>
                    <p className="mt-2 text-sm font-semibold leading-6 text-muted">
                      {order.shippingAddress.recipientName}<br />
                      {order.shippingAddress.phone}<br />
                      {order.shippingAddress.address}, {order.shippingAddress.city}
                      {order.shippingAddress.state ? `, ${order.shippingAddress.state}` : ''}<br />
                      {order.shippingAddress.postalCode}, {order.shippingAddress.country}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-extrabold">Payment reference</p>
                    <p className="mt-2 break-all text-sm font-semibold text-muted">
                      {order.paymentStatus === 'paid' || isRefunded
                        ? payment?.transactionId || 'Transaction reference unavailable'
                        : 'Payment not completed'}
                    </p>
                    {isRefunded && (
                      <p className="mt-2 break-all text-xs font-semibold text-muted">
                        Refund ID: {payment?.refundReference || order.cancellationRefundReference}
                      </p>
                    )}
                    {order.cancellationRequestStatus === 'requested' && (
                      <p className="mt-3 text-sm font-extrabold text-[#815300]">Cancellation request is being reviewed</p>
                    )}
                    {order.cancellationRequestStatus === 'rejected' && (
                      <p className="mt-3 text-sm font-extrabold text-[#9b432b]">Cancellation request was declined</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2 text-sm font-semibold text-muted"><PackageCheck size={18} className="text-forest" /> Status: <span className="capitalize text-ink">{order.status}</span></div>
                  <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <p className="font-display text-lg font-extrabold">Total <Price value={order.totalPrice} /></p>
                    {order.paymentStatus !== 'paid' && order.status !== 'cancelled' && (
                      <button disabled={payingId === order._id} onClick={() => retryPayment(order)} className="button-dark px-4 py-2.5 text-sm">
                        {payingId === order._id ? <RefreshCw className="animate-spin" size={16} /> : <>Pay now <ArrowRight size={16} /></>}
                      </button>
                    )}
                    {canCancel && (
                      <button type="button" onClick={() => setOrderToCancel(order)} className="button-outline px-4 py-2.5 text-sm">
                        {order.paymentStatus === 'paid' ? 'Request cancellation' : 'Cancel order'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
