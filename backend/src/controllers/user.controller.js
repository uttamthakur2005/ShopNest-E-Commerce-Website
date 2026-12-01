const userModel = require('../models/user.model')
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const sendEmail = require('../utils/sendemail.utils')

const OTP_LIFETIME_MS = 10 * 60 * 1000
const MAX_OTP_ATTEMPTS = 5
const MAX_SAVED_ADDRESSES = 10

const publicUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    verified: user.verified,
    savedAddresses: user.savedAddresses || []
})

const normalizeAddress = (input = {}) => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return { error: 'Address details are required' }
    }

    const fields = ['label', 'recipientName', 'phone', 'address', 'city', 'state', 'postalCode', 'country']
    const address = Object.fromEntries(fields.map((field) => [
        field,
        typeof input[field] === 'string' ? input[field].trim() : ''
    ]))
    address.label = address.label || 'Home'
    address.isDefault = input.isDefault === true

    const requiredFields = ['recipientName', 'phone', 'address', 'city', 'postalCode', 'country']
    if (requiredFields.some((field) => !address[field])) {
        return { error: 'Name, phone, street address, city, postal code, and country are required' }
    }

    const phoneDigits = address.phone.replace(/\D/g, '')
    if (!/^[+()\d\s-]+$/.test(address.phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
        return { error: 'Enter a valid phone number' }
    }

    const maxLengths = { label: 40, recipientName: 100, phone: 20, address: 250, city: 100, state: 100, postalCode: 20, country: 100 }
    if (fields.some((field) => address[field].length > maxLengths[field])) {
        return { error: 'Address details are too long' }
    }

    if (typeof input.isDefault !== 'undefined' && typeof input.isDefault !== 'boolean') {
        return { error: 'isDefault must be a boolean' }
    }

    return { address }
}

const normalizeProfile = (input = {}) => {
    const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim() : ''

    if (name.length < 2 || name.length > 100) {
        return { error: 'Name must be between 2 and 100 characters' }
    }

    if (phone) {
        const phoneDigits = phone.replace(/\D/g, '')
        if (!/^[+()\d\s-]+$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
            return { error: 'Enter a valid phone number' }
        }
    }

    return { profile: { name, phone } }
}

const generateToken = (id) => {
    return jwt.sign({id}, process.env.JWT_SECRET, {expiresIn: '3d'})
}

const setAuthCookie = (res, token) => {
    res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 3 * 24 * 60 * 60 * 1000,
        path: '/'
    })
}

const sendVerificationOtp = async (user) => {
    const otp = crypto.randomInt(100000, 1000000).toString()
    user.emailVerificationOtpHash = await bcrypt.hash(otp, 10)
    user.emailVerificationOtpExpiresAt = new Date(Date.now() + OTP_LIFETIME_MS)
    user.emailVerificationOtpAttempts = 0
    await user.save()

    await sendEmail(
        user.email,
        'Email Verification',
        `Your ShopNest verification code is ${otp}. It expires in 10 minutes.`
    )
}

const createAccount = async (req, res, role) => {
    const { name, email, password } = req.body

    if (!name || !email || !password) {
        return res.status(400).json({
            message: 'Name, email, and password are required'
        })
    }

    try {
        const alreadyExists = await userModel.findOne({ email })

        if (alreadyExists) {
            return res.status(409).json({
                message: alreadyExists.verified
                    ? 'User already exists'
                    : 'User already exists but email is not verified. Request a new verification code.'
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10)
        const user = await userModel.create({
            name,
            email,
            password: hashedPassword,
            role
        })

        await sendVerificationOtp(user)

        return res.status(201).json({
            message: 'User registered. Check your email for the verification code.',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                verified: user.verified
            }
        })
    } catch (err) {
        console.error('User registration failed:', err)
        return res.status(500).json({
            message: 'Registration failed. If the account was created, request a new verification code.'
        })
    }
}

const registerUser = (req, res) => createAccount(req, res, 'user')

const createUser = (req, res) => {
    const { role = 'user' } = req.body

    if (!['user', 'admin'].includes(role)) {
        return res.status(400).json({
            message: 'Role must be either user or admin'
        })
    }

    return createAccount(req, res, role)
}

const authenticateUser = async (req, res, requiredRole) => {
    const { email, password } = req.body

    if (!email || !password) {
        return res.status(400).json({
            message: requiredRole === 'admin'
                ? 'Admin email and password are required'
                : 'Email and password are required'
        })
    }

    try {
        const user = await userModel.findOne({ email })

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        const isPasswordMatched = await bcrypt.compare(password, user.password)

        if (!isPasswordMatched) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        if (user.isBlocked || user.isArchived) {
            return res.status(403).json({
                message: user.isArchived ? 'This account has been archived' : 'This account is blocked'
            })
        }

        if (!user.verified) {
            return res.status(403).json({
                message: 'Please verify your email before logging in'
            })
        }

        if (requiredRole && user.role !== requiredRole) {
            return res.status(401).json({
                message: 'Invalid admin email or password'
            })
        }

        const token = generateToken(user._id)
        setAuthCookie(res, token)

        return res.status(200).json({
            message: requiredRole === 'admin' ? 'Admin signed in successfully' : 'User LoggedIn Successfully',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone || '',
                role: user.role,
                verified: user.verified,
                savedAddresses: user.savedAddresses || []
            },
            token
        })
    } catch (err) {
        console.error('User login failed:', err)
        return res.status(500).json({
            message: 'Login failed'
        })
    }
}

const loginUser = (req, res) => authenticateUser(req, res)

const loginAdmin = (req, res) => authenticateUser(req, res, 'admin')

const getUsers = async (req, res) => {
    try {
        const users = await userModel.find({ role: 'user' })
            .select('name email phone role verified isBlocked isArchived')
            .sort({ name: 1 })
        return res.status(200).json({
            message: 'Customers fetched successfully',
            users
        })
    } catch (err) {
        console.error('User list fetch failed:', err)
        return res.status(500).json({
            message: 'Could not fetch users'
        })
    }
}

const getCurrentUser = (req, res) => {
    return res.status(200).json({
        user: publicUser(req.user)
    })
}

const updateCurrentUser = async (req, res) => {
    const { profile, error } = normalizeProfile(req.body)
    if (error) return res.status(400).json({ message: error })

    try {
        req.user.name = profile.name
        req.user.phone = profile.phone
        await req.user.save()
        return res.status(200).json({
            message: 'Profile updated successfully',
            user: publicUser(req.user)
        })
    } catch (err) {
        console.error('Profile update failed:', err)
        return res.status(500).json({ message: 'Could not update your profile' })
    }
}

const updateCustomerByAdmin = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.userId)) {
        return res.status(400).json({ message: 'Invalid customer ID' })
    }

    const { profile, error } = normalizeProfile(req.body)
    if (error) return res.status(400).json({ message: error })

    try {
        const customer = await userModel.findOneAndUpdate(
            { _id: req.params.userId, role: 'user', isArchived: { $ne: true } },
            { $set: profile },
            { new: true, runValidators: true }
        ).select('name email phone role verified isBlocked isArchived')

        if (!customer) {
            return res.status(404).json({ message: 'Active customer not found' })
        }

        return res.status(200).json({ message: 'Customer details updated successfully', user: customer })
    } catch (err) {
        console.error('Admin customer update failed:', err)
        return res.status(500).json({ message: 'Could not update customer details' })
    }
}

const setCustomerBlocked = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.userId)) {
        return res.status(400).json({ message: 'Invalid customer ID' })
    }
    if (typeof req.body?.isBlocked !== 'boolean') {
        return res.status(400).json({ message: 'isBlocked must be a boolean' })
    }

    try {
        const customer = await userModel.findOneAndUpdate(
            { _id: req.params.userId, role: 'user', isArchived: { $ne: true } },
            { $set: { isBlocked: req.body.isBlocked } },
            { new: true, runValidators: true }
        ).select('name email phone role verified isBlocked isArchived')

        if (!customer) {
            return res.status(404).json({ message: 'Active customer not found' })
        }

        return res.status(200).json({
            message: customer.isBlocked ? 'Customer blocked successfully' : 'Customer unblocked successfully',
            user: customer
        })
    } catch (err) {
        console.error('Admin customer block update failed:', err)
        return res.status(500).json({ message: 'Could not update customer access' })
    }
}

const archiveCustomer = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.userId)) {
        return res.status(400).json({ message: 'Invalid customer ID' })
    }

    try {
        const customer = await userModel.findOneAndUpdate(
            { _id: req.params.userId, role: 'user', isArchived: { $ne: true } },
            { $set: { isArchived: true } },
            { new: true }
        ).select('name email phone role verified isBlocked isArchived')

        if (!customer) {
            return res.status(404).json({ message: 'Active customer not found' })
        }

        return res.status(200).json({
            message: 'Customer archived; order history has been preserved',
            user: customer
        })
    } catch (err) {
        console.error('Admin customer archive failed:', err)
        return res.status(500).json({ message: 'Could not archive customer' })
    }
}

const restoreCustomer = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.userId)) {
        return res.status(400).json({ message: 'Invalid customer ID' })
    }

    try {
        const customer = await userModel.findOneAndUpdate(
            { _id: req.params.userId, role: 'user', isArchived: true },
            { $set: { isArchived: false } },
            { new: true }
        ).select('name email phone role verified isBlocked isArchived')

        if (!customer) {
            return res.status(404).json({ message: 'Archived customer not found' })
        }

        return res.status(200).json({ message: 'Customer restored successfully', user: customer })
    } catch (err) {
        console.error('Admin customer restore failed:', err)
        return res.status(500).json({ message: 'Could not restore customer' })
    }
}

const createSavedAddress = async (req, res) => {
    const { address, error } = normalizeAddress(req.body)
    if (error) return res.status(400).json({ message: error })

    if (req.user.savedAddresses.length >= MAX_SAVED_ADDRESSES) {
        return res.status(400).json({ message: `You can save up to ${MAX_SAVED_ADDRESSES} addresses` })
    }

    try {
        const makeDefault = address.isDefault || req.user.savedAddresses.length === 0
        if (makeDefault) req.user.savedAddresses.forEach((saved) => { saved.isDefault = false })
        req.user.savedAddresses.push({ ...address, isDefault: makeDefault })
        await req.user.save()
        return res.status(201).json({
            message: 'Address saved successfully',
            user: publicUser(req.user)
        })
    } catch (err) {
        console.error('Saved address creation failed:', err)
        return res.status(500).json({ message: 'Could not save this address' })
    }
}

const updateSavedAddress = async (req, res) => {
    const savedAddress = req.user.savedAddresses.id(req.params.addressId)
    if (!savedAddress) return res.status(404).json({ message: 'Saved address not found' })

    const { address, error } = normalizeAddress(req.body)
    if (error) return res.status(400).json({ message: error })

    try {
        const makeDefault = address.isDefault || savedAddress.isDefault
        if (makeDefault) {
            req.user.savedAddresses.forEach((saved) => { saved.isDefault = false })
        }
        Object.assign(savedAddress, address, { isDefault: makeDefault })
        await req.user.save()
        return res.status(200).json({
            message: 'Address updated successfully',
            user: publicUser(req.user)
        })
    } catch (err) {
        console.error('Saved address update failed:', err)
        return res.status(500).json({ message: 'Could not update this address' })
    }
}

const deleteSavedAddress = async (req, res) => {
    const savedAddress = req.user.savedAddresses.id(req.params.addressId)
    if (!savedAddress) return res.status(404).json({ message: 'Saved address not found' })

    try {
        const wasDefault = savedAddress.isDefault
        req.user.savedAddresses.pull(savedAddress._id)
        if (wasDefault && req.user.savedAddresses.length > 0) {
            req.user.savedAddresses[0].isDefault = true
        }
        await req.user.save()
        return res.status(200).json({
            message: 'Address deleted successfully',
            user: publicUser(req.user)
        })
    } catch (err) {
        console.error('Saved address deletion failed:', err)
        return res.status(500).json({ message: 'Could not delete this address' })
    }
}

const verifyEmail = async (req, res) => {
    const { email, otp } = req.body

    if (typeof email !== 'string' || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
        return res.status(400).json({
            message: 'A valid email and six-digit verification code are required'
        })
    }

    try {
        const user = await userModel.findOne({ email }).select(
            '+emailVerificationOtpHash +emailVerificationOtpExpiresAt +emailVerificationOtpAttempts'
        )

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        }

        if (user.isBlocked || user.isArchived) {
            return res.status(403).json({
                message: user.isArchived ? 'This account has been archived' : 'This account is blocked'
            })
        }

        if (user.verified) {
            return res.status(200).json({
                message: 'Email is already verified'
            })
        }

        if (!user.emailVerificationOtpHash || !user.emailVerificationOtpExpiresAt) {
            return res.status(400).json({
                message: 'No active verification code. Request a new one.'
            })
        }

        if (user.emailVerificationOtpExpiresAt.getTime() <= Date.now()) {
            user.emailVerificationOtpHash = undefined
            user.emailVerificationOtpExpiresAt = undefined
            await user.save()
            return res.status(400).json({
                message: 'Verification code expired. Request a new one.'
            })
        }

        if ((user.emailVerificationOtpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
            return res.status(429).json({
                message: 'Too many attempts. Request a new verification code.'
            })
        }

        const otpMatches = await bcrypt.compare(otp, user.emailVerificationOtpHash)
        if (!otpMatches) {
            user.emailVerificationOtpAttempts = (user.emailVerificationOtpAttempts || 0) + 1
            await user.save()

            if (user.emailVerificationOtpAttempts >= MAX_OTP_ATTEMPTS) {
                return res.status(429).json({
                    message: 'Too many attempts. Request a new verification code.'
                })
            }

            return res.status(400).json({
                message: 'Invalid verification code'
            })
        }

        user.verified = true
        user.emailVerificationOtpHash = undefined
        user.emailVerificationOtpExpiresAt = undefined
        user.emailVerificationOtpAttempts = 0
        await user.save()
        const token = generateToken(user._id)
        setAuthCookie(res, token)

        return res.status(200).json({
            message: 'Email verified successfully',
            user: publicUser(user),
            token
        })
    } catch (err) {
        console.error('Email verification failed:', err)
        return res.status(500).json({
            message: 'Email verification failed'
        })
    }
}

const resendVerificationEmail = async (req, res) => {
    const { email } = req.body

    if (typeof email !== 'string' || !email) {
        return res.status(400).json({
            message: 'Email is required'
        })
    }

    try {
        const user = await userModel.findOne({ email })
        if (user && !user.verified) {
            await sendVerificationOtp(user)
        }

        return res.status(200).json({
            message: 'If an unverified account exists for this email, a new verification code has been sent.'
        })
    } catch (err) {
        console.error('Verification email resend failed:', err)
        return res.status(500).json({
            message: 'Could not send verification email'
        })
    }
}

const logoutUser = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        path: '/'
    })
    return res.status(200).json({
        message: 'Logged out successfully'
    })
}

module.exports = {
    registerUser,
    createUser,
    loginUser,
    loginAdmin,
    getCurrentUser,
    updateCurrentUser,
    createSavedAddress,
    updateSavedAddress,
    deleteSavedAddress,
    getUsers,
    updateCustomerByAdmin,
    setCustomerBlocked,
    archiveCustomer,
    restoreCustomer,
    verifyEmail,
    resendVerificationEmail,
    logoutUser
}

