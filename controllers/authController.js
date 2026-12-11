// controllers/authController.js
// Handles sign-up, login, "who am I" and logout (UC01 and UC02).
// The session is a JWT kept ONLY in the HttpOnly authToken cookie:
// it is never put in the JSON body, in localStorage or in an Authorization header.

const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const { signToken } = require('../utils/signToken');
const { authCookieOptions, clearAuthCookieOptions } = require('../utils/cookieOptions');
const { toUserView } = require('../utils/viewModels');
const { logSecurityEvent } = require('../utils/securityLogger');
const { normalizeEmail, validateRegistration } = require('../utils/validators');

// POST /auth/register
// A restaurant signs up. The account starts as 'pending' and no cookie is given:
// the client must wait for the admin to approve it before ordering.
const register = async (req, res, next) => {
    try {
        const error = validateRegistration(req.body);
        if (error) {
            return res.status(400).json({ message: error });
        }

        const email = normalizeEmail(req.body.email);
        const existing = await userModel.findUserByEmail(email);
        if (existing) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }

        const passwordHash = await bcrypt.hash(req.body.password, 12);
        const newId = await userModel.createUser({
            businessName: req.body.businessName.trim(),
            email,
            passwordHash,
            role: 'client',          // sign-up can never create an admin
            approvalStatus: 'pending',
            phone: req.body.phone ? req.body.phone.trim() : null,
            address: req.body.address ? req.body.address.trim() : null
        });

        const user = await userModel.findUserById(newId);
        return res.status(201).json({
            message: 'Account created. You can place orders once the supplier approves your account',
            user: toUserView(user)
        });
    } catch (error) {
        return next(error);
    }
};

// POST /auth/login   (protected by loginLimiter: 5 attempts per minute)
const login = async (req, res, next) => {
    try {
        const email = normalizeEmail(req.body.email);
        const password = req.body.password;

        if (!email || typeof password !== 'string' || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await userModel.findUserByEmail(email);

        // Same message for "no such email" and "wrong password", so attackers cannot tell which emails exist
        const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;
        if (!user || !passwordMatches) {
            logSecurityEvent('LOGIN_FAILED', { email, ip: req.ip });
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        if (user.approval_status === 'rejected') {
            logSecurityEvent('LOGIN_BLOCKED_REJECTED', { userId: user.id });
            return res.status(403).json({ message: 'This account has been rejected by the supplier' });
        }

        const token = signToken(user.id, user.role);
        res.cookie('authToken', token, authCookieOptions);

        const safeUser = await userModel.findUserById(user.id);
        return res.status(200).json({
            message: 'Logged in successfully',
            user: toUserView(safeUser)
        });
    } catch (error) {
        return next(error);
    }
};

// GET /auth/me   (verifyToken runs first)
// Lets the frontend check who is logged in after a page refresh.
// The approval status is read fresh from MySQL, so a newly approved client sees it straight away.
const getMe = async (req, res, next) => {
    try {
        const user = await userModel.findUserById(req.user.id);
        if (!user) {
            res.clearCookie('authToken', clearAuthCookieOptions);
            return res.status(401).json({ message: 'Account no longer exists' });
        }
        return res.status(200).json({ user: toUserView(user) });
    } catch (error) {
        return next(error);
    }
};

// POST /auth/logout
// Clears the authToken cookie. A copied token would still be valid until it expires (1 hour),
// which is why the token lifetime is kept short.
const logout = (req, res) => {
    res.clearCookie('authToken', clearAuthCookieOptions);
    return res.status(200).json({ message: 'Logged out successfully' });
};

module.exports = {
    register,
    login,
    getMe,
    logout
};
