
-- Support soft deletion of comments with replies
ALTER TABLE public.review_comment
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE;

-- Create a new comment or reply
CREATE OR REPLACE FUNCTION public.create_comment(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_comment_text TEXT,
    p_parent_comment_id INTEGER DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_author INTEGER;
    v_parent_author INTEGER;
    v_comment_id INTEGER;
BEGIN

    -- Validate comment text
    IF p_comment_text IS NULL
       OR p_comment_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION 'Comment cannot be empty.';
    END IF;

    -- Check that member exists
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- Retrieve review author
    SELECT member_id
    INTO v_review_author
    FROM public.review
    WHERE id = p_review_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- Validate top-level comments
    IF p_parent_comment_id IS NULL THEN

        IF p_member_id = v_review_author THEN
            RAISE EXCEPTION
                'You cannot comment directly on your own review.';
        END IF;

    ELSE

        -- Validate parent comment
        SELECT member_id
        INTO v_parent_author
        FROM public.review_comment
        WHERE id = p_parent_comment_id
          AND review_id = p_review_id
          AND is_deleted = FALSE
        FOR SHARE;

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'Parent comment does not exist or is unavailable.';
        END IF;

        -- Review authors may reply to other members
        IF p_member_id = v_review_author
           AND p_member_id = v_parent_author THEN
            RAISE EXCEPTION
                'You can only reply to another member on your own review.';
        END IF;

    END IF;

    -- Insert comment
    INSERT INTO public.review_comment (
        review_id,
        member_id,
        parent_comment_id,
        comment_text
    )
    VALUES (
        p_review_id,
        p_member_id,
        p_parent_comment_id,
        BTRIM(p_comment_text)
    )
    RETURNING id INTO v_comment_id;

    RETURN v_comment_id;

END;
$$;



-- Retrieve comments and nested replies for a review
CREATE OR REPLACE FUNCTION public.get_comments(
    p_review_id INTEGER
)
RETURNS TABLE (
    comment_id INTEGER,
    review_id INTEGER,
    member_id INTEGER,
    username VARCHAR,
    parent_comment_id INTEGER,
    comment_text TEXT,
    created_at TIMESTAMPTZ,
    is_deleted BOOLEAN,
    depth INTEGER
)
LANGUAGE plpgsql
AS $$
BEGIN

    -- Validate that the review exists
    IF NOT EXISTS (
        SELECT 1
        FROM public.review r
        WHERE r.id = p_review_id
    ) THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    RETURN QUERY

    WITH RECURSIVE comment_tree AS (

        -- Retrieve top-level comments
        SELECT
            c.id,
            c.review_id,
            c.member_id,
            c.parent_comment_id,
            c.comment_text,
            c.created_at,
            c.is_deleted,
            0 AS depth,
            ARRAY[c.id] AS path
        FROM public.review_comment c
        WHERE c.review_id = p_review_id
          AND c.parent_comment_id IS NULL

        UNION ALL

        -- Retrieve replies at each subsequent level
        SELECT
            c.id,
            c.review_id,
            c.member_id,
            c.parent_comment_id,
            c.comment_text,
            c.created_at,
            c.is_deleted,
            ct.depth + 1,
            ct.path || c.id
        FROM public.review_comment c
        JOIN comment_tree ct
            ON c.parent_comment_id = ct.id
           AND c.review_id = ct.review_id
    )

    SELECT
        ct.id,
        ct.review_id,
        ct.member_id,
        m.username,
        ct.parent_comment_id,
        CASE
            WHEN ct.is_deleted THEN '[Comment deleted]'
            ELSE ct.comment_text
        END,
        ct.created_at,
        ct.is_deleted,
        ct.depth
    FROM comment_tree ct
    JOIN public.member m
        ON ct.member_id = m.id
    ORDER BY ct.path;

END;
$$;


-- Delete a comment belonging to a member
CREATE OR REPLACE FUNCTION public.delete_comment(
    p_member_id INTEGER,
    p_comment_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_comment_author INTEGER;
    v_is_deleted BOOLEAN;
BEGIN

    -- Retrieve and lock the selected comment
    SELECT c.member_id, c.is_deleted
    INTO v_comment_author, v_is_deleted
    FROM public.review_comment c
    WHERE c.id = p_comment_id
    FOR UPDATE;

    -- Check whether the comment exists
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comment does not exist.';
    END IF;

    -- Validate comment ownership
    IF v_comment_author IS DISTINCT FROM p_member_id THEN
        RAISE EXCEPTION
            'You can only delete your own comments.';
    END IF;

    -- Prevent repeated deletion
    IF v_is_deleted THEN
        RAISE EXCEPTION 'This comment has already been deleted.';
    END IF;

    -- Check whether the comment has replies
    IF EXISTS (
        SELECT 1
        FROM public.review_comment c
        WHERE c.parent_comment_id = p_comment_id
    ) THEN

        -- Soft delete to preserve nested replies
        UPDATE public.review_comment
        SET is_deleted = TRUE,
            comment_text = '[Comment deleted]'
        WHERE id = p_comment_id;

    ELSE

        -- Permanently delete comments without replies
        DELETE FROM public.review_comment
        WHERE id = p_comment_id;

    END IF;

    RETURN p_comment_id;

END;
$$;