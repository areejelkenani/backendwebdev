// routes/productRoutes.js
// URLs under /products. Every route needs a logged-in user (verifyToken).
// Viewing is open to clients and the admin; changing products and the reports are admin-only.
// Fixed paths (/low-stock, /sales-summary, /last-viewed) must come BEFORE /:id,
// otherwise Express would treat "low-stock" as a product id.

const express = require('express');
const {
    getProducts,
    getProductById,
    getLastViewed,
    createProduct,
    updateProduct,
    deleteProduct,
    getLowStock,
    getSalesSummary
} = require('../controllers/productController');
const { verifyToken } = require('../middlewares/verifyToken');
const { verifyAdmin } = require('../middlewares/verifyRole');

const router = express.Router();

router.use(verifyToken);

router.get('/', getProducts);
router.get('/low-stock', verifyAdmin, getLowStock);
router.get('/sales-summary', verifyAdmin, getSalesSummary);
router.get('/last-viewed', getLastViewed);
router.get('/:id', getProductById);

router.post('/', verifyAdmin, createProduct);
router.put('/:id', verifyAdmin, updateProduct);
router.delete('/:id', verifyAdmin, deleteProduct);

module.exports = router;
