const express = require('express')
const { protect } = require('../middlewares/authMiddleware')
const { admin } = require('../middlewares/admin.middleware')
const productController = require('../controllers/product.controller')
const multer = require('multer')
const path = require('path')
const upload = multer({ dest: path.resolve(__dirname, '../../uploads') })

const router = express.Router()


router.route('/').get(productController.getProduct).post(protect, admin, upload.single('image'), productController.createProduct)

router.route('/:id').get(productController.getProductById).put(protect, admin, upload.single('image'), productController.updateProduct).delete(protect, admin, productController.deleteProduct)


module.exports = router