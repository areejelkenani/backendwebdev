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

// The admin's sales summary: adds up the LEFT JOIN rows (one per product per order line) for each product
const toSalesSummaryView = (rows) => {
    const summary = [];

    for (const row of rows) {
        // Find this product's entry, or create it the first time the product appears (totals start at 0)
        let entry = summary.find((item) => item.productId === row.id);
        if (!entry) {
            entry = {
                productId: row.id,
                name: row.name,
                unit: row.unit,
                stockQty: row.stock_qty,
                orderCount: 0,
                unitsSold: 0,
                revenueCents: 0
            };
            summary.push(entry);
        }

        // A product that was never ordered has no order line (order_id is null).
        // Lines from cancelled orders are not counted.
        if (row.order_id !== null && row.status !== 'cancelled') {
            entry.orderCount = entry.orderCount + 1; // a product appears only once in each order
            entry.unitsSold = entry.unitsSold + row.quantity;
            entry.revenueCents = entry.revenueCents + Math.round(Number(row.line_total) * 100);
        }
    }

    // Money was added up in whole cents; turn it back into an amount for the response
    const result = [];
    for (const entry of summary) {
        result.push({
            productId: entry.productId,
            name: entry.name,
            unit: entry.unit,
            stockQty: entry.stockQty,
            orderCount: entry.orderCount,
            unitsSold: entry.unitsSold,
            revenue: entry.revenueCents / 100
        });
    }
    return result;
};

// One row in an order history list
const toOrderSummaryView = (row) => {
    return {
        id: row.id,
        clientId: row.client_id,
        businessName: row.business_name || null, // only filled in for the admin's list
        status: row.status,
        totalAmount: Number(row.total_amount),
        itemCount: Number(row.item_count),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
};

// Invoice ViewModel: turns the INNER JOIN rows (one per product) into one invoice object.
// It shows the price applied to each line and whether it was the bulk or the standard price.
const toInvoiceView = (rows) => {
    const first = rows[0];
    const lines = rows.map((row) => ({
        productId: row.product_id,
        productName: row.product_name,
        unit: row.unit,
        quantity: row.quantity,
        unitPriceApplied: Number(row.unit_price_applied),
        priceType: row.is_bulk_price ? 'Bulk price' : 'Standard price',
        lineTotal: Number(row.line_total)
    }));

    return {
        invoiceNumber: `INV-${String(first.order_id).padStart(5, '0')}`, // e.g. INV-00007
        orderId: first.order_id,
        status: first.status,
        orderDate: first.created_at,
        lastUpdated: first.updated_at,
        client: {
            id: first.client_id,
            businessName: first.business_name,
            email: first.email,
            phone: first.phone || null,
            address: first.address || null
        },
        lines,
        itemCount: lines.length,
        totalAmount: Number(first.total_amount)
    };
};

module.exports = {
    toUserView,
    toProductView,
    toSalesSummaryView,
    toOrderSummaryView,
    toInvoiceView
};
