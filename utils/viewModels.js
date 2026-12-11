// utils/viewModels.js
// ViewModels (from MVVM, Lectures 2 and 8): turn a database row into exactly the object the frontend needs.
// This is where private columns are left out, so a password hash can never reach a response by accident.

const toUserView = (row) => {
    return {
        id: row.id,
        businessName: row.business_name,
        email: row.email,
        role: row.role,
        approvalStatus: row.approval_status,
        phone: row.phone || null,
        address: row.address || null,
        createdAt: row.created_at
    };
};

// MySQL returns DECIMAL columns as text (e.g. "12.50"), so prices are turned into numbers here.
// isLowStock lets the frontend show the pulsing low-stock badge without repeating the rule.
const toProductView = (row) => {
    return {
        id: row.id,
        name: row.name,
        category: row.category || null,
        unit: row.unit,
        unitPrice: Number(row.unit_price),
        minOrderQty: row.min_order_qty,
        bulkTierQty: row.bulk_tier_qty,
        bulkUnitPrice: Number(row.bulk_unit_price),
        stockQty: row.stock_qty,
        lowStockThreshold: row.low_stock_threshold,
        isLowStock: row.stock_qty <= row.low_stock_threshold,
        createdAt: row.created_at
    };
};

// One row of the admin's sales summary
const toSalesSummaryView = (row) => {
    return {
        productId: row.id,
        name: row.name,
        unit: row.unit,
        stockQty: row.stock_qty,
        orderCount: Number(row.order_count),
        unitsSold: Number(row.units_sold),
        revenue: Number(row.revenue)
    };
};

module.exports = {
    toUserView,
    toProductView,
    toSalesSummaryView
};
