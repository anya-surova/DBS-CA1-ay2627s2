const commentModel = require("../models/commentModel");

// Handle database errors
const handleCommentError = (error, res) => {
    if (error.code === "P0001") {
        return res.status(400).json({
            error: error.message
        });
    }

    if (error.code === "22P02" || error.code === "22003") {
        return res.status(400).json({
            error: "Invalid numeric value."
        });
    }

    console.error("Comment error:", error);

    return res.status(500).json({
        error: "An unexpected error occurred."
    });
};

// Create a comment or reply
const createComment = async (req, res) => {
    try {
        const { reviewId, commentText, parentCommentId } = req.body;

        const commentId = await commentModel.createComment(
            req.user.id,
            reviewId,
            commentText,
            parentCommentId
        );

        return res.status(201).json({
            message: "Comment created successfully.",
            commentId
        });

    } catch (error) {
        return handleCommentError(error, res);
    }
};

// Retrieve comments for a review
const getComments = async (req, res) => {
    try {
        const comments = await commentModel.getComments(
            req.params.reviewId
        );

        return res.status(200).json({
            comments,
            currentMemberId: req.user.id
        });

    } catch (error) {
        return handleCommentError(error, res);
    }
};

// Delete a comment
const deleteComment = async (req, res) => {
    try {
        const commentId = await commentModel.deleteComment(
            req.user.id,
            req.params.commentId
        );

        return res.status(200).json({
            message: "Comment deleted successfully.",
            commentId
        });

    } catch (error) {
        return handleCommentError(error, res);
    }
};

module.exports = {
    createComment,
    getComments,
    deleteComment
};