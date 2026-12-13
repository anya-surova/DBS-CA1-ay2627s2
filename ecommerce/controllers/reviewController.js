const reviewModel = require("../models/reviewModel");

const getReviews = async (req, res) => {
    try {
        const reviews = await reviewModel.getReviews(req.user.id);
        return res.json({ reviews });
    } catch (error) {
        console.error("Failed to retrieve reviews:", error);
        return res.status(500).json({ error: "Unable to retrieve your reviews." });
    }
};

// Create a new review
const createReview = async (req, res) => {
    try {
        const { productId, rating, reviewText } = req.body;

        const reviewId = await reviewModel.createReview(
            req.user.id,
            productId,
            rating,
            reviewText
        );

        return res.status(201).json({
            message: "Review created successfully.",
            reviewId
        });
    } catch (error) {
        return handleReviewError(error, res);
    }
};

// Update an existing review
const updateReview = async (req, res) => {
    try {
        const { rating, reviewText } = req.body;

        const reviewId = await reviewModel.updateReview(
            req.user.id,
            req.params.reviewId,
            rating,
            reviewText
        );

        return res.status(200).json({
            message: "Review updated successfully.",
            reviewId
        });
    } catch (error) {
        return handleReviewError(error, res);
    }
};

// Delete an existing review
const deleteReview = async (req, res) => {
    try {
        const reviewId = await reviewModel.deleteReview(
            req.user.id,
            req.params.reviewId
        );

        return res.status(200).json({
            message: "Review deleted successfully.",
            reviewId
        });
    } catch (error) {
        return handleReviewError(error, res);
    }
};

// Handle database validation errors
const handleReviewError = (error, res) => {
    if (error.code === "P0001") {
        return res.status(400).json({
            error: error.message
        });
    }

    if (error.code === "22P02" || error.code === "22003") {
        return res.status(400).json({
            error: "Please enter valid numeric values."
        });
    }

    console.error("Review error:", error);

    return res.status(500).json({
        error: "An unexpected error occurred."
    });
};

module.exports = { getReviews, createReview, updateReview, deleteReview };