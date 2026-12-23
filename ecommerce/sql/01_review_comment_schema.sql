BEGIN;

CREATE TABLE public.review (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id integer NOT NULL REFERENCES public.member(id),
    product_id integer NOT NULL REFERENCES public.product(id),
    rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text text NOT NULL CHECK (btrim(review_text) <> ''),
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz,
    UNIQUE (member_id, product_id)
);

CREATE TABLE public.review_comment (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    review_id integer NOT NULL REFERENCES public.review(id) ON DELETE CASCADE,
    member_id integer NOT NULL REFERENCES public.member(id),
    parent_comment_id integer,
    comment_text text NOT NULL CHECK (btrim(comment_text) <> ''),
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (review_id, id),
    CHECK (parent_comment_id <> id),
    FOREIGN KEY (review_id, parent_comment_id)
        REFERENCES public.review_comment(review_id, id)
);

COMMIT;