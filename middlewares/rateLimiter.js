// middlewares/rateLimiter.js
// Slows down password guessing (brute force): at most 5 login attempts per minute from one IP address.
// The 6th attempt inside the minute gets 429 Too Many Requests. Used ONLY on POST /auth/login,
// so every other route keeps working normally (Lab 9.2).

const { rateLimit } = require('express-rate-limit');
const { logSecurityEvent } = require('../utils/securityLogger');

const loginLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => {
        logSecurityEvent('LOGIN_RATE_LIMITED', { ip: req.ip });
        return res.status(429).json({
            message: 'Too many login attempts. Please wait a minute and try again'
        });
    }
});

module.exports = {
    loginLimiter
};
