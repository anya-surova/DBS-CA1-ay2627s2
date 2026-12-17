const express = require("express");
const { verifyToken } = require("../middleware/auth");

const {
    createComment,
    getComments,
    deleteComment
} = require("../controllers/commentController");

const router = express.Router();

// Create a comment or reply
router.post("/", verifyToken, createComment);

// Retrieve comments for a particular review
router.get("/review/:reviewId", verifyToken, getComments);

// Delete a comment
router.delete("/:commentId", verifyToken, deleteComment);

module.exports = router;