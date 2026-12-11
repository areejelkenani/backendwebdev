// routes/orderRoutes.js
// URLs under /orders. Every route needs a logged-in user.
// Placing an order: verifyToken -> verifyRole('client') -> requireApproved -> controller
// Changing status:  verifyToken -> verifyRole('admin') -> controller
// Viewing orders and invoices: any logged-in user; the service checks the client owns the order.

const express = require('express');
const {
    createOrder,
    getOrders,
    getOrderById,
    getInvoice,
    updateStatus
} = require('../controllers/orderController');
const { verifyToken } = require('../middlewares/verifyToken');
const { verifyRole } = require('../middlewares/verifyRole');
const { requireApproved } = require('../middlewares/requireApproved');

const router = express.Router();

router.use(verifyToken);

router.post('/', verifyRole('client'), requireApproved, createOrder);
router.get('/', getOrders);
router.get('/:id/invoice', getInvoice);
router.get('/:id', getOrderById);
router.patch('/:id/status', verifyRole('admin'), updateStatus);

module.exports = router;
