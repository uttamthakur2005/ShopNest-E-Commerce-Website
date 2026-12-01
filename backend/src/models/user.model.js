const mongoose = require('mongoose')

const savedAddressSchema = new mongoose.Schema({
    label: { type: String, required: true, trim: true, maxlength: 40 },
    recipientName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    address: { type: String, required: true, trim: true, maxlength: 250 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, required: true, trim: true, maxlength: 20 },
    country: { type: String, required: true, trim: true, maxlength: 100 },
    isDefault: { type: Boolean, default: false }
})

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    phone: {
        type: String,
        trim: true,
        default: ''
    },
    savedAddresses: {
        type: [savedAddressSchema],
        default: [],
        validate: {
            validator: (addresses) => addresses.length <= 10,
            message: 'You can save up to 10 addresses'
        }
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: [true, 'Email must be unique']
    },
    password: {
        type: String,
        required: [true, 'password is required'],
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    verified: {
        type: Boolean,
        default: false
    },
    isBlocked: {
        type: Boolean,
        default: false
    },
    isArchived: {
        type: Boolean,
        default: false
    },
    emailVerificationOtpHash: {
        type: String,
        select: false
    },
    emailVerificationOtpExpiresAt: {
        type: Date,
        select: false
    },
    emailVerificationOtpAttempts: {
        type: Number,
        default: 0,
        select: false
    }
})

const userModel = mongoose.model('user', userSchema)

module.exports = userModel