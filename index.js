// index.js
// Builds the Express app and its middleware chain (Lab 5.2, Lectures 6 and 8).
// Each middleware either passes the request on with next() or ends it with a response.
// Order: JSON body parser -> CORS -> cookie parser -> routes -> 404 -> error handler

const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();

// Built-in middleware: reads JSON request bodies into req.body
app.use(express.json());

// If a request has no body at all, Express leaves req.body undefined.
// Setting it to an empty object means the validators reply with a clear 400 instead of crashing.
app.use((req, res, next) => {
    if (req.body === undefined) {
        req.body = {};
    }
    return next();
});

// Third-party middleware: only the frontend's address may call the API,
// and credentials: true lets the browser send the authToken cookie
app.use(cors({
    origin: process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5500',
    credentials: true
}));

// Third-party middleware: reads cookies into req.cookies
app.use(cookieParser());

// Simple check that the API is running
app.get('/', (req, res) => {
    return res.status(200).json({ message: 'Provisions API is running' });
});

// Feature routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);

// Any URL that matched no route
app.use(notFound);

// Error-handling middleware must be last (it has 4 arguments)
app.use(errorHandler);

module.exports = {
    app
};
