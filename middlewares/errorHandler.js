// middlewares/errorHandler.js
// The last two links in the middleware chain (Lecture 8).

// Runs when no route matched the request
const notFound = (req, res) => {
    return res.status(404).json({
        message: 'Route not found'
    });
};

// Error-handling middleware: Express recognises it because it has FOUR arguments.
// It logs the real error on the server but never sends stack traces or SQL to the client.
const errorHandler = (err, req, res, next) => {
    console.error(err.message);

    // express.json() could not read the body (badly written JSON)
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            message: 'Invalid JSON in request body'
        });
    }

    return res.status(500).json({
        message: 'Server error'
    });
};

module.exports = {
    notFound,
    errorHandler
};
