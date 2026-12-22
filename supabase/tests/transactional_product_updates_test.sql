begin;
select plan(10);

insert into auth.users (id, email)
values
  ('71111111-1111-4111-8111-111111111111', 'product-tx-admin@example.invalid'),
  ('72222222-2222-4222-8222-222222222222', 'product-tx-customer@example.invalid');
update public.profiles set role = 'admin' where id = '71111111-1111-4111-8111-111111111111';

insert into public.categories (id, name, slug, is_active)
values ('73333333-3333-4333-8333-333333333331', 'Transaction test category', 'transaction-test-category', true);
insert into public.products (id, category_id, name, slug, base_price, is_active)
values
  ('74444444-4444-4444-8444-444444444441', '73333333-3333-4333-8333-333333333331', 'Original transaction product', 'transaction-test-product', 100, true),
  ('74444444-4444-4444-8444-444444444442', '73333333-3333-4333-8333-333333333331', 'Other transaction product', 'transaction-other-product', 100, true);
insert into public.product_variants (id, product_id, sku, size, stock_quantity, is_active, is_default)
values
  ('75555555-5555-4555-8555-555555555551', '74444444-4444-4444-8444-444444444441', 'TX-ORIGINAL', 'S', 2, true, true),
  ('75555555-5555-4555-8555-555555555552', '74444444-4444-4444-8444-444444444442', 'TX-OTHER', 'L', 2, true, true);
insert into public.product_images (id, product_id, image_url, alt_text, sort_order, is_primary)
values ('76666666-6666-4666-8666-666666666661', '74444444-4444-4444-8444-444444444441', 'https://example.invalid/tx-original.jpg', 'Original', 0, true);

set local role authenticated;
select set_config('request.jwt.claim.sub', '71111111-1111-4111-8111-111111111111', true);
select is(
  public.update_product_transaction(
    '74444444-4444-4444-8444-444444444441',
    '{"category_id":"73333333-3333-4333-8333-333333333331","name":"Updated transaction product","description":"Updated","fabric":"Silk","attributes":{"material":"Silk"},"base_price":120,"compare_at_price":150,"is_active":true}'::jsonb,
    '[{"id":"75555555-5555-4555-8555-555555555551","size":"M","color":"Red","attributes":{"material":"Silk"},"stock_quantity":8,"is_active":true,"is_default":true}]'::jsonb,
    array['76666666-6666-4666-8666-666666666661']::uuid[], null,
    '[{"image_url":"https://example.invalid/tx-new.jpg","alt_text":"New image"}]'::jsonb, 0
  )->>'name', 'Updated transaction product', 'updates the complete product, variant, and uploaded image atomically'
);
select ok((select is_primary from public.product_images where product_id = '74444444-4444-4444-8444-444444444441' and image_url = 'https://example.invalid/tx-new.jpg'), 'newly uploaded image becomes primary');
select public.update_product_transaction(
  '74444444-4444-4444-8444-444444444441',
  '{"category_id":"73333333-3333-4333-8333-333333333331","name":"Updated transaction product","description":"Updated","fabric":"Silk","attributes":{"material":"Silk"},"base_price":120,"compare_at_price":150,"is_active":true}'::jsonb,
  '[{"id":"75555555-5555-4555-8555-555555555551","size":"M","color":"Red","attributes":{"material":"Silk"},"stock_quantity":8,"is_active":true,"is_default":true}]'::jsonb,
  array['76666666-6666-4666-8666-666666666661']::uuid[], null,
  '[{"image_url":"https://example.invalid/tx-new.jpg","alt_text":"New image"}]'::jsonb, 0
);
select is((select count(*)::integer from public.product_images where product_id = '74444444-4444-4444-8444-444444444441' and image_url = 'https://example.invalid/tx-new.jpg'), 1, 'retrying the same successful update does not duplicate its image');

select throws_ok($$select public.update_product_transaction(
  '74444444-4444-4444-8444-444444444441',
  '{"category_id":"73333333-3333-4333-8333-333333333331","name":"Must roll back variant failure","description":"","fabric":"Silk","attributes":{},"base_price":200,"is_active":true}'::jsonb,
  '[{"id":"75555555-5555-4555-8555-555555555552","size":"L","stock_quantity":4,"is_active":true,"is_default":true}]'::jsonb,
  '{}'::uuid[], null, '[]'::jsonb, null
)$$, '22023', null, 'rejects a variant belonging to a different product');
select is((select name from public.products where id = '74444444-4444-4444-8444-444444444441'), 'Updated transaction product', 'variant failure rolls back product details');

select throws_ok($$select public.update_product_transaction(
  '74444444-4444-4444-8444-444444444441',
  '{"category_id":"73333333-3333-4333-8333-333333333331","name":"Must roll back image failure","description":"","fabric":"Silk","attributes":{},"base_price":200,"is_active":true}'::jsonb,
  '[{"id":"75555555-5555-4555-8555-555555555551","size":"L","stock_quantity":4,"is_active":true,"is_default":true}]'::jsonb,
  array(select id from public.product_images where product_id = '74444444-4444-4444-8444-444444444441')::uuid[], null,
  '[{"image_url":"https://example.invalid/bad.jpg","alt_text":""}]'::jsonb, null
)$$, '22023', null, 'rejects invalid image metadata');
select is((select name from public.products where id = '74444444-4444-4444-8444-444444444441'), 'Updated transaction product', 'image failure rolls back product details');
select is((select count(*)::integer from public.product_variants where product_id = '74444444-4444-4444-8444-444444444441' and size = 'M' and is_active), 1, 'image failure rolls back variant updates');
select is((select count(*)::integer from public.product_images where product_id = '74444444-4444-4444-8444-444444444441' and image_url = 'https://example.invalid/tx-new.jpg'), 1, 'image failure rolls back image removals');

select set_config('request.jwt.claim.sub', '72222222-2222-4222-8222-222222222222', true);
select throws_ok($$select public.update_product_transaction(
  '74444444-4444-4444-8444-444444444441',
  '{"category_id":"73333333-3333-4333-8333-333333333331","name":"Unauthorized","description":"","fabric":"Silk","attributes":{},"base_price":200,"is_active":true}'::jsonb,
  '[{"id":"75555555-5555-4555-8555-555555555551","size":"L","stock_quantity":4,"is_active":true,"is_default":true}]'::jsonb,
  '{}'::uuid[], null, '[]'::jsonb, null
)$$, '42501', null, 'rejects non-admin updates');
select * from finish();
rollback;
