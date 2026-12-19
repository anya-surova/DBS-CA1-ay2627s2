const { query } = require("../config/database");

const getAllProducts = async (memberId) => {
  const result = await query(`
    SELECT p.*, r.id AS my_review_id,
      EXISTS (
        SELECT 1 FROM public.sale_order so
        JOIN public.sale_order_item i ON i.sale_order_id = so.id
        WHERE so.member_id = $1 AND so.status = 'COMPLETED'
          AND i.product_id = p.id
      ) AND r.id IS NULL AS can_review
    FROM public.product p
    LEFT JOIN public.review r ON r.product_id = p.id AND r.member_id = $1
    ORDER BY p.id
  `, [memberId]);
  return result.rows;
};

const getProductById = async (id) => {
  const result = await query("SELECT * FROM public.product WHERE id = $1", [id]);
  return result.rows[0];
};

const getProductWithReviews = async (id) => {
  const product = await query(
    "SELECT * FROM public.product WHERE id = $1",
    [id]
  );

  const reviews = await query(
    `SELECT
            r.id,
            r.member_id,
            r.rating,
            r.review_text,
            r.created_at,
            r.updated_at,
            m.username AS member_username
        FROM public.review r
        JOIN public.member m
            ON r.member_id = m.id
        WHERE r.product_id = $1
        ORDER BY r.created_at DESC, r.id DESC`,
    [id]
  );

  return {
    product: product.rows[0],
    reviews: reviews.rows
  };
};

module.exports = { getAllProducts, getProductById, getProductWithReviews };