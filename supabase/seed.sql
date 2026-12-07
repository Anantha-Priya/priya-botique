insert into public.categories (name, slug, description, is_active)
values
  (
    'Clothing',
    'clothing',
    '[DEMO DATA] Sample category; review before launch.',
    true
  ),
  (
    'Jewellery',
    'jewellery',
    '[DEMO DATA] Sample category; review before launch.',
    true
  ),
  (
    'Accessories',
    'accessories',
    '[DEMO DATA] Sample category; review before launch.',
    true
  )
on conflict (slug) do nothing;

insert into public.catalogue_filter_configurations (category_slug, filters)
values
  (
    'clothing',
    '[{"id":"clothing-type","label":"Clothing Type","source":"product.attribute:product_type","type":"dropdown","enabled":true,"order":0,"options":[]},{"id":"size","label":"Size","source":"variant.size","type":"multi-select","enabled":true,"order":1,"options":[]},{"id":"colour","label":"Colour","source":"variant.color","type":"checkbox","enabled":true,"order":2,"options":[]},{"id":"material","label":"Material","source":"product.fabric","type":"dropdown","enabled":true,"order":3,"options":[]},{"id":"price","label":"Price","source":"product.base_price","type":"price-range","enabled":true,"order":4,"options":[],"price":{"min":0,"max":100000,"step":500}}]'::jsonb
  ),
  (
    'jewellery',
    '[{"id":"jewellery-type","label":"Jewellery Type","source":"product.attribute:product_type","type":"dropdown","enabled":true,"order":0,"options":[]},{"id":"colour","label":"Colour","source":"variant.color","type":"checkbox","enabled":true,"order":1,"options":[]},{"id":"material","label":"Material","source":"product.fabric","type":"dropdown","enabled":true,"order":2,"options":[]},{"id":"price","label":"Price","source":"product.base_price","type":"price-range","enabled":true,"order":3,"options":[],"price":{"min":0,"max":100000,"step":500}}]'::jsonb
  ),
  (
    'accessories',
    '[{"id":"accessory-type","label":"Accessory Type","source":"product.attribute:product_type","type":"dropdown","enabled":true,"order":0,"options":[]},{"id":"colour","label":"Colour","source":"variant.color","type":"checkbox","enabled":true,"order":1,"options":[]},{"id":"material","label":"Material","source":"product.fabric","type":"dropdown","enabled":true,"order":2,"options":[]},{"id":"price","label":"Price","source":"product.base_price","type":"price-range","enabled":true,"order":3,"options":[],"price":{"min":0,"max":100000,"step":500}}]'::jsonb
  )
on conflict (category_slug) do nothing;

update public.catalogue_filter_configurations as configuration
set filters = coalesce(
  (
    select jsonb_agg(
      case filter_item.value ->> 'id'
        when 'jewellery-type' then filter_item.value || jsonb_build_object(
          'label', 'Category',
          'source', 'product.attribute:product_type',
          'type', 'dropdown',
          'enabled', true,
          'order', 0,
          'options', jsonb_build_array(
            jsonb_build_object('value', 'Necklace', 'label', 'Necklace', 'enabled', true, 'order', 0),
            jsonb_build_object('value', 'Jewellery set', 'label', 'Jewellery set', 'enabled', true, 'order', 1),
            jsonb_build_object('value', 'Earrings', 'label', 'Earrings', 'enabled', true, 'order', 2),
            jsonb_build_object('value', 'Bracelet', 'label', 'Bracelet', 'enabled', true, 'order', 3)
          )
        )
        when 'colour' then filter_item.value || jsonb_build_object(
          'label', 'Color',
          'source', 'variant.color',
          'type', 'checkbox',
          'enabled', true,
          'order', 1,
          'options', jsonb_build_array(
            jsonb_build_object('value', 'Gold', 'label', 'Gold', 'enabled', true, 'order', 0),
            jsonb_build_object('value', 'Silver', 'label', 'Silver', 'enabled', true, 'order', 1)
          )
        )
        when 'price' then filter_item.value || jsonb_build_object(
          'label', 'Price',
          'source', 'product.base_price',
          'type', 'price-range',
          'enabled', true,
          'order', 3,
          'options', '[]'::jsonb,
          'price', jsonb_build_object('min', 0, 'max', 20000, 'step', 500)
        )
        else filter_item.value
      end
      order by filter_item.ordinality
    )
    from jsonb_array_elements(configuration.filters)
      with ordinality as filter_item(value, ordinality)
  ),
  '[]'::jsonb
)
where configuration.category_slug = 'jewellery'
  and jsonb_typeof(configuration.filters) = 'array';

update public.catalogue_filter_configurations as configuration
set filters = coalesce(
  (
    select jsonb_agg(
      case filter_item.value ->> 'id'
        when 'accessory-type' then filter_item.value || jsonb_build_object(
          'label', 'Category',
          'source', 'product.attribute:product_type',
          'type', 'dropdown',
          'enabled', true,
          'order', 0,
          'options', jsonb_build_array(
            jsonb_build_object('value', 'Hair Accessories', 'label', 'Hair Accessories', 'enabled', true, 'order', 0),
            jsonb_build_object('value', 'Sunglasses', 'label', 'Sunglasses', 'enabled', true, 'order', 1),
            jsonb_build_object('value', 'Watches', 'label', 'Watches', 'enabled', true, 'order', 2),
            jsonb_build_object('value', 'Clutch', 'label', 'Clutch', 'enabled', true, 'order', 3),
            jsonb_build_object('value', 'Dupatta', 'label', 'Dupatta', 'enabled', true, 'order', 4)
          )
        )
        when 'colour' then filter_item.value || jsonb_build_object(
          'label', 'Color',
          'source', 'variant.color',
          'type', 'checkbox',
          'enabled', true,
          'order', 1,
          'options', '[]'::jsonb
        )
        when 'price' then filter_item.value || jsonb_build_object(
          'label', 'Price',
          'source', 'product.base_price',
          'type', 'price-range',
          'enabled', true,
          'order', 3,
          'options', '[]'::jsonb,
          'price', jsonb_build_object('min', 0, 'max', 10000, 'step', 500)
        )
        else filter_item.value
      end
      order by filter_item.ordinality
    )
    from jsonb_array_elements(configuration.filters)
      with ordinality as filter_item(value, ordinality)
  ),
  '[]'::jsonb
)
where configuration.category_slug = 'accessories'
  and jsonb_typeof(configuration.filters) = 'array';

insert into public.products (
  category_id,
  name,
  slug,
  description,
  fabric,
  base_price,
  is_active
)
select
  categories.id,
  '[DEMO DATA] Clothing sample',
  'demo-clothing-sample',
  '[DEMO DATA] Replace with verified product information and pricing.',
  '[DEMO DATA]',
  0.00,
  false
from public.categories as categories
where categories.slug = 'clothing'
on conflict (slug) do nothing;

insert into public.products (
  category_id,
  name,
  slug,
  description,
  base_price,
  is_active
)
select
  categories.id,
  '[DEMO DATA] Jewellery sample',
  'demo-jewellery-sample',
  '[DEMO DATA] Replace with verified product information and pricing.',
  0.00,
  false
from public.categories as categories
where categories.slug = 'jewellery'
on conflict (slug) do nothing;

insert into public.product_variants (
  product_id,
  sku,
  attributes,
  stock_quantity,
  is_active,
  is_default
)
select
  products.id,
  'DEMO-CLOTHING-DEFAULT',
  '{"demo": true}'::jsonb,
  0,
  false,
  true
from public.products as products
where products.slug = 'demo-clothing-sample'
on conflict (sku) do nothing;

insert into public.product_variants (
  product_id,
  sku,
  attributes,
  stock_quantity,
  is_active,
  is_default
)
select
  products.id,
  'DEMO-JEWELLERY-DEFAULT',
  '{"demo": true}'::jsonb,
  0,
  false,
  true
from public.products as products
where products.slug = 'demo-jewellery-sample'
on conflict (sku) do nothing;

insert into public.collections (name, slug, description, is_active)
values (
  '[DEMO DATA] Sample collection',
  'demo-sample-collection',
  '[DEMO DATA] Replace with an approved collection before launch.',
  false
)
on conflict (slug) do nothing;

insert into public.collection_products (collection_id, product_id, sort_order)
select collections.id, products.id, 0
from public.collections as collections
cross join public.products as products
where collections.slug = 'demo-sample-collection'
  and products.slug = 'demo-clothing-sample'
on conflict (collection_id, product_id) do nothing;
