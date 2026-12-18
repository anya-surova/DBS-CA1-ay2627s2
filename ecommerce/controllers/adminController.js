const adminModel = require("../models/adminModel");

// Retrieve dashboard sales summary
const getSaleOrderSummary = async (req, res) => {

    try {
        const {
            startDate,
            endDate,
            productType,
            gender,
            status,
            sortBy
        } = req.query;

        const rows = await adminModel.getSaleOrderSummary(
            startDate,
            endDate,
            productType,
            gender,
            status,
            sortBy
        );

        return res.status(200).json({
            success: true,
            data: rows
        });

    } catch (error) {

        // PostgreSQL custom exceptions
        if (error.code === "P0001") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        // Invalid date inputs
        if (error.code === "22007" || error.code === "22008") {
            return res.status(400).json({
                success: false,
                message: "Invalid date format."
            });
        }

        console.error("Dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve sales summary."
        });
    }
};

module.exports = {
    getSaleOrderSummary
};