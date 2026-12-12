# Provisions – Backend

I built this API for Provisions, a website where restaurants order food in bulk from a supplier. A restaurant signs up and waits for the supplier to approve it. After approval, it can place bulk orders and see its invoices. The supplier approves restaurants, manages products and stock, and updates orders.

## Packages

express, mysql2, dotenv, bcrypt, jsonwebtoken, cookie-parser, express-rate-limit, cors

## How to run

1. In MySQL Workbench, run `CREATE DATABASE provisions_db;`
2. Copy `.env.example` to `.env` and add your MySQL password, a JWT secret and the admin login.
3. Run `npm install`, then `npm start`. The API runs on `http://127.0.0.1:5000`.

## Testing

I tested every endpoint in Postman.
