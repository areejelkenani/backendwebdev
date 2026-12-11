// models/orderModel.js
// MVC "Model" for the orders and order_items tables: only SQL lives here.
// Functions whose first argument is `conn` run inside a transaction opened by the order service,
// so they use that one connection instead of the shared pool.

const { db } = require('../db');

// ---------- Queries used inside a transaction ----------

// Locks the requested products until the transaction ends (SELECT ... FOR UPDATE),
// so two orders can never take the same stock at the same time.
// Rows are locked in id order, which stops two orders from waiting on each other (deadlock).
// The ? placeholders are built from the NUMBER of ids only; the ids themselves are still sent as values.
const lockProductsByIds = async (conn, productIds) => {
    const placeholders = productIds.map(() => '?').join(', ');
    const query = `SELECT id, name, unit, unit_price, min_order_qty, bulk_tier_qty, bulk_unit_price, stock_qty
                   FROM products
                   WHERE id IN (${placeholders})
                   ORDER BY id
                   FOR UPDATE`;
    const [rows] = await conn.execute(query, productIds);
    return rows;
};

// Creates the order row and returns its id
const insertOrder = async (conn, clientId, totalAmount) => {
    const [result] = await conn.execute(
        'INSERT INTO orders (client_id, status, total_amount) VALUES (?, ?, ?)',
        [clientId, 'pending', totalAmount]
    );
    return result.insertId;
};

// Saves one line of the order, with the price that was actually charged
const insertOrderItem = async (conn, orderId, line) => {
    const query = `INSERT INTO order_items
                   (order_id, product_id, quantity, unit_price_applied, is_bulk_price, line_total)
                   VALUES (?, ?, ?, ?, ?, ?)`;
    await conn.execute(query, [
        orderId,
        line.productId,
        line.quantity,
        line.unitPriceApplied,
        line.isBulkPrice ? 1 : 0, // MySQL stores BOOLEAN as 1 (true) or 0 (false)
        line.lineTotal
    ]);
};

// Reserves stock for one product
const decreaseStock = async (conn, productId, quantity) => {
    await conn.execute('UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?', [quantity, productId]);
};

// Locks one order so two status changes cannot happen at the same time. Returns the row or null.
const lockOrderById = async (conn, orderId) => {
    const [rows] = await conn.execute(
        'SELECT id, client_id, status FROM orders WHERE id = ? FOR UPDATE',
        [orderId]
    );
    return rows[0] || null;
};

// Gives back the stock of every product in a cancelled order (INNER JOIN between products and order_items)
const restoreStockForOrder = async (conn, orderId) => {
    const query = `UPDATE products p
                   INNER JOIN order_items oi ON oi.product_id = p.id
                   SET p.stock_qty = p.stock_qty + oi.quantity
                   WHERE oi.order_id = ?`;
    await conn.execute(query, [orderId]);
};

const setOrderStatus = async (conn, orderId, status) => {
    await conn.execute('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
};

// ---------- Normal queries (no transaction needed) ----------

// One client's orders, newest first, with how many products each contains
const getOrdersForClient = async (clientId) => {
    const query = `SELECT o.id, o.client_id, o.status, o.total_amount, o.created_at, o.updated_at,
                          COUNT(oi.id) AS item_count
                   FROM orders o
                   INNER JOIN order_items oi ON oi.order_id = o.id
                   WHERE o.client_id = ?
                   GROUP BY o.id, o.client_id, o.status, o.total_amount, o.created_at, o.updated_at
                   ORDER BY o.created_at DESC`;
    const [rows] = await db.execute(query, [clientId]);
    return rows;
};

// Every order (admin), newest first, with the restaurant's name from the users table
const getAllOrders = async () => {
    const query = `SELECT o.id, o.client_id, u.business_name, o.status, o.total_amount, o.created_at, o.updated_at,
                          COUNT(oi.id) AS item_count
                   FROM orders o
                   INNER JOIN users u ON u.id = o.client_id
                   INNER JOIN order_items oi ON oi.order_id = o.id
                   GROUP BY o.id, o.client_id, u.business_name, o.status, o.total_amount, o.created_at, o.updated_at
                   ORDER BY o.created_at DESC`;
    const [rows] = await db.execute(query);
    return rows;
};

// Everything needed for an invoice: an INNER JOIN across all four tables.
// Returns one row per product in the order (empty array if the order does not exist).
const getInvoiceRows = async (orderId) => {
    const query = `SELECT o.id AS order_id, o.status, o.total_amount, o.created_at, o.updated_at,
                          u.id AS client_id, u.business_name, u.email, u.phone, u.address,
                          p.id AS product_id, p.name AS product_name, p.unit,
                          oi.quantity, oi.unit_price_applied, oi.is_bulk_price, oi.line_total
                   FROM orders o
                   INNER JOIN users u ON u.id = o.client_id
                   INNER JOIN order_items oi ON oi.order_id = o.id
                   INNER JOIN products p ON p.id = oi.product_id
                   WHERE o.id = ?
                   ORDER BY p.name`;
    const [rows] = await db.execute(query, [orderId]);
    return rows;
};

module.exports = {
    lockProductsByIds,
    insertOrder,
    insertOrderItem,
    decreaseStock,
    lockOrderById,
    restoreStockForOrder,
    setOrderStatus,
    getOrdersForClient,
    getAllOrders,
    getInvoiceRows
};
