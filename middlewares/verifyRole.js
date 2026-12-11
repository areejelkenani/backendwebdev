// middlewares/verifyRole.js
// Second link in the protected-route chain: is this user ALLOWED to do this?
// Always runs after verifyToken, which has already filled in req.user.
// Usage in a route file: verifyRole('admin')  or  verifyRole('admin', 'client')
// Allowed -> next()      Not allowed -> 403 Forbidden (and the attempt is logged)

const { logSecurityEvent } = require('../utils/securityLogger');

const verifyRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            logSecurityEvent('ACCESS_DENIED', {
                userId: req.user ? req.user.id : null,
                role: req.user ? req.user.role : null,
                method: req.method,
                path: req.originalUrl
            });
            return res.status(403).json({
                message: 'You do not have permission to do this'
            });
        }
        return next();
    };
};

module.exports = {
    verifyRole
};
