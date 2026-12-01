const express = require('express')
const { protect } = require('../middlewares/authMiddleware')
const { admin } = require('../middlewares/admin.middleware')
const analyticsController = require('../controllers/analytics.controller')

const router = express.Router()

router.get('/', protect, admin, analyticsController.getAnalytics)

module.exports = router
