// middlewares/requireApproved.js
// Third link in the chain for placing orders: the client's account must be APPROVED.
// The status is read fresh from MySQL (not from the token), so a client approved
// after logging in can order straight away, and a rejected client is stopped at once.

const userModel = require('../models/userModel');
const { logSecurityEvent } = require('../utils/securityLogger');

const requireApproved = async (req, res, next) => {
    try {
        const user = await userModel.findUserById(req.user.id);

        if (!user || user.approval_status !== 'approved') {
            logSecurityEvent('ORDER_BLOCKED_NOT_APPROVED', {
                userId: req.user.id,
                status: user ? user.approval_status : 'missing'
            });
            return res.status(403).json({
                message: 'Your account is awaiting approval by the supplier'
            });
        }
        return next();
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    requireApproved
};
