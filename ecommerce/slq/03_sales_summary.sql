-- Estimate revenue using the current catalogue price
-- Include completed orders placed by registered members
SELECT
    p.id AS product_id,
    p.name AS product_name,
    COUNT(DISTINCT so.id) AS completed_orders,
    SUM(soi.quantity) AS units_sold,
    ROUND(SUM(soi.quantity * p.unit_price), 2) AS estimated_revenue
FROM public.sale_order AS so
JOIN public.member AS m
    ON m.id = so.member_id
JOIN public.sale_order_item AS soi
    ON soi.sale_order_id = so.id
JOIN public.product AS p
    ON p.id = soi.product_id
WHERE so.status = 'COMPLETED'
GROUP BY p.id, p.name
ORDER BY estimated_revenue DESC, p.id;