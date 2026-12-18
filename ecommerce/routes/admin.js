const express = require("express");

const {
    verifyToken,
    verifyAdmin
} = require("../middleware/auth");

const {
    getSaleOrderSummary
} = require("../controllers/adminController");

const router = express.Router();

// Only authenticated administrators can access sales data
router.get(
    "/dashboard/salesOrderSummary",
    verifyToken,
    verifyAdmin,
    getSaleOrderSummary
);

module.exports = router;