-- Stock guards: close the hole left open in 20261003_harden_and_index.sql.
--
-- Applied to the live project (limon-bandit-shop) on 2026-12-05. Safe to
-- re-run.
--
-- The problem. `reserve_stock` and `release_stock` run as the definer and
-- were executable by any signed-in account, with no check on who was calling
-- or how much they asked for. From the browser console, anyone with an
-- account could:
--   * call release_stock with a large qty and raise any product's stock —
--     the shop then sells tees that do not exist;
--   * call reserve_stock repeatedly and zero every product — the shop reads
--     sold out until an admin notices.
--
-- The fix, without moving the money path:
--   1. release_stock ADDS stock, so it is for admins (cancelling an order in
--      the inbox) and the service role (checkout's rollback, server-side)
--      only. A shopper has no reason to call it.
--   2. reserve_stock stays callable by a signed-in shopper — checkout runs as
--      the buyer — but it now refuses more than 40 lines or more than 20 of
--      one line (the same limits checkout's own schema sets in
--      src/lib/orders.ts — keep them in step, or a basket checkout accepts
--      is refused here), and more than 8 reservations per person per hour. A
--      real buyer makes one call per order; a script draining the catalogue
--      is stopped at eight.

create table if not exists public.stock_reservations (
  id bigserial primary key,
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists stock_reservations_user_at on public.stock_reservations (user_id, at desc);
-- Only the definer function below reads or writes it.
alter table public.stock_reservations enable row level security;
revoke all on public.stock_reservations from public, anon, authenticated;

create or replace function public.reserve_stock(items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  doc jsonb;
  it jsonb;
  pid text;
  want int;
  idx int;
  have int;
  short jsonb := '[]'::jsonb;
  uid uuid := auth.uid();
  recent int;
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'error', 'signin');
  end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 40 then
    return jsonb_build_object('ok', false, 'error', 'too_many_lines');
  end if;
  if exists (
    select 1 from jsonb_array_elements(items) e
    where coalesce((e ->> 'qty')::int, 0) > 20
  ) then
    return jsonb_build_object('ok', false, 'error', 'qty');
  end if;

  select count(*) into recent
  from stock_reservations
  where user_id = uid and at > now() - interval '1 hour';
  if recent >= 8 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;
  insert into stock_reservations (user_id) values (uid);
  delete from stock_reservations where at < now() - interval '1 day';

  select data into doc from cms_documents where key = 'commerce.products' for update;

  if doc is null or jsonb_typeof(doc) <> 'array' then
    return jsonb_build_object('ok', true, 'applied', false);
  end if;

  for it in select * from jsonb_array_elements(items) loop
    pid := it ->> 'product_id';
    want := coalesce((it ->> 'qty')::int, 0);
    if want <= 0 then continue; end if;

    select ord - 1 into idx
    from jsonb_array_elements(doc) with ordinality as e(value, ord)
    where e.value ->> 'id' = pid
    limit 1;

    if idx is null then continue; end if;
    if coalesce((doc -> idx ->> 'digital')::boolean, false) then continue; end if;

    have := coalesce((doc -> idx ->> 'stock')::int, 0);
    if have < want then
      short := short || jsonb_build_object('product_id', pid, 'title', doc -> idx ->> 'title',
                                           'available', have, 'wanted', want);
    end if;
  end loop;

  if jsonb_array_length(short) > 0 then
    return jsonb_build_object('ok', false, 'shortages', short);
  end if;

  for it in select * from jsonb_array_elements(items) loop
    pid := it ->> 'product_id';
    want := coalesce((it ->> 'qty')::int, 0);
    if want <= 0 then continue; end if;

    select ord - 1 into idx
    from jsonb_array_elements(doc) with ordinality as e(value, ord)
    where e.value ->> 'id' = pid
    limit 1;

    if idx is null then continue; end if;
    if coalesce((doc -> idx ->> 'digital')::boolean, false) then continue; end if;

    have := coalesce((doc -> idx ->> 'stock')::int, 0);
    doc := jsonb_set(doc, array[idx::text, 'stock'], to_jsonb(greatest(0, have - want)));
  end loop;

  update cms_documents
     set data = doc, updated_by = coalesce(updated_by, 'shop')
   where key = 'commerce.products';

  return jsonb_build_object('ok', true, 'applied', true);
end;
$$;

create or replace function public.release_stock(items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  doc jsonb;
  it jsonb;
  pid text;
  qty int;
  idx int;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or public.is_admin()) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  select data into doc from cms_documents where key = 'commerce.products' for update;
  if doc is null or jsonb_typeof(doc) <> 'array' then
    return jsonb_build_object('ok', true, 'applied', false);
  end if;

  for it in select * from jsonb_array_elements(items) loop
    pid := it ->> 'product_id';
    qty := least(coalesce((it ->> 'qty')::int, 0), 20);
    if qty <= 0 then continue; end if;

    select ord - 1 into idx
    from jsonb_array_elements(doc) with ordinality as e(value, ord)
    where e.value ->> 'id' = pid
    limit 1;

    if idx is null then continue; end if;
    if coalesce((doc -> idx ->> 'digital')::boolean, false) then continue; end if;

    doc := jsonb_set(doc, array[idx::text, 'stock'],
                     to_jsonb(coalesce((doc -> idx ->> 'stock')::int, 0) + qty));
  end loop;

  update cms_documents set data = doc where key = 'commerce.products';
  return jsonb_build_object('ok', true, 'applied', true);
end;
$$;

revoke all on function public.reserve_stock(jsonb) from public, anon;
revoke all on function public.release_stock(jsonb) from public, anon;
grant execute on function public.reserve_stock(jsonb) to authenticated;
-- still granted so the admin's inbox (a signed-in admin) can call it; the
-- body refuses everyone else.
grant execute on function public.release_stock(jsonb) to authenticated, service_role;
