const express = require("express");
const { verifyToken } = require("../middleware/auth");
const { getReviews, createReview, updateReview, deleteReview } = require("../controllers/reviewController");

const router = express.Router();

// Retrieve all reviews belonging to the logged-in member
router.get("/", verifyToken, getReviews);

// Create a review
router.post("/", verifyToken, createReview);

// Update a review
router.put("/:reviewId", verifyToken, updateReview);

// Delete a review
router.delete("/:reviewId", verifyToken, deleteReview);

module.exports = router;