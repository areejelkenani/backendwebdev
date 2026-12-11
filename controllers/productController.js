// controllers/productController.js
// Catalog browsing for every logged-in user (UC04),
// product create/edit/delete for the admin (UC05), and low-stock alerts and the sales summary (UC06).

const productModel = require('../models/productModel');
const { toProductView, toSalesSummaryView } = require('../utils/viewModels');
const { lastViewedCookieOptions } = require('../utils/cookieOptions');
const { parseId, validateProductForm, toProductValues } = require('../utils/validators');

// GET /products
const getProducts = async (req, res, next) => {
    try {
        const rows = await productModel.getProducts();
        return res.status(200).json({ products: rows.map(toProductView) });
    } catch (error) {
        return next(error);
    }
};

// GET /products/:id
// Also remembers the product in the lastViewedProduct cookie (a simple preference, not a security cookie).
const getProductById = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'Product id must be a positive whole number' });
        }
        const product = await productModel.findProductById(id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        res.cookie('lastViewedProduct', String(product.id), lastViewedCookieOptions);
        return res.status(200).json({ product: toProductView(product) });
    } catch (error) {
        return next(error);
    }
};

// GET /products/last-viewed
// Reads the preference cookie. Its value is checked like any other user input,
// because the user can change a cookie in their browser.
const getLastViewed = async (req, res, next) => {
    try {
        const id = parseId(req.cookies.lastViewedProduct);
        if (!id) {
            return res.status(404).json({ message: 'No product viewed yet' });
        }
        const product = await productModel.findProductById(id);
        if (!product) {
            res.clearCookie('lastViewedProduct', lastViewedCookieOptions);
            return res.status(404).json({ message: 'The last viewed product no longer exists' });
        }
        return res.status(200).json({ product: toProductView(product) });
    } catch (error) {
        return next(error);
    }
};

// POST /products   (admin)
const createProduct = async (req, res, next) => {
    try {
        const error = validateProductForm(req.body);
        if (error) {
            return res.status(400).json({ message: error });
        }
        const newId = await productModel.createProduct(toProductValues(req.body));
        const product = await productModel.findProductById(newId);
        return res.status(201).json({ message: 'Product created', product: toProductView(product) });
    } catch (error) {
        return next(error);
    }
};

// PUT /products/:id   (admin) - replaces all of the product's details
const updateProduct = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'Product id must be a positive whole number' });
        }
        const error = validateProductForm(req.body);
        if (error) {
            return res.status(400).json({ message: error });
        }

        const changed = await productModel.updateProduct(id, toProductValues(req.body));
        if (changed === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }
        const product = await productModel.findProductById(id);
        return res.status(200).json({ message: 'Product updated', product: toProductView(product) });
    } catch (error) {
        return next(error);
    }
};

// DELETE /products/:id   (admin)
const deleteProduct = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'Product id must be a positive whole number' });
        }
        const deleted = await productModel.deleteProduct(id);
        if (deleted === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }
        return res.status(200).json({ message: 'Product deleted' });
    } catch (error) {
        // MySQL error when the product is part of an existing order (foreign key from order_items)
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                message: 'This product appears in existing orders and cannot be deleted. Set its stock to 0 instead'
            });
        }
        return next(error);
    }
};

// GET /products/low-stock   (admin)
const getLowStock = async (req, res, next) => {
    try {
        const rows = await productModel.getLowStockProducts();
        return res.status(200).json({ count: rows.length, products: rows.map(toProductView) });
    } catch (error) {
        return next(error);
    }
};

// GET /products/sales-summary   (admin)
const getSalesSummary = async (req, res, next) => {
    try {
        const rows = await productModel.getSalesSummary();
        return res.status(200).json({ summary: rows.map(toSalesSummaryView) });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getProducts,
    getProductById,
    getLastViewed,
    createProduct,
    updateProduct,
    deleteProduct,
    getLowStock,
    getSalesSummary
};
