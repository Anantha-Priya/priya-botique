-- Shared search rate limiting (HMAC-pseudonymized IP) and shared search result cache.
-- Do NOT store raw IP addresses. Service-role only access via RPCs.

create table if not exists public.search_rate_limits (
  ip_hash text not null check (length(btrim(ip_hash)) > 0),
  bucket_start timestamptz not null,
  request_count integer not null default 1 check (request_count >= 1),
  expires_at timestamptz not null,
  primary key (ip_hash, bucket_start)
);

create index if not exists search_rate_limits_expires_at_idx
  on public.search_rate_limits (expires_at);

alter table public.search_rate_limits enable row level security;

revoke all on table public.search_rate_limits
  from public, anon, authenticated;
grant select, insert, update, delete on table public.search_rate_limits
  to service_role;

create or replace function public.consume_search_rate_limit(
  p_ip_hash text,
  p_limit integer default 120,
  p_window_seconds integer default 60,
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
  v_window integer := greatest(1, coalesce(p_window_seconds, 60));
  v_limit integer := greatest(1, coalesce(p_limit, 120));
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
    delete from public.search_rate_limits
    where (ip_hash, bucket_start) in (
      select s.ip_hash, s.bucket_start
      from public.search_rate_limits as s
      where s.expires_at <= v_now
      order by s.expires_at asc
      limit v_cleanup
    );
  end if;

  insert into public.search_rate_limits (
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
    request_count = public.search_rate_limits.request_count + 1,
    expires_at = greatest(public.search_rate_limits.expires_at, excluded.expires_at)
  returning public.search_rate_limits.request_count into v_count;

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

revoke all on function public.consume_search_rate_limit(text, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_search_rate_limit(text, integer, integer, integer)
  to service_role;

-- Shared PostgreSQL search cache (zero extra cost, shared across serverless instances).
create table if not exists public.search_cache (
  cache_key text primary key check (length(btrim(cache_key)) > 0),
  normalized_query text not null,
  result_limit integer not null check (result_limit > 0),
  payload jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists search_cache_expires_at_idx
  on public.search_cache (expires_at);

alter table public.search_cache enable row level security;

revoke all on table public.search_cache
  from public, anon, authenticated;
grant select, insert, update, delete on table public.search_cache
  to service_role;

create or replace function public.invalidate_search_cache()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.search_cache;
  return null;
end;
$$;

revoke all on function public.invalidate_search_cache()
  from public, anon, authenticated;

drop trigger if exists products_invalidate_search_cache on public.products;
create trigger products_invalidate_search_cache
after insert or update or delete on public.products
for each statement execute function public.invalidate_search_cache();

drop trigger if exists product_images_invalidate_search_cache on public.product_images;
create trigger product_images_invalidate_search_cache
after insert or update or delete on public.product_images
for each statement execute function public.invalidate_search_cache();

drop trigger if exists product_variants_invalidate_search_cache on public.product_variants;
create trigger product_variants_invalidate_search_cache
after insert or update or delete on public.product_variants
for each statement execute function public.invalidate_search_cache();

drop trigger if exists categories_invalidate_search_cache on public.categories;
create trigger categories_invalidate_search_cache
after insert or update or delete on public.categories
for each statement execute function public.invalidate_search_cache();
