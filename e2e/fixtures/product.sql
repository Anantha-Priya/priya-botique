-- This fixture is applied only by the Playwright GitHub Actions workflow,
-- after a local `supabase db reset`. Never run it against a remote database.
do $$
declare
  v_category_id uuid;
  v_product_id uuid;
begin
  select id
    into v_category_id
    from public.categories
   where slug = 'clothing'
     and is_active;

  if v_category_id is null then
    raise exception 'E2E fixture setup failed: active clothing category is missing';
  end if;

  if exists (select 1 from public.products where slug = 'e2e-browser-product') then
    raise exception 'E2E fixture setup failed: e2e-browser-product already exists';
  end if;

  insert into public.products (
    category_id, name, slug, description, fabric, base_price, is_active
  ) values (
    v_category_id,
    'E2E Browser Test Product',
    'e2e-browser-product',
    'Temporary product used by isolated browser tests.',
    'Test fabric',
    1299.00,
    true
  ) returning id into v_product_id;

  insert into public.product_variants (
    product_id, sku, size, attributes, stock_quantity, is_active, is_default
  ) values (
    v_product_id,
    'E2E-BROWSER-PRODUCT-DEFAULT',
    'Free Size',
    '{}'::jsonb,
    5,
    true,
    true
  );
end;
$$;
