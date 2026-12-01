import { Check, ReceiptText } from 'lucide-react'
import Price from './Price'

export default function PaymentSuccessModal({ payment, onDone, onViewOrders }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-success-title"
        className="my-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-forest/10 text-forest">
          <Check size={32} strokeWidth={3} />
        </div>
        <p className="mt-5 text-center text-xs font-extrabold uppercase tracking-[.19em] text-forest">Payment complete</p>
        <h2 id="payment-success-title" className="mt-2 text-center font-display text-2xl font-extrabold sm:text-3xl">
          Order confirmed!
        </h2>
        <p className="mt-2 text-center text-sm font-medium leading-6 text-muted">
          Your payment was successful. You can find the latest updates in My Orders.
        </p>

        <div className="mt-6 space-y-4 rounded-2xl bg-paper p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <ReceiptText size={17} className="text-forest" />
            Transaction details
          </div>
          <div className="flex items-start justify-between gap-4 text-sm">
            <span className="shrink-0 font-semibold text-muted">Transaction ID</span>
            <span className="break-all text-right font-bold">{payment.transactionId}</span>
          </div>
          <div className="flex items-start justify-between gap-4 text-sm">
            <span className="shrink-0 font-semibold text-muted">Order ID</span>
            <span className="break-all text-right font-bold">{payment.orderId}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-line pt-4 text-sm">
            <span className="font-semibold text-muted">Amount paid</span>
            <Price value={payment.amount} className="font-display text-lg font-extrabold" />
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={onDone} className="button-outline w-full">Done</button>
          <button type="button" onClick={onViewOrders} className="button-dark w-full px-4 text-sm">Go to My Orders</button>
        </div>
      </section>
    </div>
  )
}
