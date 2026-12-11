// controllers/userController.js
// Admin-only user management: list, view, create, edit, delete (UC11) and approve/reject clients (UC03).
// The route file runs verifyToken and verifyRole('admin') before every function here.

const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const { toUserView } = require('../utils/viewModels');
const { logSecurityEvent } = require('../utils/securityLogger');
const {
    APPROVAL_STATUSES,
    normalizeEmail,
    parseId,
    validateUserForm
} = require('../utils/validators');

// GET /users            -> all users
// GET /users?status=pending -> only users waiting for approval
const getUsers = async (req, res, next) => {
    try {
        const status = req.query.status;
        if (status && !APPROVAL_STATUSES.includes(status)) {
            return res.status(400).json({ message: 'Status must be pending, approved or rejected' });
        }
        const rows = await userModel.getUsers(status);
        return res.status(200).json({ users: rows.map(toUserView) });
    } catch (error) {
        return next(error);
    }
};

// GET /users/:id
const getUserById = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'User id must be a positive whole number' });
        }
        const user = await userModel.findUserById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        return res.status(200).json({ user: toUserView(user) });
    } catch (error) {
        return next(error);
    }
};

// POST /users
// The admin creates an account directly (for example, a client they have already checked).
const createUser = async (req, res, next) => {
    try {
        const error = validateUserForm(req.body, true);
        if (error) {
            return res.status(400).json({ message: error });
        }

        const email = normalizeEmail(req.body.email);
        if (await userModel.findUserByEmail(email)) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }

        const passwordHash = await bcrypt.hash(req.body.password, 12);
        const newId = await userModel.createUser({
            businessName: req.body.businessName.trim(),
            email,
            passwordHash,
            role: req.body.role,
            approvalStatus: req.body.approvalStatus,
            phone: req.body.phone ? req.body.phone.trim() : null,
            address: req.body.address ? req.body.address.trim() : null
        });

        const user = await userModel.findUserById(newId);
        return res.status(201).json({ message: 'User created', user: toUserView(user) });
    } catch (error) {
        return next(error);
    }
};

// PUT /users/:id
// Replaces the user's details. The password changes only if a new one is sent.
const updateUser = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'User id must be a positive whole number' });
        }

        const error = validateUserForm(req.body, false);
        if (error) {
            return res.status(400).json({ message: error });
        }

        const existing = await userModel.findUserById(id);
        if (!existing) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Stops the admin from accidentally removing their own admin access
        if (id === req.user.id && req.body.role !== 'admin') {
            return res.status(409).json({ message: 'You cannot remove your own admin role' });
        }

        const email = normalizeEmail(req.body.email);
        const sameEmailUser = await userModel.findUserByEmail(email);
        if (sameEmailUser && sameEmailUser.id !== id) {
            return res.status(409).json({ message: 'Another account already uses this email' });
        }

        await userModel.updateUser(id, {
            businessName: req.body.businessName.trim(),
            email,
            role: req.body.role,
            approvalStatus: req.body.approvalStatus,
            phone: req.body.phone ? req.body.phone.trim() : null,
            address: req.body.address ? req.body.address.trim() : null
        });

        if (req.body.password) {
            const passwordHash = await bcrypt.hash(req.body.password, 12);
            await userModel.updatePassword(id, passwordHash);
        }

        const user = await userModel.findUserById(id);
        return res.status(200).json({ message: 'User updated', user: toUserView(user) });
    } catch (error) {
        return next(error);
    }
};

// PATCH /users/:id/approval   body: { "status": "approved" } or { "status": "rejected" }   (UC03)
const updateApproval = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'User id must be a positive whole number' });
        }

        const status = req.body.status;
        if (status !== 'approved' && status !== 'rejected') {
            return res.status(400).json({ message: 'Status must be approved or rejected' });
        }

        const user = await userModel.findUserById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        if (user.role !== 'client') {
            return res.status(409).json({ message: 'Only client accounts need approval' });
        }
        if (user.approval_status !== 'pending') {
            return res.status(409).json({ message: `This account is already ${user.approval_status}` });
        }

        await userModel.updateApprovalStatus(id, status);
        logSecurityEvent('CLIENT_APPROVAL', { adminId: req.user.id, clientId: id, decision: status });

        const updated = await userModel.findUserById(id);
        return res.status(200).json({
            message: `Client ${status}`,
            user: toUserView(updated)
        });
    } catch (error) {
        return next(error);
    }
};

// DELETE /users/:id
const deleteUser = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: 'User id must be a positive whole number' });
        }
        if (id === req.user.id) {
            return res.status(409).json({ message: 'You cannot delete your own account' });
        }

        const deleted = await userModel.deleteUser(id);
        if (deleted === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        return res.status(200).json({ message: 'User deleted' });
    } catch (error) {
        // MySQL error when the user still has orders (foreign key from orders.client_id)
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                message: 'This user has orders and cannot be deleted. Reject the account instead'
            });
        }
        return next(error);
    }
};

module.exports = {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    updateApproval,
    deleteUser
};
