const mongoose = require('mongoose')

const razorpayWebhookEventSchema = new mongoose.Schema({
    eventId: {
        type: String,
        required: true,
        unique: true
    },
    eventType: {
        type: String,
        required: true
    }
}, { timestamps: true })

const razorpayWebhookEventModel = mongoose.model('RazorpayWebhookEvent', razorpayWebhookEventSchema)

module.exports = razorpayWebhookEventModel
