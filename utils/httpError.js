// utils/httpError.js
// Creates an Error that also carries an HTTP status code (e.g. 400, 404, 409).
// The order service throws these when a business rule fails, and the controller
// turns them into a JSON response with that status.

const httpError = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

module.exports = {
    httpError
};
