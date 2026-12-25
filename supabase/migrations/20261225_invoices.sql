-- Invoices: the generator at /admin/invoices.
--
-- Two tables, both admin-only. Nobody but an admin can read, write or delete
-- a row: there is no public or own-row policy, so a shopper's session sees an
-- empty table and every write from it is refused. `public.is_admin()` is the
-- same check the CMS and inbox tables already use.
--
--   invoice_clients  saved bill-to details, reused from the client picker
--   invoices         one row per invoice; the line items, tax and payment
--                    details live in `doc` (jsonb) exactly as the editor
--                    holds them, and the columns beside it are copies kept
--                    for listing, searching and sorting.
--
-- Numbering: `next_invoice_number(year)` returns LB-<year>-<nnnn>, one past
-- the highest number already used that year. The unique constraint on
-- `number` is the real guard; the function only proposes.
--
-- Safe to run more than once.
--
-- Applied to project vwuuwommxvqtgzlsndip on 2026-12-25. To run by hand:
-- Supabase dashboard → SQL Editor → paste → Run.

create table if not exists public.invoice_clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  email text,
  phone text,
  address text,
  gstin text,
  state text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid')),
  client_name text not null default '',
  client_email text,
  issue_date date not null default current_date,
  due_date date,
  total_inr numeric(12, 2) not null default 0,
  doc jsonb not null default '{}'::jsonb,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists invoices_issue_date_idx on public.invoices (issue_date desc);
create index if not exists invoices_status_idx on public.invoices (status);

alter table public.invoice_clients enable row level security;
alter table public.invoices enable row level security;

drop policy if exists "invoice_clients_admin_all" on public.invoice_clients;
create policy "invoice_clients_admin_all" on public.invoice_clients
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "invoices_admin_all" on public.invoices;
create policy "invoices_admin_all" on public.invoices
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.next_invoice_number(year int default extract(year from now())::int)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  prefix text := 'LB-' || year::text || '-';
  last int;
begin
  select coalesce(max(substring(number from length(prefix) + 1)::int), 0)
    into last
    from public.invoices
   where number like prefix || '%'
     and substring(number from length(prefix) + 1) ~ '^[0-9]+$';
  return prefix || lpad((last + 1)::text, 4, '0');
end;
$$;

revoke all on function public.next_invoice_number(int) from public, anon;
grant execute on function public.next_invoice_number(int) to authenticated;
