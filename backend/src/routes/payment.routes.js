const express = require('express')
const { protect } = require('../middlewares/authMiddleware')
const paymentController = require('../controllers/payment.controller')

const router = express.Router()

router.post('/webhook', paymentController.handleWebhook)
router.post('/order', protect, paymentController.createdOrder)
router.post('/verify', protect, paymentController.verifyPayment)
router.get('/myPayments', protect, paymentController.getMyPayments)

module.exports = router