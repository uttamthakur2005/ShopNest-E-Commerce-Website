const { unlink } = require('fs/promises')
const productModel = require('../models/product.model')
const cloudinary = require('../config/cloudnary')

const cleanupUpload = async (file) => {
    if (!file?.path) return

    try {
        await unlink(file.path)
    } catch (err) {
        if (err.code !== 'ENOENT') {
            console.error('Could not remove temporary product image:', err)
        }
    }
}

const getProduct = async (req, res) => {
    try {

        const products = await productModel.find({})
        res.status(200).json({
            message: 'Products fetched Successfully',
            products
        })
    } catch (err) {
        console.log(err);
        res.status(400).json({
            error: err.message
        })

    }
}

const getProductById = async (req, res) => {
    try {

        const productsById = await productModel.findById(req.params.id)

        if (productsById) {
            res.status(200).json({
                message: 'Products Fetched Successfully',
                productsById
            })
        } else {
            res.status(404).json({
                message: 'product not found'
            })
        }

    } catch (err) {
        console.log(err);
        res.status(400).json({
            errors: err.message
        })
    }
}

const createProduct = async (req, res) => {

    try {

        const { name, description, price, category, subcategory, stock } = req.body;

        if (!req.file) {
            return res.status(400).json({
                message: 'Product image is required'
            })
        }

        const result = await cloudinary.v2.uploader.upload(req.file.path)

        const product = new productModel({
            name,
            description,
            price,
            category,
            subcategory,
            stock,
            imageUrl: result.secure_url
        })

        await product.save()
        res.status(201).json({
            message: 'Product created successfully',
            product
        })

    } catch (err) {
        console.log(err);
        res.status(400).json({
            errors: err.message
        })
    } finally {
        await cleanupUpload(req.file)
    }
}

const updateProduct = async (req, res) => {

    try{

        const { name, description, price, category, subcategory, stock } = req.body

        const product = await productModel.findById(req.params.id)

        if(product) {
            product.name = name || product.name
            product.description = description || product.description
            product.price = price ?? product.price
            product.category = category || product.category
            product.subcategory = subcategory || product.subcategory
            product.stock = stock ?? product.stock

            if(req.file) {
                const result = await cloudinary.v2.uploader.upload(req.file.path, {
                    folder: 'products'
                })
                product.imageUrl = result.secure_url
            }

            const updatedProduct = await product.save()

            res.status(200).json({
                message: 'Product updated successfully',
                updatedProduct
            })
        }else {
            res.status(404).json({
                message: 'Product not found'
            })
        }

    }catch(err) {
        console.log(err);
        res.status(500).json({
            errors: err.message
        })
    } finally {
        await cleanupUpload(req.file)
    }

}

const deleteProduct = async (req, res) => {

    try{

        const product = await  productModel.findById(req.params.id)

        if(product) {
            await product.deleteOne()
            res.status(200).json({
                message: 'Product Removed Successfully'
            })
        }else {
            res.status(404).json({
                message: 'Product not found'
            })
        }
    }catch(err) {
        console.log(err);
        res.status(500).json({
            errors: err.message
        })
    }
}


module.exports = {
    getProduct,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
}