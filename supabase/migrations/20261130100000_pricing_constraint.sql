-- Migration: Tighten compare_at_price constraint so it must be STRICTLY GREATER
-- than base_price when provided (previously allowed equal values, which would
-- show 0 % discount). Existing products with compare_at_price = base_price are
-- left unchanged by the constraint drop; the CHECK is added only for future
-- rows/updates.
--
-- Apply to production only after reviewing the data:
--   SELECT id, name, base_price, compare_at_price
--   FROM public.products
--   WHERE compare_at_price IS NOT NULL AND compare_at_price <= base_price;
-- If the above returns rows, clear their compare_at_price first.

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_compare_at_price_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_compare_at_price_check
  CHECK (compare_at_price IS NULL OR compare_at_price > base_price);
