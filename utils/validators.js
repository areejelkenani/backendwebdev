// utils/validators.js
// Server-side input checks. Every check returns an error message (string) or null when the value is fine.
// The frontend also checks inputs, but only these server checks can be trusted.

const ROLES = ['admin', 'client'];
const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'];

// Emails are stored trimmed and in lower case, so "Chef@Cafe.com" and "chef@cafe.com" are the same account
const normalizeEmail = (email) => {
    if (typeof email !== 'string') return '';
    return email.trim().toLowerCase();
};

const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email);
};

// 8+ characters with at least one lower case, upper case, number and special character
const isStrongPassword = (password) => {
    if (typeof password !== 'string') return false;
    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    return passRegex.test(password);
};

const validateEmail = (email) => {
    if (!email) return 'Email is required';
    if (!isValidEmail(email)) return 'Invalid email format';
    return null;
};

const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (!isStrongPassword(password)) {
        return 'Password must have 8+ characters, upper case, lower case, a number and a special character';
    }
    return null;
};

// A required text field: must be a non-empty string no longer than maxLength
const validateText = (value, fieldName, maxLength) => {
    if (typeof value !== 'string' || !value.trim()) return `${fieldName} is required`;
    if (value.trim().length > maxLength) return `${fieldName} must be ${maxLength} characters or fewer`;
    return null;
};

// An optional text field: may be missing or empty, but if given it must fit the column
const validateOptionalText = (value, fieldName, maxLength) => {
    if (value === undefined || value === null || value === '') return null;
    if (typeof value !== 'string') return `${fieldName} must be text`;
    if (value.trim().length > maxLength) return `${fieldName} must be ${maxLength} characters or fewer`;
    return null;
};

// Phone numbers: digits, spaces, + and - only, 6 to 30 characters
const validatePhone = (phone) => {
    if (phone === undefined || phone === null || phone === '') return null;
    if (typeof phone !== 'string' || !/^[0-9+\-\s]{6,30}$/.test(phone.trim())) {
        return 'Phone must be 6-30 characters using digits, spaces, + or -';
    }
    return null;
};

// Turns a URL id like "12" into the number 12. Returns null if it is not a positive whole number.
const parseId = (value) => {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) return null;
    return id;
};

// Sign-up form for a restaurant (UC01)
const validateRegistration = (body) => {
    return validateText(body.businessName, 'Business name', 150)
        || validateEmail(normalizeEmail(body.email))
        || validatePassword(body.password)
        || validatePhone(body.phone)
        || validateOptionalText(body.address, 'Address', 255);
};

// Admin creating or editing a user (UC11). The password is only required when creating.
const validateUserForm = (body, passwordRequired) => {
    const baseError = validateText(body.businessName, 'Business name', 150)
        || validateEmail(normalizeEmail(body.email))
        || validatePhone(body.phone)
        || validateOptionalText(body.address, 'Address', 255);
    if (baseError) return baseError;

    if (!ROLES.includes(body.role)) return 'Role must be admin or client';
    if (!APPROVAL_STATUSES.includes(body.approvalStatus)) {
        return 'Approval status must be pending, approved or rejected';
    }

    if (passwordRequired || body.password) return validatePassword(body.password);
    return null;
};

// A price: a number above 0 with at most 2 decimal places (e.g. 12.5 or 12.50).
// Decimals in JavaScript are not exact (0.07 * 100 = 7.000000000000001),
// so "2 decimals" is checked by comparing with the rounded value and allowing a tiny difference.
// Only real numbers or number-like text count (Number(true) would otherwise become 1)
const isNumberInput = (value) => {
    return (typeof value === 'number' || typeof value === 'string') && String(value).trim() !== '';
};

const isValidPrice = (value) => {
    if (!isNumberInput(value)) return false;
    const price = Number(value);
    if (!Number.isFinite(price) || price <= 0) return false;
    const cents = price * 100;
    return Math.abs(cents - Math.round(cents)) < 0.000001;
};

// A whole number that is at least the given minimum
const isWholeNumberAtLeast = (value, minimum) => {
    if (!isNumberInput(value)) return false;
    const number = Number(value);
    return Number.isInteger(number) && number >= minimum;
};

// Product form (UC05). Checks every field, then the rules that link fields together.
const validateProductForm = (body) => {
    const textError = validateText(body.name, 'Product name', 150)
        || validateOptionalText(body.category, 'Category', 80)
        || validateText(body.unit, 'Unit', 30);
    if (textError) return textError;

    if (!isValidPrice(body.unitPrice)) return 'Unit price must be a number above 0 with up to 2 decimals';
    if (!isValidPrice(body.bulkUnitPrice)) return 'Bulk unit price must be a number above 0 with up to 2 decimals';
    if (!isWholeNumberAtLeast(body.minOrderQty, 1)) return 'Minimum order quantity must be a whole number of at least 1';
    if (!isWholeNumberAtLeast(body.bulkTierQty, 1)) return 'Bulk tier quantity must be a whole number of at least 1';
    if (!isWholeNumberAtLeast(body.stockQty, 0)) return 'Stock quantity must be a whole number of 0 or more';
    if (!isWholeNumberAtLeast(body.lowStockThreshold, 0)) return 'Low-stock threshold must be a whole number of 0 or more';

    // Business rules: the bulk tier starts at or above the MOQ, and the bulk price is never higher than the normal price
    if (Number(body.bulkTierQty) < Number(body.minOrderQty)) {
        return 'Bulk tier quantity cannot be lower than the minimum order quantity';
    }
    if (Number(body.bulkUnitPrice) > Number(body.unitPrice)) {
        return 'Bulk unit price cannot be higher than the normal unit price';
    }
    return null;
};

// Turns a validated product form into clean values for the model (trimmed text, real numbers)
const toProductValues = (body) => {
    return {
        name: body.name.trim(),
        category: body.category ? body.category.trim() : null,
        unit: body.unit.trim(),
        unitPrice: Number(body.unitPrice),
        minOrderQty: Number(body.minOrderQty),
        bulkTierQty: Number(body.bulkTierQty),
        bulkUnitPrice: Number(body.bulkUnitPrice),
        stockQty: Number(body.stockQty),
        lowStockThreshold: Number(body.lowStockThreshold)
    };
};

const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

// Order body (UC07): items must be a non-empty list of { productId, quantity }.
// Each product may appear only once, and quantities must be whole numbers of at least 1.
// MOQ and stock are checked later by the order service, because they need the database.
const validateOrderItems = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
        return 'Order must contain at least one item';
    }
    if (items.length > 50) {
        return 'An order can contain at most 50 different products';
    }

    const seen = [];
    for (const item of items) {
        if (!item || typeof item !== 'object') return 'Each item must have a productId and a quantity';

        const productId = parseId(item.productId);
        if (!productId) return 'Each productId must be a positive whole number';
        if (!isWholeNumberAtLeast(item.quantity, 1)) return 'Each quantity must be a whole number of at least 1';

        if (seen.includes(productId)) return 'Each product can appear only once in an order';
        seen.push(productId);
    }
    return null;
};

module.exports = {
    APPROVAL_STATUSES,
    ORDER_STATUSES,
    validateOrderItems,
    normalizeEmail,
    isValidEmail,
    isStrongPassword,
    validateEmail,
    validatePassword,
    parseId,
    validateRegistration,
    validateUserForm,
    isWholeNumberAtLeast,
    validateProductForm,
    toProductValues
};
