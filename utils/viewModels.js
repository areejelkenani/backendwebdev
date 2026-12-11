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

module.exports = {
    toUserView
};
