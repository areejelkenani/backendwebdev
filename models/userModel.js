// models/userModel.js
// MVC "Model" for the users table: only SQL lives here, no request handling.
// Every query uses ? placeholders (prepared statements, Lab 8) to prevent SQL injection.
// Only findUserByEmail returns the password hash, because login needs it. Every other query leaves it out.

const { db } = require('../db');

// Columns that are safe to send back (no password)
const SAFE_COLUMNS = 'id, business_name, email, role, approval_status, phone, address, created_at';

// Used for login and duplicate-email checks. Returns the row (with password hash) or null.
const findUserByEmail = async (email) => {
    const query = `SELECT id, business_name, email, password, role, approval_status
                   FROM users WHERE email = ?`;
    const [rows] = await db.execute(query, [email]);
    return rows[0] || null;
};

// Returns one user without the password, or null
const findUserById = async (id) => {
    const query = `SELECT ${SAFE_COLUMNS} FROM users WHERE id = ?`;
    const [rows] = await db.execute(query, [id]);
    return rows[0] || null;
};

// All users, newest first. If status is given (e.g. 'pending'), only users with that approval status.
const getUsers = async (status) => {
    if (status) {
        const query = `SELECT ${SAFE_COLUMNS} FROM users WHERE approval_status = ? ORDER BY created_at DESC`;
        const [rows] = await db.execute(query, [status]);
        return rows;
    }
    const [rows] = await db.execute(`SELECT ${SAFE_COLUMNS} FROM users ORDER BY created_at DESC`);
    return rows;
};

// Insert a new user. passwordHash must ALREADY be a bcrypt hash. Returns the new id.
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

// Admin edit of a user's details (not the password). Returns how many rows changed.
const updateUser = async (id, { businessName, email, role, approvalStatus, phone, address }) => {
    const query = `UPDATE users
                   SET business_name = ?, email = ?, role = ?, approval_status = ?, phone = ?, address = ?
                   WHERE id = ?`;
    const [result] = await db.execute(query, [
        businessName,
        email,
        role,
        approvalStatus,
        phone || null,
        address || null,
        id
    ]);
    return result.affectedRows;
};

// Replace a user's password with a new bcrypt hash
const updatePassword = async (id, passwordHash) => {
    const [result] = await db.execute('UPDATE users SET password = ? WHERE id = ?', [passwordHash, id]);
    return result.affectedRows;
};

// Approve or reject a client (UC03)
const updateApprovalStatus = async (id, status) => {
    const [result] = await db.execute('UPDATE users SET approval_status = ? WHERE id = ?', [status, id]);
    return result.affectedRows;
};

// Delete a user. MySQL refuses if the user has orders (foreign key), which the controller turns into 409.
const deleteUser = async (id) => {
    const [result] = await db.execute('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows;
};

module.exports = {
    findUserByEmail,
    findUserById,
    getUsers,
    createUser,
    updateUser,
    updatePassword,
    updateApprovalStatus,
    deleteUser
};
