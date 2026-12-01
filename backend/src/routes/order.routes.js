const express = require('express')
const { protect } = require('../middlewares/authMiddleware')
const { admin } = require('../middlewares/admin.middleware')
const orderController = require('../controllers/order.controller')


const router = express.Router()

router.route('/')
    .post(protect, orderController.createOrder)
    .get(protect, orderController.getOrder)

router.get('/myOrders', protect, orderController.getMyOrders)

router.post('/:id/cancellation', protect, orderController.requestOrderCancellation)
router.patch('/:id/cancellation', protect, admin, orderController.reviewOrderCancellation)
router.get('/:id', protect, orderController.getOrderById)

router.patch('/:id/status', protect, admin, orderController.updateOrderStatus)

module.exports = router