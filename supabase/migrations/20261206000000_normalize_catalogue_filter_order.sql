update public.catalogue_filter_configurations as configuration
set filters = coalesce(
  (
    select jsonb_agg(
      jsonb_set(
        jsonb_set(
          filter_item.value,
          '{order}',
          to_jsonb((filter_item.ordinality - 1)::integer),
          true
        ),
        '{options}',
        coalesce(
          (
            select jsonb_agg(
              jsonb_set(
                matched.value,
                '{order}',
                to_jsonb((matched.normalized_order - 1)::integer),
                true
              )
              order by matched.normalized_order
            )
            from (
              select option_item.value,
                row_number() over (order by option_item.ordinality) as normalized_order
              from jsonb_array_elements(
                case
                  when jsonb_typeof(filter_item.value -> 'options') = 'array'
                    then filter_item.value -> 'options'
                  else '[]'::jsonb
                end
              ) with ordinality as option_item(value, ordinality)
              where filter_item.value ->> 'source' <> 'variant.size'
                or exists (
                  select 1
                  from public.product_variants as variant
                  join public.products as product on product.id = variant.product_id
                  join public.categories as category on category.id = product.category_id
                  where category.slug = configuration.category_slug
                    and category.is_active
                    and product.is_active
                    and variant.is_active
                    and variant.size = option_item.value ->> 'value'
                )
            ) as matched
          ),
          '[]'::jsonb
        ),
        true
      )
      order by filter_item.ordinality
    )
    from jsonb_array_elements(configuration.filters)
      with ordinality as filter_item(value, ordinality)
  ),
  '[]'::jsonb
)
where jsonb_typeof(configuration.filters) = 'array';
