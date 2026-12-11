// db.js
// Creates ONE shared MySQL connection pool for the whole app (Lab 6.1: mysql2/promise).
// Every model file imports this same pool, so the app never opens more connections than the pool allows.
// It also holds the CREATE TABLE statements for the 4 Provisions tables.

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

// Connection settings come from .env, so the same code works on any MySQL server
const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

// 1. USERS: restaurants (client) and the supplier (admin)
// New clients start as 'pending' until the admin approves them.
const createUsersTable = `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    business_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'client') NOT NULL DEFAULT 'client',
    approval_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    phone VARCHAR(30) NULL,
    address VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)`;

// 2. PRODUCTS: the wholesale catalog
// min_order_qty = MOQ. From bulk_tier_qty units upwards, bulk_unit_price is charged instead of unit_price.
const createProductsTable = `CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(80) NULL,
    unit VARCHAR(30) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price > 0),
    min_order_qty INT NOT NULL DEFAULT 1 CHECK (min_order_qty >= 1),
    bulk_tier_qty INT NOT NULL,
    bulk_unit_price DECIMAL(10,2) NOT NULL,
    stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    low_stock_threshold INT NOT NULL DEFAULT 10 CHECK (low_stock_threshold >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (bulk_tier_qty >= min_order_qty),
    CHECK (bulk_unit_price > 0 AND bulk_unit_price <= unit_price)
)`;

// 3. ORDERS: one row per order (one user places many orders: 1-to-many)
const createOrdersTable = `CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_id INT NOT NULL,
    status ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
    total_amount DECIMAL(12,2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES users(id)
)`;

// 4. ORDER_ITEMS: one row per product in an order.
// It links orders and products (many-to-many), like REVIEWS linked USERS and TRIPS in Lab 7.
// The price charged is copied here, so later price changes never change an old invoice.
const createOrderItemsTable = `CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price_applied DECIMAL(10,2) NOT NULL,
    is_bulk_price BOOLEAN NOT NULL DEFAULT FALSE,
    line_total DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id),
    UNIQUE (order_id, product_id)
)`;

module.exports = {
    db,
    createUsersTable,
    createProductsTable,
    createOrdersTable,
    createOrderItemsTable
};
