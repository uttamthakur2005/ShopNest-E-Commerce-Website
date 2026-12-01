const mongoose = require('mongoose')
const orderModel = require('../models/order.model')
const paymentModel = require('../models/payment.model')
const productModel = require('../models/product.model')

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
const STATUS_TRANSITIONS = {
    pending: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: []
}

const restoreOrderStock = (order) => Promise.all(
    order.orderItems.map((item) =>
        productModel.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } }
        )
    )
)

const createOrder = async (req, res) => {
    const { orderItems, shippingAddress } = req.body

    if (!Array.isArray(orderItems) || orderItems.length === 0 || orderItems.length > 100) {
        return res.status(400).json({
            message: 'Order must contain between 1 and 100 items'
        })
    }

    const requiredAddressFields = ['address', 'city', 'postalCode', 'country']
    if (
        !shippingAddress ||
        typeof shippingAddress !== 'object' ||
        requiredAddressFields.some((field) =>
            typeof shippingAddress[field] !== 'string' || !shippingAddress[field].trim()
        )
    ) {
        return res.status(400).json({
            message: 'A complete shipping address is required'
        })
    }

    if (
        (typeof shippingAddress.recipientName !== 'undefined' &&
            (typeof shippingAddress.recipientName !== 'string' || !shippingAddress.recipientName.trim())) ||
        (typeof shippingAddress.phone !== 'undefined' &&
            (typeof shippingAddress.phone !== 'string' || !/^[+()\d\s-]{7,20}$/.test(shippingAddress.phone.trim())))
    ) {
        return res.status(400).json({
            message: 'A valid recipient name and phone number are required'
        })
    }

    const quantitiesByProduct = new Map()
    for (const item of orderItems) {
        if (
            !item ||
            typeof item.productId !== 'string' ||
            !mongoose.isValidObjectId(item.productId) ||
            !Number.isSafeInteger(item.quantity) ||
            item.quantity < 1
        ) {
            return res.status(400).json({
                message: 'Each item must have a valid productId and a positive integer quantity'
            })
        }

        const productId = new mongoose.Types.ObjectId(item.productId).toString()
        const totalQuantity = (quantitiesByProduct.get(productId) || 0) + item.quantity
        if (!Number.isSafeInteger(totalQuantity)) {
            return res.status(400).json({
                message: 'Total quantity for a product is too large'
            })
        }

        quantitiesByProduct.set(
            productId,
            totalQuantity
        )
    }

    const reservedProducts = []

    try {
        const productIds = [...quantitiesByProduct.keys()]
        const products = await productModel.find({ _id: { $in: productIds } })
        const productsById = new Map(products.map((product) => [product._id.toString(), product]))

        const missingProduct = productIds.find((productId) => !productsById.has(productId))
        if (missingProduct) {
            return res.status(404).json({
                message: 'One or more products were not found'
            })
        }

        const orderLines = []
        for (const [productId, quantity] of quantitiesByProduct) {
            const product = await productModel.findOneAndUpdate(
                { _id: productId, stock: { $gte: quantity } },
                { $inc: { stock: -quantity } },
                { returnDocument: 'after' }
            )

            if (!product) {
                const error = new Error('Insufficient stock for one or more products')
                error.statusCode = 409
                throw error
            }

            reservedProducts.push({ productId, quantity })
            orderLines.push({
                product: product._id,
                name: product.name,
                quantity,
                price: product.price,
                imageUrl: product.imageUrl
            })
        }

        const totalPrice = Math.round(
            orderLines.reduce((total, item) => total + item.price * item.quantity, 0) * 100
        ) / 100

        const order = await orderModel.create({
            user: req.user._id,
            orderItems: orderLines,
            shippingAddress,
            totalPrice
        })

        return res.status(201).json({
            message: 'Order created successfully',
            order
        })
    } catch (err) {
        if (reservedProducts.length > 0) {
            try {
                await Promise.all(
                    reservedProducts.map(({ productId, quantity }) =>
                        productModel.updateOne(
                            { _id: productId },
                            { $inc: { stock: quantity } }
                        )
                    )
                )
            } catch (rollbackError) {
                console.error('Failed to restore stock after order creation error:', rollbackError)
                return res.status(500).json({
                    message: 'Order failed and inventory could not be fully restored'
                })
            }
        }

        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message })
        }

        console.error('Order creation failed:', err)
        return res.status(500).json({
            message: 'Could not create order'
        })
    }
}

const getOrder = async (req, res) => {
    try {
        const query = req.user.role === 'admin' ? {} : { user: req.user._id }
        const orders = await orderModel.find(query).sort({ createdAt: -1 })

        return res.status(200).json({
            message: 'Orders fetched successfully',
            orders
        })
    } catch (err) {
        console.error('Order fetch failed:', err)
        return res.status(500).json({
            message: 'Could not fetch orders'
        })
    }
}

const getMyOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({ user: req.user._id }).sort({ createdAt: -1 })

        return res.status(200).json({
            message: 'Your orders fetched successfully',
            orders
        })
    } catch (err) {
        console.error('User order fetch failed:', err)
        return res.status(500).json({
            message: 'Could not fetch your orders'
        })
    }
}

const getOrderById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: 'Invalid order ID'
        })
    }

    try {
        const order = await orderModel.findById(req.params.id)

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            })
        }

        if (req.user.role !== 'admin' && order.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: 'You are not allowed to view this order'
            })
        }

        return res.status(200).json({
            message: 'Order fetched successfully',
            order
        })
    } catch (err) {
        console.error('Order lookup failed:', err)
        return res.status(500).json({
            message: 'Could not fetch order'
        })
    }
}

const requestOrderCancellation = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid order ID' })
    }

    try {
        const order = await orderModel.findOne({ _id: req.params.id, user: req.user._id })
        if (!order) {
            return res.status(404).json({ message: 'Order not found' })
        }

        if (!['pending', 'processing'].includes(order.status)) {
            return res.status(409).json({ message: 'Only unshipped orders can be cancelled' })
        }

        if (order.paymentStatus === 'paid') {
            if (order.cancellationRequestStatus === 'requested') {
                return res.status(409).json({ message: 'A cancellation request is already being reviewed' })
            }

            const updatedOrder = await orderModel.findOneAndUpdate(
                {
                    _id: order._id,
                    user: req.user._id,
                    paymentStatus: 'paid',
                    status: { $in: ['pending', 'processing'] },
                    cancellationRequestStatus: { $ne: 'requested' }
                },
                {
                    $set: {
                        cancellationRequestStatus: 'requested',
                        cancellationRequestedAt: new Date(),
                        cancellationReviewedAt: null,
                        cancellationRefundReference: ''
                    }
                },
                { new: true, runValidators: true }
            )

            if (!updatedOrder) {
                return res.status(409).json({ message: 'Order changed; refresh and try again' })
            }

            return res.status(200).json({
                message: 'Cancellation request sent. The store will review it and contact you about the refund.',
                order: updatedOrder
            })
        }

        if (order.status !== 'pending') {
            return res.status(409).json({ message: 'This unpaid order can no longer be cancelled' })
        }

        const cancelledOrder = await orderModel.findOneAndUpdate(
            {
                _id: order._id,
                user: req.user._id,
                status: 'pending',
                paymentStatus: 'pending'
            },
            {
                $set: {
                    status: 'cancelled',
                    cancellationRequestStatus: 'none',
                    cancellationRequestedAt: null,
                    cancellationReviewedAt: null,
                    cancellationRefundReference: ''
                }
            },
            { new: true, runValidators: true }
        )

        if (!cancelledOrder) {
            return res.status(409).json({ message: 'Order changed; refresh and try again' })
        }

        await restoreOrderStock(cancelledOrder)
        return res.status(200).json({
            message: 'Unpaid order cancelled successfully',
            order: cancelledOrder
        })
    } catch (err) {
        console.error('Customer order cancellation failed:', err)
        return res.status(500).json({ message: 'Could not cancel this order' })
    }
}

const reviewOrderCancellation = async (req, res) => {
    const { action, refundReference } = req.body
    if (!['approve', 'reject'].includes(action)) {
        return res.status(400).json({ message: 'Action must be approve or reject' })
    }
    if (action === 'approve' && (
        typeof refundReference !== 'string' ||
        !refundReference.trim() ||
        refundReference.trim().length > 100
    )) {
        return res.status(400).json({ message: 'Enter the Razorpay refund ID before approving cancellation' })
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid order ID' })
    }

    try {
        const order = await orderModel.findOne({
            _id: req.params.id,
            cancellationRequestStatus: 'requested'
        })
        if (!order) {
            return res.status(404).json({ message: 'Pending cancellation request not found' })
        }

        if (action === 'reject') {
            const updatedOrder = await orderModel.findOneAndUpdate(
                { _id: order._id, cancellationRequestStatus: 'requested' },
                {
                    $set: {
                        cancellationRequestStatus: 'rejected',
                        cancellationReviewedAt: new Date()
                    }
                },
                { new: true, runValidators: true }
            )

            if (!updatedOrder) {
                return res.status(409).json({ message: 'Cancellation request changed; reload and try again' })
            }

            return res.status(200).json({
                message: 'Cancellation request declined',
                order: updatedOrder
            })
        }

        if (
            order.paymentStatus !== 'paid' ||
            !['pending', 'processing'].includes(order.status)
        ) {
            return res.status(409).json({ message: 'Only paid, unshipped orders can be approved for cancellation' })
        }

        const payment = await paymentModel.findOne({ order: order._id })
        if (!payment || !payment.razorpayPaymentId) {
            return res.status(409).json({ message: 'Verified payment record not found for this order' })
        }

        const requestedRefundReference = refundReference.trim()
        if (payment.status === 'refunded') {
            if (payment.refundReference !== requestedRefundReference) {
                return res.status(409).json({ message: 'This payment was already refunded with a different refund ID' })
            }
        } else if (payment.status === 'paid') {
            payment.status = 'refunded'
            payment.refundReference = requestedRefundReference
            await payment.save()
        } else {
            return res.status(409).json({ message: 'Payment must be verified before it can be refunded' })
        }

        const cancelledOrder = await orderModel.findOneAndUpdate(
            {
                _id: order._id,
                paymentStatus: 'paid',
                status: { $in: ['pending', 'processing'] },
                cancellationRequestStatus: 'requested'
            },
            {
                $set: {
                    status: 'cancelled',
                    paymentStatus: 'refunded',
                    cancellationRequestStatus: 'approved',
                    cancellationReviewedAt: new Date(),
                    cancellationRefundReference: requestedRefundReference
                }
            },
            { new: true, runValidators: true }
        )

        if (!cancelledOrder) {
            return res.status(409).json({ message: 'Order changed; reload and try again' })
        }

        await restoreOrderStock(cancelledOrder)
        return res.status(200).json({
            message: 'Refund recorded and order cancelled',
            order: cancelledOrder
        })
    } catch (err) {
        console.error('Admin cancellation review failed:', err)
        return res.status(500).json({ message: 'Could not review cancellation request' })
    }
}

const updateOrderStatus = async (req, res) => {
    const { status } = req.body

    if (!ORDER_STATUSES.includes(status)) {
        return res.status(400).json({
            message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`
        })
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            message: 'Invalid order ID'
        })
    }

    try {
        const currentOrder = await orderModel.findById(req.params.id)
        if (!currentOrder) {
            return res.status(404).json({
                message: 'Order not found'
            })
        }

        if (currentOrder.status === status) {
            return res.status(200).json({
                message: 'Order status is unchanged',
                order: currentOrder
            })
        }

        if (currentOrder.cancellationRequestStatus === 'requested') {
            return res.status(409).json({
                message: 'Review the cancellation request before changing this order'
            })
        }

        if (status === 'processing' && currentOrder.paymentStatus !== 'paid') {
            return res.status(409).json({
                message: 'Payment must be verified before processing the order'
            })
        }

        if (status === 'cancelled' && currentOrder.paymentStatus === 'paid') {
            return res.status(409).json({
                message: 'Paid orders cannot be cancelled without processing a refund'
            })
        }

        if (!STATUS_TRANSITIONS[currentOrder.status]?.includes(status)) {
            return res.status(409).json({
                message: `Order cannot transition from ${currentOrder.status} to ${status}`
            })
        }

        const updatedOrder = await orderModel.findOneAndUpdate(
            { _id: req.params.id, status: currentOrder.status },
            { $set: { status } },
            { returnDocument: 'after', runValidators: true }
        )

        if (!updatedOrder) {
            return res.status(409).json({
                message: 'Order status changed concurrently; reload and try again'
            })
        }

        if (status === 'cancelled') await restoreOrderStock(updatedOrder)

        return res.status(200).json({
            message: 'Order status updated successfully',
            order: updatedOrder
        })
    } catch (err) {
        console.error('Order status update failed:', err)
        return res.status(500).json({
            message: 'Could not update order status'
        })
    }
}

module.exports = {
    createOrder,
    getOrder,
    getMyOrders,
    getOrderById,
    requestOrderCancellation,
    reviewOrderCancellation,
    updateOrderStatus
}