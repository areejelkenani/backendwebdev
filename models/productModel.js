// models/productModel.js
// MVC "Model" for the products table: only SQL lives here.
// Every query uses ? placeholders (prepared statements) to prevent SQL injection.

const { db } = require('../db');

const PRODUCT_COLUMNS = `id, name, category, unit, unit_price, min_order_qty, bulk_tier_qty,
                         bulk_unit_price, stock_qty, low_stock_threshold, created_at`;

// Whole catalog, sorted by category then name
const getProducts = async () => {
    const [rows] = await db.execute(`SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY category, name`);
    return rows;
};

// One product, or null
const findProductById = async (id) => {
    const [rows] = await db.execute(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [id]);
    return rows[0] || null;
};

// Insert a product and return its new id
const createProduct = async (product) => {
    const query = `INSERT INTO products
                   (name, category, unit, unit_price, min_order_qty, bulk_tier_qty,
                    bulk_unit_price, stock_qty, low_stock_threshold)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const [result] = await db.execute(query, [
        product.name,
        product.category,
        product.unit,
        product.unitPrice,
        product.minOrderQty,
        product.bulkTierQty,
        product.bulkUnitPrice,
        product.stockQty,
        product.lowStockThreshold
    ]);
    return result.insertId;
};

// Replace every editable field of a product. Returns how many rows matched.
const updateProduct = async (id, product) => {
    const query = `UPDATE products
                   SET name = ?, category = ?, unit = ?, unit_price = ?, min_order_qty = ?,
                       bulk_tier_qty = ?, bulk_unit_price = ?, stock_qty = ?, low_stock_threshold = ?
                   WHERE id = ?`;
    const [result] = await db.execute(query, [
        product.name,
        product.category,
        product.unit,
        product.unitPrice,
        product.minOrderQty,
        product.bulkTierQty,
        product.bulkUnitPrice,
        product.stockQty,
        product.lowStockThreshold,
        id
    ]);
    return result.affectedRows;
};

// Delete a product. MySQL refuses if it appears in any order (foreign key), which becomes a 409.
const deleteProduct = async (id) => {
    const [result] = await db.execute('DELETE FROM products WHERE id = ?', [id]);
    return result.affectedRows;
};

// Low-stock alerts (UC06): products at or below their own threshold, emptiest first
const getLowStockProducts = async () => {
    const query = `SELECT ${PRODUCT_COLUMNS} FROM products
                   WHERE stock_qty <= low_stock_threshold
                   ORDER BY stock_qty ASC, name`;
    const [rows] = await db.execute(query);
    return rows;
};

// Sales summary (UC06) using a LEFT JOIN:
// every product appears, even one that has never been ordered (its order columns come back as NULL).
// Returns one row per product per order line. toSalesSummaryView adds the rows up per product
// and skips lines that belong to cancelled orders.
const getSalesSummary = async () => {
    const query = `SELECT p.id, p.name, p.unit, p.stock_qty,
                          oi.order_id, oi.quantity, oi.line_total, o.status
                   FROM products p
                   LEFT JOIN order_items oi ON oi.product_id = p.id
                   LEFT JOIN orders o ON o.id = oi.order_id
                   ORDER BY p.name`;
    const [rows] = await db.execute(query);
    return rows;
};

module.exports = {
    getProducts,
    findProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    getLowStockProducts,
    getSalesSummary
};
