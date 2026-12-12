// services/orderService.js
// Service Layer: every business rule about orders lives here, in one place:
//   - minimum order quantity (MOQ) checks
//   - bulk-tier pricing
//   - stock reservation inside a MySQL transaction, and stock restoration on cancel
//   - allowed order status changes
//   - building the invoice
// Controllers only read the request, call these functions and send the response.

const { db } = require('../db');
const orderModel = require('../models/orderModel');
const { httpError } = require('../utils/httpError');
const { toInvoiceView } = require('../utils/viewModels');
const { logSecurityEvent } = require('../utils/securityLogger');

// Which status can follow which. Delivered and cancelled orders are final.
const ALLOWED_STATUS_CHANGES = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: []
};

// ---------- Pricing rules (small functions, easy to explain) ----------

// Money is calculated in whole cents so decimals never drift (2.10 x 48 = 100.80 exactly)
const toCents = (amount) => Math.round(Number(amount) * 100);

// Returns an error message if the quantity is below the product's MOQ, otherwise null
const checkMinimumOrder = (product, quantity) => {
    if (quantity < product.min_order_qty) {
        return `${product.name} has a minimum order of ${product.min_order_qty} (${product.unit})`;
    }
    return null;
};

// Bulk-tier pricing: from bulk_tier_qty units upwards, the cheaper bulk price applies to every unit
const getUnitPrice = (product, quantity) => {
    const isBulkPrice = quantity >= product.bulk_tier_qty;
    const unitPrice = isBulkPrice ? Number(product.bulk_unit_price) : Number(product.unit_price);
    return { unitPrice, isBulkPrice };
};

// Works out one order line: price per unit, whether it was the bulk price, and the line total
const calculateLine = (product, quantity) => {
    const { unitPrice, isBulkPrice } = getUnitPrice(product, quantity);
    const lineTotalCents = toCents(unitPrice) * quantity;
    return {
        productId: product.id,
        quantity,
        unitPriceApplied: unitPrice,
        isBulkPrice,
        lineTotal: lineTotalCents / 100
    };
};

// Adds up the line totals (in cents, then back to pounds/dollars)
const calculateOrderTotal = (lines) => {
    let totalCents = 0;
    for (const line of lines) {
        totalCents = totalCents + toCents(line.lineTotal);
    }
    return totalCents / 100;
};

// ---------- Placing an order (UC07) ----------

// items: [{ productId, quantity }, ...] already checked by the validator.
// Everything happens in ONE transaction: either the order is saved AND the stock is reserved,
// or nothing changes at all (Lecture 5: a transaction is completed fully or cancelled completely).
const placeOrder = async (clientId, items) => {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const productIds = items.map((item) => item.productId);
        const products = await orderModel.lockProductsByIds(conn, productIds);

        // Every requested product must exist
        if (products.length !== productIds.length) {
            throw httpError(404, 'One or more products in the order do not exist');
        }

        const lines = [];
        for (const item of items) {
            const product = products.find((p) => p.id === item.productId);

            const moqError = checkMinimumOrder(product, item.quantity);
            if (moqError) {
                throw httpError(400, moqError);
            }

            if (item.quantity > product.stock_qty) {
                throw httpError(409, `Not enough stock for ${product.name}: ${product.stock_qty} available, ${item.quantity} requested`);
            }

            lines.push(calculateLine(product, item.quantity));
        }

        const total = calculateOrderTotal(lines);
        const orderId = await orderModel.insertOrder(conn, clientId, total);

        for (const line of lines) {
            await orderModel.insertOrderItem(conn, orderId, line);
            await orderModel.decreaseStock(conn, line.productId, line.quantity);
        }

        await conn.commit();
        return orderId;
    } catch (error) {
        await conn.rollback(); // undo everything done in this transaction
        throw error;
    } finally {
        conn.release(); // always give the connection back to the pool
    }
};

// ---------- Changing an order's status (UC09) ----------

// Cancelling puts the reserved stock back, in the same transaction as the status change.
const updateOrderStatus = async (orderId, newStatus) => {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const order = await orderModel.lockOrderById(conn, orderId);
        if (!order) {
            throw httpError(404, 'Order not found');
        }

        const allowed = ALLOWED_STATUS_CHANGES[order.status];
        if (!allowed.includes(newStatus)) {
            throw httpError(409, `An order that is ${order.status} cannot be changed to ${newStatus}`);
        }

        if (newStatus === 'cancelled') {
            await orderModel.restoreStockForOrder(conn, orderId);
        }
        await orderModel.setOrderStatus(conn, orderId, newStatus);

        await conn.commit();
        return { orderId, previousStatus: order.status, status: newStatus };
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

// ---------- Invoice (UC10) ----------

// Clients may only see their own orders. Another client's order answers 404 (not 403),
// so nobody can find out which order numbers exist.
const getInvoice = async (orderId, user) => {
    const rows = await orderModel.getInvoiceRows(orderId);
    if (rows.length === 0) {
        throw httpError(404, 'Order not found');
    }
    if (user.role === 'client' && rows[0].client_id !== user.id) {
        logSecurityEvent('ORDER_ACCESS_DENIED', { userId: user.id, orderId });
        throw httpError(404, 'Order not found');
    }
    return toInvoiceView(rows);
};

module.exports = {
    ALLOWED_STATUS_CHANGES,
    checkMinimumOrder,
    getUnitPrice,
    calculateLine,
    calculateOrderTotal,
    placeOrder,
    updateOrderStatus,
    getInvoice
};
