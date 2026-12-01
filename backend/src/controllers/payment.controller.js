const crypto = require('crypto')
const Razorpay = require('razorpay')
const orderModel = require('../models/order.model')
const paymentModel = require('../models/payment.model')
const razorpayWebhookEventModel = require('../models/razorpayWebhookEvent.model')

const getRazorpayKeySecret = () => {
    const key_secret = process.env.RAZORPAY_KEY_SECRET

    if (!key_secret) {
        throw new Error('Razorpay credentials are not configured')
    }

    return key_secret
}

const getRazorpayWebhookSecret = () => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET

    if (!webhookSecret) {
        throw new Error('Razorpay webhook secret is not configured')
    }

    return webhookSecret
}

const getRazorpayClient = () => {
    const key_id = process.env.RAZORPAY_KEY_ID
    const key_secret = getRazorpayKeySecret()

    if (!key_id) {
        throw new Error('Razorpay credentials are not configured')
    }

    return { client: new Razorpay({ key_id, key_secret }), key_id }
}

const markOrderPaid = async (order, payment) => {
    order.paymentStatus = 'paid'
    order.paidAt = payment.paidAt || new Date()
    if (order.status === 'pending') {
        order.status = 'processing'
    }
    await order.save()
}

const recordWebhookEvent = async (eventId, eventType) => {
    try {
        await razorpayWebhookEventModel.create({ eventId, eventType })
        return true
    } catch (err) {
        if (err.code === 11000) {
            return false
        }
        throw err
    }
}

const handleWebhook = async (req, res) => {
    const eventId = req.get('x-razorpay-event-id')
    const signature = req.get('x-razorpay-signature')
    const rawBody = req.rawBody

    if (
        typeof eventId !== 'string' ||
        !eventId.trim() ||
        eventId.length > 128 ||
        typeof signature !== 'string' ||
        !/^[a-f\d]{64}$/i.test(signature) ||
        !Buffer.isBuffer(rawBody)
    ) {
        return res.status(400).json({ message: 'Valid Razorpay webhook headers and body are required' })
    }

    let webhookSecret
    try {
        webhookSecret = getRazorpayWebhookSecret()
    } catch (err) {
        console.error('Razorpay webhook configuration error:', err.message)
        return res.status(500).json({ message: 'Razorpay webhook is not configured' })
    }

    const expectedSignature = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest()
    const receivedSignature = Buffer.from(signature, 'hex')
    if (
        receivedSignature.length !== expectedSignature.length ||
        !crypto.timingSafeEqual(receivedSignature, expectedSignature)
    ) {
        return res.status(400).json({ message: 'Invalid Razorpay webhook signature' })
    }

    const eventType = req.body?.event
    if (typeof eventType !== 'string' || !eventType) {
        return res.status(400).json({ message: 'Razorpay webhook event is required' })
    }

    try {
        if (await razorpayWebhookEventModel.exists({ eventId })) {
            return res.status(200).json({ message: 'Duplicate Razorpay webhook event ignored' })
        }

        if (eventType !== 'payment.captured') {
            const recorded = await recordWebhookEvent(eventId, eventType)
            return res.status(200).json({
                message: recorded ? 'Razorpay webhook event acknowledged' : 'Duplicate Razorpay webhook event ignored'
            })
        }

        const capturedPayment = req.body?.payload?.payment?.entity
        if (
            !capturedPayment ||
            typeof capturedPayment.id !== 'string' ||
            typeof capturedPayment.order_id !== 'string' ||
            !Number.isSafeInteger(capturedPayment.amount) ||
            typeof capturedPayment.currency !== 'string' ||
            capturedPayment.status !== 'captured'
        ) {
            return res.status(400).json({ message: 'Captured payment details are invalid' })
        }

        const payment = await paymentModel.findOne({ razorpayOrderId: capturedPayment.order_id })
        if (!payment) {
            console.error('Razorpay webhook references an unknown order:', eventId, capturedPayment.order_id)
            return res.status(404).json({ message: 'Payment order not found' })
        }

        if (payment.amount !== capturedPayment.amount || payment.currency !== capturedPayment.currency) {
            console.error('Razorpay webhook amount or currency mismatch:', eventId, payment._id)
            return res.status(409).json({ message: 'Captured payment does not match the stored order amount' })
        }

        if (payment.status === 'paid' && payment.razorpayPaymentId !== capturedPayment.id) {
            console.error('Razorpay webhook payment ID conflicts with verified payment:', eventId, payment._id)
            return res.status(409).json({ message: 'Payment was already verified with a different payment ID' })
        }

        const order = await orderModel.findById(payment.order)
        if (!order || order.user.toString() !== payment.user.toString()) {
            console.error('Razorpay webhook references an invalid order:', eventId, payment._id)
            return res.status(404).json({ message: 'Order not found' })
        }

        if (Math.round(order.totalPrice * 100) !== payment.amount) {
            console.error('Stored order total does not match captured payment:', eventId, order._id)
            return res.status(409).json({ message: 'Captured payment does not match the order total' })
        }

        if (payment.status === 'refunded') {
            if (payment.razorpayPaymentId !== capturedPayment.id) {
                return res.status(409).json({ message: 'Refunded payment ID does not match the captured payment' })
            }

            const recorded = await recordWebhookEvent(eventId, eventType)
            return res.status(200).json({
                message: recorded ? 'Already-refunded payment webhook acknowledged' : 'Duplicate Razorpay webhook event ignored'
            })
        }

        const paidAt = Number.isSafeInteger(capturedPayment.created_at)
            ? new Date(capturedPayment.created_at * 1000)
            : new Date()
        if (payment.status !== 'paid') {
            payment.razorpayPaymentId = capturedPayment.id
            payment.status = 'paid'
            payment.paidAt = paidAt
            await payment.save()
        } else if (!payment.paidAt) {
            payment.paidAt = paidAt
            await payment.save()
        }

        if (order.status === 'cancelled' && order.paymentStatus !== 'paid') {
            console.error('Captured payment belongs to a cancelled order; refund review required:', order._id)
        }
        await markOrderPaid(order, payment)

        const recorded = await recordWebhookEvent(eventId, eventType)
        return res.status(200).json({
            message: recorded ? 'Razorpay payment webhook processed' : 'Duplicate Razorpay webhook event ignored'
        })
    } catch (err) {
        console.error('Razorpay webhook processing failed:', err)
        return res.status(500).json({ message: 'Could not process Razorpay webhook' })
    }
}

const createdOrder = async (req, res) => {
    const { orderId } = req.body

    if (!orderId) {
        return res.status(400).json({
            message: 'orderId is required'
        })
    }

    try {
        const order = await orderModel.findById(orderId)
        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            })
        }

        if (order.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: 'You are not allowed to pay for this order'
            })
        }

        if (order.status === 'cancelled' || order.paymentStatus === 'paid') {
            return res.status(409).json({
                message: 'This order cannot be paid'
            })
        }

        const amount = Math.round(order.totalPrice * 100)
        if (!Number.isSafeInteger(amount) || amount < 100) {
            return res.status(400).json({
                message: 'Order amount must be at least ₹1'
            })
        }

        const { client, key_id } = getRazorpayClient()
        const existingPayment = await paymentModel.findOne({ order: order._id })

        if (existingPayment?.status === 'paid') {
            return res.status(409).json({
                message: 'This order has already been paid'
            })
        }

        if (existingPayment?.status === 'created') {
            return res.status(200).json({
                keyId: key_id,
                razorpayOrderId: existingPayment.razorpayOrderId,
                amount: existingPayment.amount,
                currency: existingPayment.currency,
                shopOrderId: order._id
            })
        }

        const razorpayOrder = await client.orders.create({
            amount,
            currency: 'INR',
            receipt: order._id.toString()
        })

        const payment = await paymentModel.create({
            order: order._id,
            user: req.user._id,
            razorpayOrderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency
        })

        return res.status(201).json({
            keyId: key_id,
            razorpayOrderId: payment.razorpayOrderId,
            amount: payment.amount,
            currency: payment.currency,
            shopOrderId: order._id
        })
    } catch (err) {
        console.error('Razorpay order creation failed:', err)
        return res.status(500).json({
            message: 'Could not create Razorpay order'
        })
    }
}

const verifyPayment = async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body

    if (
        typeof razorpay_order_id !== 'string' ||
        typeof razorpay_payment_id !== 'string' ||
        typeof razorpay_signature !== 'string' ||
        !/^[a-f\d]{64}$/i.test(razorpay_signature)
    ) {
        return res.status(400).json({
            message: 'Razorpay order, payment, and signature values are required'
        })
    }

    try {
        const key_secret = getRazorpayKeySecret()
        const payment = await paymentModel.findOne({
            razorpayOrderId: razorpay_order_id,
            user: req.user._id
        })

        if (!payment) {
            return res.status(404).json({
                message: 'Payment order not found'
            })
        }

        const expectedSignature = crypto
            .createHmac('sha256', key_secret)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest()
        const receivedSignature = Buffer.from(razorpay_signature, 'hex')

        if (
            receivedSignature.length !== expectedSignature.length ||
            !crypto.timingSafeEqual(receivedSignature, expectedSignature)
        ) {
            return res.status(400).json({
                message: 'Invalid payment signature'
            })
        }

        const order = await orderModel.findById(payment.order)
        if (!order || order.user.toString() !== req.user._id.toString()) {
            return res.status(404).json({
                message: 'Order not found'
            })
        }

        if (payment.status === 'paid') {
            if (payment.razorpayPaymentId !== razorpay_payment_id) {
                return res.status(409).json({
                    message: 'Payment was already verified with a different payment ID'
                })
            }

            await markOrderPaid(order, payment)

            return res.status(200).json({
                message: 'Payment already verified',
                orderId: order._id,
                paymentId: payment.razorpayPaymentId
            })
        }

        if (payment.status === 'refunded') {
            return res.status(409).json({
                message: 'This payment has already been refunded'
            })
        }

        payment.razorpayPaymentId = razorpay_payment_id
        payment.status = 'paid'
        payment.paidAt = new Date()
        await payment.save()

        await markOrderPaid(order, payment)

        return res.status(200).json({
            message: 'Payment verified successfully',
            orderId: order._id,
            paymentId: payment.razorpayPaymentId
        })
    } catch (err) {
        console.error('Razorpay payment verification failed:', err)
        return res.status(500).json({
            message: 'Could not verify payment'
        })
    }
}

const getMyPayments = async (req, res) => {
    try {
        const payments = await paymentModel.find({ user: req.user._id })
            .populate('order', 'status totalPrice createdAt')
            .sort({ createdAt: -1 })

        return res.status(200).json({
            message: 'Your transaction history was fetched successfully',
            transactions: payments.map((payment) => ({
                _id: payment._id,
                transactionId: payment.razorpayPaymentId || payment.razorpayOrderId,
                amount: payment.amount / 100,
                currency: payment.currency,
                status: payment.status,
                refundReference: payment.refundReference,
                paidAt: payment.paidAt,
                createdAt: payment.createdAt,
                order: payment.order
            }))
        })
    } catch (err) {
        console.error('User transaction history fetch failed:', err)
        return res.status(500).json({ message: 'Could not fetch your transaction history' })
    }
}

module.exports = {
    handleWebhook,
    createdOrder,
    verifyPayment,
    getMyPayments
}