// middlewares/verifyToken.js
// First link in the protected-route chain: is the user logged in?
// Reads the JWT from the HttpOnly authToken cookie (never from a header or the body).
// Valid token  -> saves { id, role } in req.user and calls next()
// Missing/bad  -> 401 Unauthorized

const jwt = require('jsonwebtoken');
const { clearAuthCookieOptions } = require('../utils/cookieOptions');

const verifyToken = (req, res, next) => {
    const token = req.cookies.authToken;

    if (!token) {
        return res.status(401).json({
            message: 'Please log in first'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = { id: decoded.id, role: decoded.role };
        return next();
    } catch (error) {
        // Expired or edited token: remove it so the browser stops sending it
        res.clearCookie('authToken', clearAuthCookieOptions);
        return res.status(401).json({
            message: 'Your session has expired. Please log in again'
        });
    }
};

module.exports = {
    verifyToken
};
