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

module.exports = { getReviews };