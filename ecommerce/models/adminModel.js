const { query } = require("../config/database");

// Retrieve sales order summary
const getSaleOrderSummary = async (
    startDate,
    endDate,
    productType,
    gender,
    status,
    sortBy
) => {

    const sql = `
        SELECT *
        FROM public.get_sale_order_summary(
            $1, $2, $3, $4, $5, $6
        )
    `;

    const result = await query(sql, [
        startDate || null,
        endDate || null,
        productType || null,
        gender || null,
        status || null,
        sortBy || "order_date"
    ]);

    return result.rows;
};

module.exports = {
    getSaleOrderSummary
};