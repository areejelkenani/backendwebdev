// utils/signToken.js
// Creates the JWT stored in the authToken cookie.
// It holds only the user's id and role, never the password or other personal data.

const jwt = require('jsonwebtoken');

const signToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });
};

module.exports = {
    signToken
};
