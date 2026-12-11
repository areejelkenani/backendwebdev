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
const { verifyRole } = require('../middlewares/verifyRole');

const router = express.Router();

router.use(verifyToken);

router.get('/', getProducts);
router.get('/low-stock', verifyRole('admin'), getLowStock);
router.get('/sales-summary', verifyRole('admin'), getSalesSummary);
router.get('/last-viewed', getLastViewed);
router.get('/:id', getProductById);

router.post('/', verifyRole('admin'), createProduct);
router.put('/:id', verifyRole('admin'), updateProduct);
router.delete('/:id', verifyRole('admin'), deleteProduct);

module.exports = router;
