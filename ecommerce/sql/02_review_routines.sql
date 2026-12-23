-- Create reviews ------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_review(
    p_member_id integer,
    p_product_id integer,
    p_rating integer,
    p_review_text text
)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_id integer;
BEGIN
    IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Please choose a rating between 1 and 5.';
    END IF;

    IF p_review_text IS NULL OR p_review_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION 'Please enter some text for your review.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.sale_order AS so
        JOIN public.sale_order_item AS soi
          ON soi.sale_order_id = so.id
        WHERE so.member_id = p_member_id
          AND soi.product_id = p_product_id
          AND so.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION 'You can only review a product from a completed order.';
    END IF;

    INSERT INTO public.review (member_id, product_id, rating, review_text)
    VALUES (p_member_id, p_product_id, p_rating, btrim(p_review_text))
    ON CONFLICT (member_id, product_id) DO NOTHING 
    RETURNING id INTO v_review_id;

    IF v_review_id IS NULL THEN
        RAISE EXCEPTION 'You have already reviewed this product. You can update your existing review.';
    END IF;

    RETURN v_review_id;
END;
$$;


-- Get reviews ------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_reviews(p_member_id integer)
RETURNS SETOF public.review
LANGUAGE sql
STABLE
AS $$
    SELECT r.*
    FROM public.review AS r
    WHERE r.member_id = p_member_id
    ORDER BY r.created_at DESC, r.id DESC;
$$;


-- Update reviews ------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_review(
    p_member_id integer,
    p_review_id integer,
    p_rating integer,
    p_review_text text
)
RETURNS integer
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Please choose a rating between 1 and 5.';
    END IF;

    IF p_review_text IS NULL OR p_review_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION 'Please enter some text for your review.';
    END IF;

    UPDATE public.review
    SET rating = p_rating,
        review_text = btrim(p_review_text),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_review_id
      AND member_id = p_member_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found for this member.';
    END IF;

    RETURN p_review_id;
END;
$$;


-- Delete reviews ------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_review(
    p_member_id integer,
    p_review_id integer
)
RETURNS integer
LANGUAGE plpgsql
AS $$
BEGIN
    DELETE FROM public.review
    WHERE id = p_review_id
      AND member_id = p_member_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found for this member.';
    END IF;

    RETURN p_review_id;
END;
$$;