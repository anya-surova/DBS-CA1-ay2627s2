const express = require("express");
const { verifyToken } = require("../middleware/auth");
const { getReviews } = require("../controllers/reviewController");

const router = express.Router();

router.get("/", verifyToken, getReviews);

module.exports = router;