const { query } = require("../config/database");

const createReview = async (memberId, productId, rating, reviewText) => {
    const sql = "SELECT public.create_review($1, $2, $3, $4) AS review_id";
    const result = await query(sql, [memberId, productId, rating, reviewText]);
    return result.rows[0].reviewId;
};

const getReviews = async (memberId) => {
    const sql = `
    SELECT r.*, p.name AS product_name
    FROM public.get_reviews($1) AS r
    JOIN public.product AS p
      ON r.product_id = p.id
    ORDER BY r.created_at DESC, r.id DESC
  `;

    const result = await query(sql, [memberId]);
    return result.rows;
};

const updateReview = async (memberId, reviewId, rating, reviewText) => {
    const sql = "SELECT public.update_review($1, $2, $3, $4) AS review_id";
    const result = await query(sql, [memberId, reviewId, rating, reviewText]);
    return result.rows[0].reviewId;
};

const deleteReview = async (memberId, reviewId) => {
    const sql = "SELECT public.delete_review($1, $2) AS review_id";
    const result = await query(sql, [memberId, reviewId]);
    return result.rows[0].reviewId;
};

module.exports = { createReview, getReviews, updateReview, deleteReview };
