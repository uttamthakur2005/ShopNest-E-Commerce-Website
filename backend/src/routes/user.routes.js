const express = require('express')
const userController = require('../controllers/user.controller')
const { protect } = require('../middlewares/authMiddleware')
const { admin } = require('../middlewares/admin.middleware')

const router = express.Router()


router.post('/register', userController.registerUser)

router.post('/', protect, admin, userController.createUser)

router.post('/login', userController.loginUser)

router.post('/admin-login', userController.loginAdmin)

router.get('/me', protect, userController.getCurrentUser)

router.patch('/me', protect, userController.updateCurrentUser)

router.post('/me/addresses', protect, userController.createSavedAddress)

router.put('/me/addresses/:addressId', protect, userController.updateSavedAddress)

router.delete('/me/addresses/:addressId', protect, userController.deleteSavedAddress)

router.post('/logout', userController.logoutUser)

router.post('/resend-verification', userController.resendVerificationEmail)

router.get('/AllUsers', protect, admin, userController.getUsers)
router.patch('/:userId/status', protect, admin, userController.setCustomerBlocked)
router.patch('/:userId/restore', protect, admin, userController.restoreCustomer)
router.patch('/:userId', protect, admin, userController.updateCustomerByAdmin)
router.delete('/:userId', protect, admin, userController.archiveCustomer)

router.post('/verify-email', userController.verifyEmail)


module.exports = router