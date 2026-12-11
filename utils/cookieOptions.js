// utils/cookieOptions.js
// One place for the authToken cookie settings, so setting and clearing the cookie always match.

const ONE_HOUR = 60 * 60 * 1000; // keep in step with JWT_EXPIRES_IN=1h in .env

// httpOnly: JavaScript in the page cannot read the cookie (protects it from XSS)
// secure:   only sent over HTTPS (switched on when NODE_ENV=production)
// sameSite: 'strict' means the browser never sends it with requests started by other sites (CSRF protection)
const authCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: ONE_HOUR
};

// The same settings without maxAge, used by res.clearCookie() at logout
const clearAuthCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
};

// lastViewedProduct: a harmless preference cookie (just a product id), separate from authToken.
// It is still httpOnly because only the server needs to read it.
const lastViewedCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * ONE_HOUR // 1 day
};

module.exports = {
    authCookieOptions,
    clearAuthCookieOptions,
    lastViewedCookieOptions
};
