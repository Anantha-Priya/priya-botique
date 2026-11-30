begin;
select plan(15);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'contact-admin-test@example.invalid'),
  ('22222222-2222-4222-8222-222222222222', 'contact-customer-test@example.invalid');

update public.profiles set role = 'admin'
where id = '11111111-1111-4111-8111-111111111111';

insert into public.contact_messages (
  id, full_name, email, subject, message
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Contact RLS Test',
  'contact-customer-test@example.invalid',
  'Other',
  'This is a test message for contact enquiry RLS.'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.contact_messages'::regclass),
  'RLS is enabled on contact messages'
);
select ok(not has_table_privilege('anon', 'public.contact_messages', 'select'), 'anonymous visitors cannot read contact messages');
select ok(not has_table_privilege('anon', 'public.contact_messages', 'insert'), 'anonymous visitors cannot insert directly');
select ok(not has_table_privilege('anon', 'public.contact_messages', 'update'), 'anonymous visitors cannot update messages');
select ok(has_table_privilege('service_role', 'public.contact_messages', 'insert'), 'trusted server client can insert submissions');
select ok(not has_table_privilege('service_role', 'public.contact_messages', 'select'), 'trusted server client is not granted enquiry reads');
select ok(has_table_privilege('authenticated', 'public.contact_messages', 'select'), 'authenticated role has read grant for RLS filtering');
select ok(has_column_privilege('authenticated', 'public.contact_messages', 'status', 'update'), 'authenticated role can request status updates subject to RLS');
select ok(not has_column_privilege('authenticated', 'public.contact_messages', 'message', 'update'), 'authenticated role cannot update message content');

set local role anon;
select throws_ok(
  $$select id from public.contact_messages$$,
  '42501', null,
  'anonymous visitors cannot retrieve enquiry data'
);

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
select is_empty(
  $$select id from public.contact_messages$$,
  'a customer cannot read enquiries'
);
select is_empty(
  $$update public.contact_messages set status = 'resolved' returning id$$,
  'a customer cannot update enquiry status'
);

set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select results_eq(
  $$select id from public.contact_messages$$,
  array['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid],
  'an admin can retrieve enquiries'
);
select results_eq(
  $$update public.contact_messages set status = 'in_progress' returning status$$,
  array['in_progress'::text],
  'an admin can update enquiry status'
);
select throws_ok(
  $$update public.contact_messages set message = 'changed'$$,
  '42501', null,
  'an admin cannot edit the submitted enquiry content'
);

select * from finish();
rollback;
