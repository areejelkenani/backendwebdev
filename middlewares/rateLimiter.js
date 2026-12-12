// middlewares/rateLimiter.js
// Slows down password guessing (brute force): at most 5 login attempts per minute from one IP address.
// The 6th attempt inside the minute gets 429 Too Many Requests. Used ONLY on POST /auth/login,
// so every other route keeps working normally (Lab 9.2).

const { rateLimit } = require('express-rate-limit');

const loginLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // 5 login attempts from one IP address in that minute
    message: {
        message: 'Too many login attempts. Please wait a minute and try again'
    }
});

module.exports = {
    loginLimiter
};
