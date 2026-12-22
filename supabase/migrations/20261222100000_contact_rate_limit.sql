-- Shared contact form rate limiting (HMAC-pseudonymized IP).
-- Isolated from search_rate_limits. Service-role only access via RPC.

create table if not exists public.contact_rate_limits (
  ip_hash text not null check (length(btrim(ip_hash)) > 0),
  bucket_start timestamptz not null,
  request_count integer not null default 1 check (request_count >= 1),
  expires_at timestamptz not null,
  primary key (ip_hash, bucket_start)
);

create index if not exists contact_rate_limits_expires_at_idx
  on public.contact_rate_limits (expires_at);

alter table public.contact_rate_limits enable row level security;

revoke all on table public.contact_rate_limits
  from public, anon, authenticated;
grant select, insert, update, delete on table public.contact_rate_limits
  to service_role;

create or replace function public.consume_contact_rate_limit(
  p_ip_hash text,
  p_limit integer default 5,
  p_window_seconds integer default 600,
  p_cleanup_batch integer default 100
)
returns table (
  allowed boolean,
  request_count integer,
  remaining integer,
  retry_after_seconds integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_window integer := greatest(1, coalesce(p_window_seconds, 600));
  v_limit integer := greatest(1, coalesce(p_limit, 5));
  v_cleanup integer := greatest(0, least(coalesce(p_cleanup_batch, 100), 500));
  v_bucket_start timestamptz;
  v_expires_at timestamptz;
  v_count integer;
begin
  if p_ip_hash is null or length(btrim(p_ip_hash)) = 0 then
    raise exception 'p_ip_hash must be a non-empty HMAC digest';
  end if;

  v_bucket_start := to_timestamp(
    floor(extract(epoch from v_now) / v_window) * v_window
  );
  v_expires_at := v_bucket_start + make_interval(secs => v_window);

  if v_cleanup > 0 then
    delete from public.contact_rate_limits
    where (ip_hash, bucket_start) in (
      select c.ip_hash, c.bucket_start
      from public.contact_rate_limits as c
      where c.expires_at <= v_now
      order by c.expires_at asc
      limit v_cleanup
    );
  end if;

  insert into public.contact_rate_limits (
    ip_hash,
    bucket_start,
    request_count,
    expires_at
  )
  values (
    p_ip_hash,
    v_bucket_start,
    1,
    v_expires_at
  )
  on conflict (ip_hash, bucket_start)
  do update set
    request_count = public.contact_rate_limits.request_count + 1,
    expires_at = greatest(public.contact_rate_limits.expires_at, excluded.expires_at)
  returning public.contact_rate_limits.request_count into v_count;

  return query select
    (v_count <= v_limit) as allowed,
    v_count as request_count,
    greatest(0, v_limit - v_count) as remaining,
    case
      when v_count <= v_limit then 0
      else greatest(1, ceil(extract(epoch from (v_expires_at - v_now)))::integer)
    end as retry_after_seconds,
    v_expires_at as reset_at;
end;
$$;

revoke all on function public.consume_contact_rate_limit(text, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_contact_rate_limit(text, integer, integer, integer)
  to service_role;
