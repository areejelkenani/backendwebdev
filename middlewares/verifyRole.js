// middlewares/verifyRole.js
// Second link in the protected-route chain: is this user ALLOWED to do this?
// Always runs after verifyToken, which has already filled in req.user.
// verifyAdmin  -> only the supplier (admin) can continue
// verifyClient -> only a restaurant (client) can continue
// Allowed -> next()      Not allowed -> 403 Forbidden (and the attempt is logged)

const { logSecurityEvent } = require('../utils/securityLogger');

// Writes the refused attempt to the security log and sends 403
const denyAccess = (req, res) => {
    logSecurityEvent('ACCESS_DENIED', {
        userId: req.user ? req.user.id : null,
        role: req.user ? req.user.role : null,
        method: req.method,
        path: req.originalUrl
    });
    return res.status(403).json({
        message: 'You do not have permission to do this'
    });
};

const verifyAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return denyAccess(req, res);
    }
    return next();
};

const verifyClient = (req, res, next) => {
    if (!req.user || req.user.role !== 'client') {
        return denyAccess(req, res);
    }
    return next();
};

module.exports = {
    verifyAdmin,
    verifyClient
};
