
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