// models/userModel.js
// MVC "Model" for the users table: only SQL lives here, no request handling.
// Every query uses ? placeholders (prepared statements, Lab 8) to prevent SQL injection.

const { db } = require('../db');

// Find one user by email (used for login and for checking the admin exists).
// Returns the row or null.
const findUserByEmail = async (email) => {
    const query = `SELECT id, business_name, email, password, role, approval_status
                   FROM users WHERE email = ?`;
    const [rows] = await db.execute(query, [email]);
    return rows[0] || null;
};

// Insert a new user. The password passed in must ALREADY be a bcrypt hash.
// Returns the new user's id.
const createUser = async ({ businessName, email, passwordHash, role, approvalStatus, phone, address }) => {
    const query = `INSERT INTO users
                   (business_name, email, password, role, approval_status, phone, address)
                   VALUES (?, ?, ?, ?, ?, ?, ?)`;
    const [result] = await db.execute(query, [
        businessName,
        email,
        passwordHash,
        role,
        approvalStatus,
        phone || null,
        address || null
    ]);
    return result.insertId;
};

module.exports = {
    findUserByEmail,
    createUser
};
