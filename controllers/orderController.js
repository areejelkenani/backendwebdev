// controllers/orderController.js
// Thin controller: reads the request, calls the order service or model, and sends the response.
// The business rules themselves are in services/orderService.js.

const orderService = require('../services/orderService');
const orderModel = require('../models/orderModel');
const { toOrderSummaryView } = require('../utils/viewModels');
const { parseId, validateOrderItems, ORDER_STATUSES } = require('../utils/validators');

// Sends an httpError from the service as JSON; any other error goes to the error handler (500)
const handleError = (error, res, next) => {
    if (error.status) {
        return res.status(error.status).json({ message: error.message });
    }
    return next(error);
};

// POST /orders   (approved clients)   body: { "items": [ { "productId": 1, "quantity": 48 } ] }
const createOrder = async (req, res, next) => {
    try {
        const error = validateOrderItems(req.body.items);
        if (error) {
            return res.status(400).json({ message: error });
        }

        const items = req.body.items.map((item) => ({
            productId: Number(item.productId),
            quantity: Number(item.quantity)
        }));

        const orderId = await orderService.placeOrder(req.user.id, items);
        const invoice = await orderService.getInvoice(orderId, req.user);
        return res.status(201).json({ message: 'Order placed', invoice });
    } catch (error) {
        return handleError(error, res, next);
    }
};

// GET /orders   clients see only their own orders, the admin sees every order
const getOrders = async (req, res, next) => {
    try {
        const rows = req.user.role === 'admin'
            ? await orderModel.getAllOrders()
            : await orderModel.getOrdersForClient(req.user.id);
        return res.status(200).json({ orders: rows.map(toOrderSummaryView) });
    } catch (error) {
        return next(error);
    }
};

// GET /orders/:id   one order with its items (same ownership rule as the invoice)
const getOrderById = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'Order id must be a positive whole number' });
        }
        const invoice = await orderService.getInvoice(id, req.user);
        return res.status(200).json({ order: invoice });
    } catch (error) {
        return handleError(error, res, next);
    }
};

// GET /orders/:id/invoice
const getInvoice = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'Order id must be a positive whole number' });
        }
        const invoice = await orderService.getInvoice(id, req.user);
        return res.status(200).json({ invoice });
    } catch (error) {
        return handleError(error, res, next);
    }
};

// PATCH /orders/:id/status   (admin)   body: { "status": "confirmed" }
const updateStatus = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'Order id must be a positive whole number' });
        }
        const status = req.body.status;
        if (!ORDER_STATUSES.includes(status)) {
            return res.status(400).json({
                message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`
            });
        }

        const result = await orderService.updateOrderStatus(id, status);
        const message = status === 'cancelled'
            ? 'Order cancelled and stock restored'
            : `Order status changed from ${result.previousStatus} to ${status}`;
        return res.status(200).json({ message, ...result });
    } catch (error) {
        return handleError(error, res, next);
    }
};

module.exports = {
    createOrder,
    getOrders,
    getOrderById,
    getInvoice,
    updateStatus
};
