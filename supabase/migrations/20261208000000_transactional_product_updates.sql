create or replace function public.update_product_transaction(
  p_product_id uuid,
  p_product jsonb,
  p_variants jsonb,
  p_remove_image_ids uuid[],
  p_primary_image_id uuid,
  p_new_images jsonb,
  p_primary_new_image_index integer
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_product public.products%rowtype;
  v_variant jsonb;
  v_image jsonb;
  v_variant_id uuid;
  v_image_index integer := 0;
  v_next_sort_order integer;
begin
  if (select auth.uid()) is null or not public.is_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;
  if jsonb_typeof(p_product) <> 'object'
     or jsonb_typeof(p_variants) <> 'array'
     or jsonb_typeof(coalesce(p_new_images, '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid product update payload' using errcode = '22023';
  end if;

  perform 1 from public.products where id = p_product_id for update;
  if not found then raise exception 'Product not found' using errcode = 'P0002'; end if;
  if exists (
    select 1 from unnest(coalesce(p_remove_image_ids, array[]::uuid[])) as removed(id)
    where exists (select 1 from public.product_images i where i.id = removed.id and i.product_id <> p_product_id)
  ) then
    raise exception 'Image belongs to a different product' using errcode = '22023';
  end if;
  if p_primary_image_id is not null and (
    p_primary_image_id = any(coalesce(p_remove_image_ids, array[]::uuid[]))
    or not exists (select 1 from public.product_images i where i.id = p_primary_image_id and i.product_id = p_product_id)
  ) then
    raise exception 'Primary image does not belong to the remaining product images' using errcode = '22023';
  end if;
  if p_primary_new_image_index is not null
     and (p_primary_new_image_index < 0 or p_primary_new_image_index >= jsonb_array_length(coalesce(p_new_images, '[]'::jsonb))) then
    raise exception 'Primary uploaded image index is invalid' using errcode = '22023';
  end if;
  if p_primary_image_id is not null and p_primary_new_image_index is not null then
    raise exception 'Only one primary image can be selected' using errcode = '22023';
  end if;
  if jsonb_array_length(p_variants) = 0 then
    raise exception 'At least one product variant is required' using errcode = '22023';
  end if;

  update public.products set
    category_id = (p_product->>'category_id')::uuid,
    name = p_product->>'name',
    description = p_product->>'description',
    fabric = p_product->>'fabric',
    attributes = p_product->'attributes',
    base_price = (p_product->>'base_price')::numeric,
    compare_at_price = nullif(p_product->>'compare_at_price', '')::numeric,
    is_active = (p_product->>'is_active')::boolean
  where id = p_product_id returning * into v_product;

  update public.product_variants set is_default = false
  where product_id = p_product_id and is_default;
  update public.product_variants set is_active = false, is_default = false, stock_quantity = 0
  where product_id = p_product_id;

  for v_variant in select value from jsonb_array_elements(p_variants) loop
    if nullif(v_variant->>'id', '') is not null then
      v_variant_id := (v_variant->>'id')::uuid;
      update public.product_variants set
        size = nullif(v_variant->>'size', ''), color = v_variant->>'color',
        attributes = coalesce(v_variant->'attributes', '{}'::jsonb),
        stock_quantity = (v_variant->>'stock_quantity')::integer,
        is_active = (v_variant->>'is_active')::boolean,
        is_default = (v_variant->>'is_default')::boolean
      where id = v_variant_id and product_id = p_product_id;
      if not found then raise exception 'Variant does not belong to this product' using errcode = '22023'; end if;
    else
      insert into public.product_variants(product_id, sku, size, color, attributes,
        additional_price, stock_quantity, is_active, is_default)
      values (p_product_id, v_variant->>'sku', nullif(v_variant->>'size', ''),
        v_variant->>'color', coalesce(v_variant->'attributes', '{}'::jsonb), 0,
        (v_variant->>'stock_quantity')::integer,
        (v_variant->>'is_active')::boolean, (v_variant->>'is_default')::boolean);
    end if;
  end loop;

  delete from public.product_images where product_id = p_product_id
    and id = any(coalesce(p_remove_image_ids, array[]::uuid[]));
  update public.product_images set is_primary = false
  where product_id = p_product_id and is_primary;
  select coalesce(max(sort_order), -1) + 1 into v_next_sort_order
  from public.product_images where product_id = p_product_id;
  for v_image in select value from jsonb_array_elements(coalesce(p_new_images, '[]'::jsonb)) loop
    if nullif(v_image->>'image_url', '') is null or nullif(v_image->>'alt_text', '') is null then
      raise exception 'Uploaded image metadata is incomplete' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.product_images i
      where i.product_id = p_product_id and i.image_url = v_image->>'image_url'
    ) then
      insert into public.product_images(product_id, image_url, alt_text, sort_order, is_primary)
      values (p_product_id, v_image->>'image_url', v_image->>'alt_text', v_next_sort_order + v_image_index, false);
    end if;
    v_image_index := v_image_index + 1;
  end loop;

  if p_primary_image_id is not null then
    update public.product_images set is_primary = true where id = p_primary_image_id and product_id = p_product_id;
  elsif p_primary_new_image_index is not null then
    update public.product_images set is_primary = true
    where product_id = p_product_id
      and image_url = p_new_images->p_primary_new_image_index->>'image_url';
  else
    update public.product_images set is_primary = true
    where id = (select i.id from public.product_images i where i.product_id = p_product_id order by i.sort_order, i.id limit 1);
  end if;
  return jsonb_build_object('id', v_product.id, 'name', v_product.name, 'slug', v_product.slug);
end;
$$;

revoke all on function public.update_product_transaction(uuid,jsonb,jsonb,uuid[],uuid,jsonb,integer)
  from public, anon;
grant execute on function public.update_product_transaction(uuid,jsonb,jsonb,uuid[],uuid,jsonb,integer)
  to authenticated;
