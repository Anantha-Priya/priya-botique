create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null
    check (char_length(btrim(full_name)) between 2 and 120),
  email text not null
    check (char_length(btrim(email)) between 3 and 254),
  subject text not null
    check (subject in (
      'Order Enquiry',
      'Product Information',
      'Shipping and Delivery',
      'Return or Exchange',
      'Payment Enquiry',
      'Other'
    )),
  order_id text
    check (order_id is null or char_length(btrim(order_id)) <= 100),
  message text not null
    check (char_length(btrim(message)) between 10 and 5000),
  status text not null default 'new'
    check (status in ('new', 'in_progress', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index contact_messages_status_created_at_idx
  on public.contact_messages (status, created_at desc);

create trigger contact_messages_set_updated_at
before update on public.contact_messages
for each row execute function public.set_updated_at();

alter table public.contact_messages enable row level security;

revoke all on table public.contact_messages from public, anon, authenticated, service_role;
grant insert on table public.contact_messages to service_role;
grant select on table public.contact_messages to authenticated;
grant update (status) on table public.contact_messages to authenticated;

create policy "Admins can read contact messages"
on public.contact_messages
for select
to authenticated
using (public.is_admin());

create policy "Admins can update contact message status"
on public.contact_messages
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());
