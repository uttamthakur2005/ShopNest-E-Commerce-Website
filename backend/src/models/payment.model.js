const mongoose = require('mongoose')

const paymentSchema = new mongoose.Schema({
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true,
        unique: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    razorpayOrderId: {
        type: String,
        required: true,
        unique: true
    },
    razorpayPaymentId: {
        type: String,
        unique: true,
        sparse: true
    },
    amount: {
        type: Number,
        required: true,
        min: 100
    },
    currency: {
        type: String,
        required: true,
        default: 'INR'
    },
    status: {
        type: String,
        enum: ['created', 'paid', 'refunded'],
        default: 'created'
    },
    paidAt: Date,
    refundReference: {
        type: String,
        trim: true,
        maxlength: 100
    }
}, { timestamps: true })

const paymentModel = mongoose.model('Payment', paymentSchema)

module.exports = paymentModel