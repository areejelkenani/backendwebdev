// server.js
// Starts Provisions:
//   1. loads .env
//   2. creates the 4 tables if they do not exist (parents before children, because of foreign keys)
//   3. creates the single admin (supplier) account from .env if it does not exist yet
//   4. starts listening for HTTP requests
// There is no seed script: products and restaurant accounts are added through the app itself.

const dotenv = require('dotenv');
dotenv.config(); // must run first, so every other file can read process.env

const bcrypt = require('bcrypt');
const { app } = require('./index.js');
const {
    db,
    createUsersTable,
    createProductsTable,
    createOrdersTable,
    createOrderItemsTable
} = require('./db.js');
const { findUserByEmail, createUser } = require('./models/userModel');
const { validateEmail, validatePassword } = require('./utils/validators');

// Creates the admin account from ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env
async function createAdminIfMissing() {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';
    const name = (process.env.ADMIN_NAME || 'Provisions Supplier').trim();

    // The admin must follow the same email and password rules as everyone else
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    if (emailError || passwordError) {
        console.error('Admin not created. Check ADMIN_EMAIL and ADMIN_PASSWORD in .env:', emailError || passwordError);
        return;
    }

    const existing = await findUserByEmail(email);
    if (existing) {
        console.log('Admin account already exists.');
        return;
    }

    const passwordHash = await bcrypt.hash(password, 12); // 12 salt rounds (Lab 8)
    await createUser({
        businessName: name,
        email,
        passwordHash,
        role: 'admin',
        approvalStatus: 'approved'
    });
    console.log(`Admin account created for ${email}.`);
}

async function startServer() {
    try {
        await db.query(createUsersTable);
        console.log('users table ready.');

        await db.query(createProductsTable);
        console.log('products table ready.');

        await db.query(createOrdersTable);
        console.log('orders table ready.');

        await db.query(createOrderItemsTable);
        console.log('order_items table ready.');

        await createAdminIfMissing();

        const port = Number(process.env.PORT) || 5000;
        app.listen(port, () => {
            console.log(`Provisions API running at http://127.0.0.1:${port}`);
        });
    } catch (error) {
        console.error('Error starting the server:', error.message);
        process.exitCode = 1;
        await db.end();
    }
}

startServer();
