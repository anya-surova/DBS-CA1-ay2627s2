-- Retrieve sales order summary for administrator dashboard

CREATE OR REPLACE FUNCTION public.get_sale_order_summary(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_product_type TEXT DEFAULT NULL,
    p_gender TEXT DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_sort_by TEXT DEFAULT 'order_date'
)
RETURNS TABLE (
    order_id INTEGER,
    order_datetime TIMESTAMP,
    customer_name TEXT,
    gender TEXT,
    product_name TEXT,
    product_type TEXT,
    quantity NUMERIC,
    unit_price NUMERIC,
    total_amount NUMERIC,
    status TEXT,
    total_orders BIGINT,
    total_revenue NUMERIC,
    total_customers BIGINT,
    avg_order_value NUMERIC
)
LANGUAGE plpgsql
AS $$
BEGIN

    -- Validate date range
    IF p_start_date IS NOT NULL
       AND p_end_date IS NOT NULL
       AND p_start_date > p_end_date THEN

        RAISE EXCEPTION
            'Start date cannot be after end date.';

    END IF;

    -- Validate gender
    IF p_gender IS NOT NULL
       AND p_gender NOT IN ('M', 'F') THEN

        RAISE EXCEPTION 'Invalid gender selected.';

    END IF;

    -- Validate order status
    IF p_status IS NOT NULL
       AND p_status NOT IN (
           'COMPLETED',
           'PACKING',
           'CANCELLED'
       ) THEN

        RAISE EXCEPTION 'Invalid order status selected.';

    END IF;

    -- Validate product category
    IF p_product_type IS NOT NULL
       AND NOT EXISTS (
           SELECT 1
           FROM public.product p
           WHERE p.product_type = p_product_type
       ) THEN

        RAISE EXCEPTION 'Invalid product category selected.';

    END IF;

    -- Validate sorting option
    IF p_sort_by IS NULL
       OR p_sort_by NOT IN (
           'order_date',
           'total_amount',
           'customer_name',
           'status'
       ) THEN

        RAISE EXCEPTION 'Invalid sorting option selected.';

    END IF;

    RETURN QUERY

    -- Retrieve and filter sales data
    WITH filtered_sales AS (

        SELECT
            so.id AS order_id,
            so.order_datetime,
            m.id AS member_id,
            m.username::TEXT AS customer_name,
            m.gender::TEXT AS gender,
            p.id AS product_id,
            p.name::TEXT AS product_name,
            p.product_type::TEXT AS product_type,

            SUM(soi.quantity) AS quantity,

            p.unit_price,

            ROUND(
                SUM(soi.quantity * p.unit_price), 2
            ) AS total_amount,

            so.status::TEXT AS status

        FROM public.sale_order so

        JOIN public.member m
            ON so.member_id = m.id

        JOIN public.sale_order_item soi
            ON so.id = soi.sale_order_id

        JOIN public.product p
            ON soi.product_id = p.id

        WHERE
            (p_start_date IS NULL
                OR so.order_datetime >= p_start_date)

            AND (p_end_date IS NULL
                OR so.order_datetime < p_end_date + 1)

            AND (p_product_type IS NULL
                OR p.product_type = p_product_type)

            AND (p_gender IS NULL
                OR m.gender = p_gender)

            AND (p_status IS NULL
                OR so.status = p_status)

        GROUP BY
            so.id,
            so.order_datetime,
            m.id,
            m.username,
            m.gender,
            p.id,
            p.name,
            p.product_type,
            p.unit_price,
            so.status
    ),

    -- Calculate dashboard statistics
    summary_stats AS (

        SELECT
            COUNT(DISTINCT fs.order_id)
                AS total_orders,

            COALESCE(
                SUM(fs.total_amount)
                    FILTER (WHERE fs.status = 'COMPLETED'),
                0
            ) AS total_revenue,

            COUNT(DISTINCT fs.member_id)
                AS total_customers,

            COALESCE(
                ROUND(
                    SUM(fs.total_amount)
                        FILTER (WHERE fs.status = 'COMPLETED')
                    /
                    NULLIF(
                        COUNT(DISTINCT fs.order_id)
                            FILTER (WHERE fs.status = 'COMPLETED'),
                        0
                    ),
                    2
                ),
                0
            ) AS avg_order_value

        FROM filtered_sales fs
    )

    -- Combine sales records with dashboard statistics
    SELECT
        fs.order_id,
        fs.order_datetime,
        fs.customer_name,
        fs.gender,
        fs.product_name,
        fs.product_type,
        fs.quantity,
        fs.unit_price,
        fs.total_amount,
        fs.status,
        ss.total_orders,
        ss.total_revenue,
        ss.total_customers,
        ss.avg_order_value

    FROM filtered_sales fs

    CROSS JOIN summary_stats ss

    -- Apply selected sorting option
    ORDER BY

        CASE WHEN p_sort_by = 'order_date'
            THEN fs.order_datetime END DESC,

        CASE WHEN p_sort_by = 'total_amount'
            THEN fs.total_amount END DESC,

        CASE WHEN p_sort_by = 'customer_name'
            THEN fs.customer_name END ASC,

        CASE WHEN p_sort_by = 'status'
            THEN fs.status END ASC,

        fs.order_id DESC,
        fs.product_id ASC;

END;
$$;