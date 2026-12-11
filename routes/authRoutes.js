// routes/authRoutes.js
// URLs under /auth. Only /me needs a logged-in user; login also passes through the rate limiter.

const express = require('express');
const { register, login, getMe, logout } = require('../controllers/authController');
const { verifyToken } = require('../middlewares/verifyToken');
const { loginLimiter } = require('../middlewares/rateLimiter');

const router = express.Router();

router.post('/register', register);
router.post('/login', loginLimiter, login);
router.get('/me', verifyToken, getMe);
router.post('/logout', logout);

module.exports = router;
