import { AlertTriangle } from 'lucide-react'
import Price from './Price'

export default function OrderCancellationModal({ order, busy, onClose, onConfirm }) {
  const isPaid = order.paymentStatus === 'paid'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-order-title"
        className="my-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#fff0d6] text-[#815300]">
          <AlertTriangle size={30} />
        </div>
        <h2 id="cancel-order-title" className="mt-5 text-center font-display text-2xl font-extrabold sm:text-3xl">
          {isPaid ? 'Request cancellation?' : 'Cancel this order?'}
        </h2>
        <p className="mt-2 text-center text-sm font-medium leading-6 text-muted">
          {isPaid
            ? 'The store will review your request and handle the refund. Your order stays active until the request is approved.'
            : 'This unpaid order will be cancelled and its items returned to stock.'}
        </p>

        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-paper p-4">
          <span className="text-sm font-bold text-muted">Order #{order._id.slice(-8)}</span>
          <Price value={order.totalPrice} className="font-display text-lg font-extrabold" />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" disabled={busy} onClick={onClose} className="button-outline w-full">
            Keep order
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className="button-dark w-full px-4 text-sm">
            {busy ? 'Please wait…' : isPaid ? 'Send request' : 'Yes, cancel order'}
          </button>
        </div>
      </section>
    </div>
  )
}
