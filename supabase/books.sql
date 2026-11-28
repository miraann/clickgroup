-- ============================================================
-- PDF Books shop — books, payment methods, orders, private PDF storage
-- Run this ONCE in the Supabase SQL Editor (after admin_only_policies.sql).
--
-- How it works
--   • Free books: anyone can download, through /api/books/<id>/download.
--   • Paid books: the buyer pays by FIB / FastPay / ZainCash / Qi Card,
--     submits the transaction ID, and the admin approves the order.
--     The buyer's private order page then unlocks the download.
--   • PDFs live in a PRIVATE bucket. Visitors never get a permanent link,
--     only a 60-second signed link created on the server.
--   • The server needs SUPABASE_SERVICE_ROLE_KEY in its environment.
-- ============================================================

create extension if not exists "uuid-ossp";

-- ── 1. Books ─────────────────────────────────────────────────
create table if not exists public.books (
  id             uuid primary key default uuid_generate_v4(),
  title_en       text        not null,
  title_ku       text        not null default '',
  author         text        not null default '',
  desc_en        text        not null default '',
  desc_ku        text        not null default '',
  cover_url      text,
  pdf_path       text,                         -- object path in the private 'book-files' bucket
  pages          integer,
  price_iqd      integer     not null default 0 check (price_iqd >= 0),
  is_free        boolean     not null default false,
  active         boolean     not null default true,
  order_index    integer     not null default 0,
  download_count integer     not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

alter table public.books enable row level security;

drop policy if exists "Public read active books" on public.books;
create policy "Public read active books" on public.books
  for select to anon, authenticated using (active = true);

drop policy if exists "Admin full access books" on public.books;
create policy "Admin full access books" on public.books
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop trigger if exists books_updated_at on public.books;
create trigger books_updated_at before update on public.books
  for each row execute function public.handle_updated_at();

-- ── 2. Payment methods (account numbers shown to buyers) ─────
create table if not exists public.payment_methods (
  id              uuid primary key default uuid_generate_v4(),
  name_en         text        not null,
  name_ku         text        not null default '',
  account_name    text        not null default '',
  account_number  text        not null default '',
  instructions_en text        not null default '',
  instructions_ku text        not null default '',
  active          boolean     not null default true,
  order_index     integer     not null default 0,
  created_at      timestamptz not null default now()
);

alter table public.payment_methods enable row level security;

drop policy if exists "Public read active payment methods" on public.payment_methods;
create policy "Public read active payment methods" on public.payment_methods
  for select to anon, authenticated using (active = true);

drop policy if exists "Admin full access payment methods" on public.payment_methods;
create policy "Admin full access payment methods" on public.payment_methods
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Seeded HIDDEN: fill in your account numbers in Admin → Payment Methods, then switch them on.
insert into public.payment_methods (name_en, name_ku, order_index, active)
select v.name_en, v.name_ku, v.ord, false
from (values
  ('FIB (First Iraqi Bank)', 'FIB (یەکەم بانکی عێراقی)', 1),
  ('FastPay',                'فاست پەی',                 2),
  ('ZainCash',               'زەین کاش',                 3),
  ('Qi Card',                'کی کارد',                  4)
) as v(name_en, name_ku, ord)
where not exists (select 1 from public.payment_methods);

-- ── 3. Orders ────────────────────────────────────────────────
create table if not exists public.book_orders (
  id             uuid primary key default uuid_generate_v4(),
  token          uuid        not null unique default uuid_generate_v4(), -- secret in the buyer's order link
  book_id        uuid        references public.books (id) on delete set null,
  book_title     text        not null,                                    -- kept even if the book is deleted
  amount_iqd     integer     not null,
  full_name      text        not null,
  phone          text        not null,
  payment_method text        not null,
  transaction_id text        not null,
  note           text,
  status         text        not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  download_count integer     not null default 0,
  paid_at        timestamptz,
  created_at     timestamptz not null default now()
);

create index if not exists book_orders_created_at_idx on public.book_orders (created_at desc);
create index if not exists book_orders_status_idx     on public.book_orders (status);

-- Only the admin reads or changes orders through the API.
-- Buyers create and read orders through the server (service role), never directly.
alter table public.book_orders enable row level security;

drop policy if exists "Admin full access book orders" on public.book_orders;
create policy "Admin full access book orders" on public.book_orders
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ── 4. Private storage bucket for the PDFs ───────────────────
-- 50 MB per file (the Supabase free-plan maximum).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-files', 'book-files', false, 52428800, array['application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Admin only. No public read policy: downloads go through signed links from the server.
drop policy if exists "Admin read book files"   on storage.objects;
drop policy if exists "Admin upload book files" on storage.objects;
drop policy if exists "Admin update book files" on storage.objects;
drop policy if exists "Admin delete book files" on storage.objects;

create policy "Admin read book files" on storage.objects
  for select to authenticated
  using (bucket_id = 'book-files' and public.is_admin());
create policy "Admin upload book files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'book-files' and public.is_admin());
create policy "Admin update book files" on storage.objects
  for update to authenticated
  using (bucket_id = 'book-files' and public.is_admin())
  with check (bucket_id = 'book-files' and public.is_admin());
create policy "Admin delete book files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'book-files' and public.is_admin());

-- Book covers go in the existing public 'site-assets' bucket (books/ folder),
-- which admin_only_policies.sql already protects.

-- ── 5. Realtime (live updates in admin and on the homepage) ──
do $$
begin
  begin alter publication supabase_realtime add table public.books;           exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.payment_methods; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.book_orders;     exception when duplicate_object then null; end;
end $$;
