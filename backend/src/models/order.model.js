const mongoose = require('mongoose')

const orderItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    name: {
        type: String,
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    imageUrl: {
        type: String,
        required: true
    }
}, { _id: false })

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    orderItems: {
        type: [orderItemSchema],
        required: true,
        validate: {
            validator: (items) => items.length > 0,
            message: 'An order must contain at least one item'
        }
    },
    shippingAddress: {
        recipientName: { type: String, trim: true },
        phone: { type: String, trim: true },
        address: { type: String, required: true, trim: true },
        city: { type: String, required: true, trim: true },
        state: { type: String, trim: true },
        postalCode: { type: String, required: true, trim: true },
        country: { type: String, required: true, trim: true }
    },
    totalPrice: {
        type: Number,
        required: true,
        min: 0
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'refunded'],
        default: 'pending'
    },
    paidAt: Date,
    status: {
        type: String,
        enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
        default: 'pending'
    },
    cancellationRequestStatus: {
        type: String,
        enum: ['none', 'requested', 'rejected', 'approved'],
        default: 'none'
    },
    cancellationRequestedAt: Date,
    cancellationReviewedAt: Date,
    cancellationRefundReference: {
        type: String,
        trim: true,
        maxlength: 100
    }
}, { timestamps: true })

orderSchema.index({ user: 1, createdAt: -1 })

const orderModel = mongoose.model('Order', orderSchema)

module.exports = orderModel
