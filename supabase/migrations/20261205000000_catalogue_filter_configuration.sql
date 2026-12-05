create table public.catalogue_filter_configurations (
  category_slug text primary key
    references public.categories (slug) on update cascade on delete cascade,
  filters jsonb not null default '[]'::jsonb
    check (jsonb_typeof(filters) = 'array'),
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create trigger catalogue_filter_configurations_set_updated_at
before update on public.catalogue_filter_configurations
for each row execute function public.set_updated_at();

alter table public.catalogue_filter_configurations enable row level security;
revoke all on table public.catalogue_filter_configurations from public, anon, authenticated;
grant select on table public.catalogue_filter_configurations to anon, authenticated;
grant insert, update, delete on table public.catalogue_filter_configurations to authenticated;

create policy "Public can read active catalogue filter configurations"
on public.catalogue_filter_configurations for select
to anon, authenticated
using (is_active);

create policy "Admins can manage catalogue filter configurations"
on public.catalogue_filter_configurations for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

insert into public.catalogue_filter_configurations (category_slug, filters)
select categories.slug, defaults.filters
from (values
  ('clothing', '[{"id":"size","label":"Size","source":"variant.size","type":"multi-select","enabled":true,"order":0,"options":[{"value":"XS","label":"XS","enabled":true,"order":0},{"value":"S","label":"S","enabled":true,"order":1},{"value":"M","label":"M","enabled":true,"order":2},{"value":"L","label":"L","enabled":true,"order":3},{"value":"XL","label":"XL","enabled":true,"order":4},{"value":"XXL","label":"XXL","enabled":true,"order":5},{"value":"Free Size","label":"Free Size","enabled":true,"order":6}]},{"id":"colour","label":"Colour","source":"variant.color","type":"checkbox","enabled":true,"order":1,"options":[]},{"id":"material","label":"Material","source":"product.fabric","type":"dropdown","enabled":true,"order":2,"options":[]},{"id":"price","label":"Price","source":"product.base_price","type":"price-range","enabled":true,"order":3,"options":[],"price":{"min":0,"max":100000,"step":500}}]'::jsonb),
  ('jewellery', '[{"id":"jewellery-type","label":"Jewellery Type","source":"product.attribute:jewellery_type","type":"dropdown","enabled":true,"order":0,"options":[]},{"id":"colour","label":"Colour","source":"variant.color","type":"checkbox","enabled":true,"order":1,"options":[]},{"id":"material","label":"Material","source":"product.fabric","type":"dropdown","enabled":true,"order":2,"options":[]},{"id":"price","label":"Price","source":"product.base_price","type":"price-range","enabled":true,"order":3,"options":[],"price":{"min":0,"max":100000,"step":500}}]'::jsonb),
  ('accessories', '[{"id":"accessory-type","label":"Accessory Type","source":"product.attribute:accessory_type","type":"dropdown","enabled":true,"order":0,"options":[]},{"id":"colour","label":"Colour","source":"variant.color","type":"checkbox","enabled":true,"order":1,"options":[]},{"id":"material","label":"Material","source":"product.fabric","type":"dropdown","enabled":true,"order":2,"options":[]},{"id":"price","label":"Price","source":"product.base_price","type":"price-range","enabled":true,"order":3,"options":[],"price":{"min":0,"max":100000,"step":500}}]'::jsonb)
) as defaults(category_slug, filters)
join public.categories on categories.slug = defaults.category_slug
on conflict (category_slug) do nothing;

update public.catalogue_filter_configurations
set filters = jsonb_insert(
  filters,
  '{0}',
  '{"id":"clothing-type","label":"Clothing Type","source":"product.attribute:product_type","type":"dropdown","enabled":true,"order":0,"options":[]}'::jsonb,
  false
)
where category_slug = 'clothing';

update public.catalogue_filter_configurations
set filters = jsonb_set(filters, '{0,source}', '"product.attribute:product_type"'::jsonb)
where category_slug in ('jewellery', 'accessories');
