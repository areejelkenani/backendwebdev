# Provisions – Backend API

Provisions is a B2B wholesale food supplier platform. Restaurants (clients) register, wait for the supplier's approval, and then place bulk orders from a wholesale catalog. The supplier (admin) approves restaurants, manages products and stock, sees low-stock alerts and moves orders from pending to delivered.

This repository is the **REST API**, built with Node.js, Express and MySQL. The pages that use it are in the [frontendwebdev](https://github.com/areejelkenani/frontendwebdev) repository.

Module: KH5041CMD – The Internet and Web Technologies · Author: Areej Elkenani

## Features

- **Restaurant sign-up with approval** – new accounts start as `pending`; only approved restaurants can order.
- **Secure login** – bcrypt-hashed passwords and a JWT kept only in an HttpOnly `authToken` cookie (SameSite Strict, Secure over HTTPS, 1 hour).
- **Role-based access** – `verifyToken` (401) and `verifyRole` (403) middleware; clients can only see their own orders and invoices.
- **Wholesale pricing** – every product has a minimum order quantity (MOQ) and a cheaper bulk price from a set quantity.
- **Stock reservation** – each order is checked and saved inside one MySQL transaction; not enough stock returns `409 Conflict` and nothing is saved.
- **Order status updates** – pending → confirmed → shipped → delivered, or cancelled (which returns the stock).
- **Invoices** – an INNER JOIN across all four tables, showing the price type (bulk or standard) of every line.
- **Low-stock alerts and a sales summary** – the summary uses a LEFT JOIN so never-ordered products still appear.
- **Login rate limit** – 5 attempts per minute, then `429`.
- **Security logging** – failed logins, blocked access and approval decisions are logged.

## Third-party packages

| Package | Version | Used for |
| --- | --- | --- |
| express | ^5.3.0 | Web server and routing |
| mysql2 | ^3.24.6 | MySQL connection pool, prepared statements and transactions |
| dotenv | ^18.0.9 | Loading settings and secrets from `.env` |
| bcrypt | ^6.0.0 | Hashing passwords (12 salt rounds) |
| jsonwebtoken | ^9.0.3 | Creating and checking the session token |
| cookie-parser | ^1.4.7 | Reading the `authToken` and `lastViewedProduct` cookies |
| express-rate-limit | ^8.7.4 | Limiting login attempts |
| cors | ^2.8.6 | Allowing only the frontend's address, with cookies |

## Project structure

```text
server.js          starts the app: creates the tables and the admin account, then listens
index.js           Express app: middleware chain and routes
db.js              shared MySQL pool and CREATE TABLE statements
routes/            URL -> middleware -> controller
controllers/       read the request, call a model or service, send the response
services/          orderService.js: MOQ, bulk pricing, stock transactions, invoices
models/            SQL queries (users, products, orders)
middlewares/       verifyToken, verifyRole, requireApproved, rateLimiter, errorHandler
utils/             validators, view models, cookie settings, security logger
```

## Setup

You need **Node.js** and **MySQL Server** (with MySQL Workbench).

1. **Create the database** in MySQL Workbench:
   ```sql
   CREATE DATABASE IF NOT EXISTS provisions_db;
   ```
2. **Install the packages:**
   ```
   npm install
   ```
3. **Create your `.env` file** from the template:
   ```
   copy .env.example .env
   ```
   Then open `.env` and fill in `DB_PASSWORD` (your MySQL password), a long random `JWT_SECRET`, and the `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the supplier account. The `.env` file is listed in `.gitignore` and is never committed.
4. **Start the server:**
   ```
   npm start
   ```
   On the first start it creates the four tables (`users`, `products`, `orders`, `order_items`) and the admin account. The API runs at `http://127.0.0.1:5000`.

## Main endpoints

| Method and URL | Who |
| --- | --- |
| `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | Everyone / logged-in users |
| `GET /products`, `GET /products/:id`, `GET /products/last-viewed` | Logged-in users |
| `POST /products`, `PUT /products/:id`, `DELETE /products/:id` | Admin |
| `GET /products/low-stock`, `GET /products/sales-summary` | Admin |
| `POST /orders` | Approved clients |
| `GET /orders`, `GET /orders/:id`, `GET /orders/:id/invoice` | Order owner or admin |
| `PATCH /orders/:id/status` | Admin |
| `GET /users`, `POST /users`, `GET/PUT/DELETE /users/:id`, `PATCH /users/:id/approval` | Admin |

All requests and responses use JSON.

## Testing

The API was tested with **Postman**. Postman keeps the `authToken` cookie after logging in, so protected routes can be tested as the admin, an approved restaurant and a pending restaurant. Each endpoint was tested for its success case and its error cases (`400`, `401`, `403`, `404`, `409` and `429`).
