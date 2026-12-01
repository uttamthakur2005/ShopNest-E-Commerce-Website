const jwt = require('jsonwebtoken')
const userModel = require('../models/user.model')

const protect = async (req, res, next) => {
    const authorization = req.headers.authorization
    const [scheme, bearerToken] = authorization?.trim().split(/\s+/, 2) || []
    const token = req.cookies?.token ||
        (scheme?.toLowerCase() === 'bearer' ? bearerToken : undefined)

    if (!token) {
        return res.status(401).json({
            message: 'Unauthorized, token missing'
        })
    }

    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
        console.error('Token verification failed:', err.message)
        return res.status(401).json({
            message: 'Unauthorized, token invalid or expired'
        })
    }

    try {
        req.user = await userModel.findById(decoded.id).select('-password')
    } catch (err) {
        console.error('Failed to load authenticated user:', err.message)
        return res.status(500).json({
            message: 'Unable to authenticate user'
        })
    }

    if (!req.user) {
        return res.status(401).json({
            message: 'Unauthorized, user not found'
        })
    }

    if (req.user.isBlocked || req.user.isArchived) {
        return res.status(403).json({
            message: req.user.isArchived ? 'This account has been archived' : 'This account is blocked'
        })
    }

    next()
}

module.exports = {
    protect
}