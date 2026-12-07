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
