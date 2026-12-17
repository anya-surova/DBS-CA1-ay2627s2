const { query } = require("../config/database");

// Create a comment or reply
const createComment = async (
    memberId,
    reviewId,
    commentText,
    parentCommentId = null
) => {
    const sql = `
        SELECT public.create_comment($1, $2, $3, $4)
        AS comment_id
    `;

    const result = await query(sql, [
        memberId,
        reviewId,
        commentText,
        parentCommentId
    ]);

    return result.rows[0].commentId;
};

// Retrieve comments and nested replies
const getComments = async (reviewId) => {
    const sql = "SELECT * FROM public.get_comments($1)";

    const result = await query(sql, [reviewId]);

    return result.rows;
};

// Delete a comment
const deleteComment = async (memberId, commentId) => {
    const sql = `
        SELECT public.delete_comment($1, $2)
        AS comment_id
    `;

    const result = await query(sql, [memberId, commentId]);

    return result.rows[0].commentId;
};

module.exports = {
    createComment,
    getComments,
    deleteComment
};