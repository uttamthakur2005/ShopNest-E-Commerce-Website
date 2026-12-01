const userModel = require('../models/user.model')
const productModel = require('../models/product.model')
const orderModel = require('../models/order.model')

const getAnalytics = async (req, res) => {
    try {
        const [totalUsers, totalProducts, totalOrders, revenueResult] = await Promise.all([
            userModel.countDocuments({ role: 'user' }),
            productModel.countDocuments(),
            orderModel.countDocuments(),
            orderModel.aggregate([
                { $match: { paymentStatus: 'paid' } },
                { $group: { _id: null, total: { $sum: '$totalPrice' } } }
            ])
        ])

        return res.status(200).json({
            totalUsers,
            totalProducts,
            totalOrders,
            totalRevenue: revenueResult[0]?.total || 0
        })
    } catch (err) {
        console.error('Failed to fetch admin analytics:', err)
        return res.status(500).json({
            message: 'Could not fetch analytics'
        })
    }
}

module.exports = {
    getAnalytics
}
