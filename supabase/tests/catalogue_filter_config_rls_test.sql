begin;
select plan(11);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'filter-config-admin@example.invalid'),
  ('22222222-2222-4222-8222-222222222222', 'filter-config-customer@example.invalid');

update public.profiles set role = 'admin'
where id = '11111111-1111-4111-8111-111111111111';

insert into public.categories (id, name, slug, is_active)
values
  ('33333333-3333-4333-8333-333333333331', 'Filter config active', 'filter-config-active', true),
  ('33333333-3333-4333-8333-333333333332', 'Filter config inactive', 'filter-config-inactive', false),
  ('33333333-3333-4333-8333-333333333333', 'Filter config new', 'filter-config-new', true);

insert into public.catalogue_filter_configurations (category_slug, filters, is_active)
values
  ('filter-config-active', '[]'::jsonb, true),
  ('filter-config-inactive', '[]'::jsonb, false);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.catalogue_filter_configurations'::regclass),
  'RLS is enabled on filter configurations'
);
select ok(has_table_privilege('anon', 'public.catalogue_filter_configurations', 'select'), 'public role has read grant subject to RLS');
select ok(not has_table_privilege('anon', 'public.catalogue_filter_configurations', 'insert'), 'public role cannot write configurations');
select ok(has_table_privilege('authenticated', 'public.catalogue_filter_configurations', 'insert'), 'authenticated role has write grant subject to admin RLS');

set local role anon;
select results_eq(
  $$select category_slug
    from public.catalogue_filter_configurations
    where category_slug like 'filter-config-%'
    order by category_slug$$,
  array['filter-config-active'::text],
  'public visitors can read active configurations only'
);

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select throws_ok(
  $$insert into public.catalogue_filter_configurations (category_slug, filters) values ('filter-config-active', '[]'::jsonb)$$,
  '42501', null,
  'customers cannot create or overwrite filter configurations'
);
select is_empty(
  $$update public.catalogue_filter_configurations set filters = '[]'::jsonb where category_slug = 'filter-config-active' returning category_slug$$,
  'customers cannot update filter configurations'
);
select is_empty(
  $$delete from public.catalogue_filter_configurations where category_slug = 'filter-config-inactive' returning category_slug$$,
  'customers cannot delete filter configurations'
);

set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select lives_ok(
  $$insert into public.catalogue_filter_configurations (category_slug, filters) values ('filter-config-new', '[]'::jsonb)$$,
  'admins can create filter configurations'
);
select lives_ok(
  $$update public.catalogue_filter_configurations set filters = '[{"id":"material"}]'::jsonb where category_slug = 'filter-config-active'$$,
  'admins can update filter configurations'
);
select lives_ok(
  $$delete from public.catalogue_filter_configurations where category_slug = 'filter-config-inactive'$$,
  'admins can delete filter configurations'
);

select * from finish();
rollback;
