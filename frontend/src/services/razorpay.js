import api from './api'

export async function createRazorpayOrder(orderId) {
  const { data } = await api.post('/payment/order', { orderId })
  return data
}

export function completeRazorpayPayment(checkoutOrder) {
  if (!window.Razorpay) {
    return Promise.reject(new Error('Razorpay Checkout could not load. Refresh the page and try again.'))
  }

  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay({
      key: checkoutOrder.keyId,
      order_id: checkoutOrder.razorpayOrderId,
      amount: checkoutOrder.amount,
      currency: checkoutOrder.currency,
      name: 'ShopNest',
      description: `ShopNest order ${checkoutOrder.shopOrderId}`,
      handler: async (payment) => {
        try {
          const { data } = await api.post('/payment/verify', payment)
          resolve(data)
        } catch (error) {
          reject(error)
        }
      },
      modal: {
        ondismiss: () => reject(new Error('Checkout was closed before payment completed.'))
      },
      theme: { color: '#285b45' }
    })

    checkout.on('payment.failed', (failure) => {
      reject(new Error(failure.error?.description || 'Payment did not go through.'))
    })

    checkout.open()
  })
}
