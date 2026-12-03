-- Atelier Market — relational schema, row-level security and simulated checkout.
-- Target: PostgreSQL 15+ (Supabase compatible).
--
-- This migration is provided for a hosted Postgres/Supabase deployment of the
-- marketplace. The shipped demo build runs on the local persistent driver in
-- src/lib/api/db.ts and has not been pointed at a live database: apply and test
-- this file against a dedicated project before relying on it.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- enums
create type public.user_role as enum ('buyer', 'seller', 'owner');
create type public.user_status as enum ('active', 'banned');
create type public.condition_grade as enum ('mint', 'excellent', 'good', 'fair');
create type public.product_status as enum ('draft', 'active', 'archived');
create type public.order_status as enum ('paid', 'processing', 'shipped', 'delivered', 'cancelled');
create type public.fulfillment_status as enum ('processing', 'shipped', 'delivered', 'cancelled');
create type public.payment_status as enum ('simulated_paid', 'simulated_declined');

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null check (char_length(display_name) between 2 and 60),
  avatar_url text,
  bio text check (bio is null or char_length(bio) <= 300),
  role public.user_role not null default 'buyer',
  status public.user_status not null default 'active',
  default_address jsonb,
  preferred_currency text not null default 'USD' check (preferred_currency in ('USD', 'EUR', 'GBP')),
  created_at timestamptz not null default now()
);

-- The first account to register becomes the marketplace owner.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_exists boolean;
begin
  select exists (select 1 from public.profiles where role = 'owner') into owner_exists;
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    case when owner_exists then 'buyer' else 'owner' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- shops
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null,
  name text not null unique check (char_length(name) between 3 and 40),
  slug text not null unique,
  tagline text not null default '' check (char_length(tagline) <= 80),
  description text not null default '' check (char_length(description) <= 1200),
  logo_url text not null default '',
  banner_url text not null default '',
  accent_color text not null default '#A9722F',
  location text not null default '',
  dispatch_window text not null default 'Ships in 2–3 business days',
  returns_policy text not null default '',
  is_demo boolean not null default false,
  is_closed boolean not null default false,
  created_at timestamptz not null default now()
);
create index shops_owner_idx on public.shops (owner_id);

-- ---------------------------------------------------------------- categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text not null default '',
  sort_order int not null default 0,
  is_active boolean not null default true
);

-- ---------------------------------------------------------------- products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  seller_id uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 3 and 100),
  slug text not null unique,
  description text not null default '',
  price_cents int not null check (price_cents > 0),
  compare_at_price_cents int check (compare_at_price_cents is null or compare_at_price_cents > price_cents),
  currency text not null default 'USD',
  category_id uuid not null references public.categories (id),
  tags text[] not null default '{}' check (array_length(tags, 1) is null or array_length(tags, 1) <= 8),
  brand text,
  condition public.condition_grade not null default 'good',
  year_estimate int check (year_estimate is null or year_estimate between 1900 and extract(year from now())::int),
  included_accessories text,
  stock int not null default 0 check (stock >= 0),
  images text[] not null default '{}' check (array_length(images, 1) is null or array_length(images, 1) <= 6),
  status public.product_status not null default 'draft',
  is_featured boolean not null default false,
  free_shipping boolean not null default false,
  rating_avg numeric(2,1) not null default 0,
  review_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_shop_idx on public.products (shop_id);
create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create index products_search_idx on public.products
  using gin (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(brand, '')));

-- ---------------------------------------------------------------- reviews
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  order_item_id uuid,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  title text not null check (char_length(title) between 3 and 80),
  body text not null check (char_length(body) between 10 and 1200),
  seller_reply text check (seller_reply is null or char_length(seller_reply) <= 500),
  seller_replied_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id, buyer_id, order_item_id)
);
create index reviews_product_idx on public.reviews (product_id);

-- ---------------------------------------------------------------- orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  status public.order_status not null default 'processing',
  subtotal_cents int not null check (subtotal_cents >= 0),
  shipping_cents int not null check (shipping_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  currency text not null default 'USD',
  shipping_address jsonb not null,
  note text,
  payment_status public.payment_status not null default 'simulated_paid',
  card_last4 text not null default '4242',
  timeline jsonb not null default '[]'::jsonb,
  placed_at timestamptz not null default now()
);
create index orders_buyer_idx on public.orders (buyer_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  seller_id uuid references public.profiles (id) on delete set null,
  shop_id uuid references public.shops (id) on delete set null,
  title_snapshot text not null,
  image_snapshot text not null default '',
  unit_price_cents int not null check (unit_price_cents > 0),
  quantity int not null check (quantity > 0),
  fulfillment_status public.fulfillment_status not null default 'processing',
  reviewed boolean not null default false,
  tracking_note text
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_seller_idx on public.order_items (seller_id);

alter table public.reviews
  add constraint reviews_order_item_fk
  foreign key (order_item_id) references public.order_items (id) on delete set null;

-- ---------------------------------------------------------------- cart / wishlist
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity int not null check (quantity > 0),
  -- Price at the time of adding, so the UI can flag a later price change.
  unit_price_cents int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- ---------------------------------------------------------------- settings
create table public.platform_settings (
  id boolean primary key default true check (id),
  site_name text not null default 'Atelier Market',
  logo_url text not null default '',
  favicon_url text not null default '/favicon.svg',
  accent_color text not null default '#A9722F',
  accent_dark_color text not null default '#C99455',
  hero_eyebrow text not null default '',
  hero_title text not null default '',
  hero_subtitle text not null default '',
  hero_image_url text not null default '',
  primary_cta_label text not null default 'Browse the collection',
  primary_cta_href text not null default '/browse',
  secondary_cta_label text not null default 'Open a shop',
  secondary_cta_href text not null default '/sell',
  announcement_text text not null default '',
  announcement_enabled boolean not null default false,
  featured_product_ids uuid[] not null default '{}',
  section_visibility jsonb not null default '{}'::jsonb,
  free_shipping_threshold_cents int not null default 25000,
  flat_shipping_cents int not null default 1200,
  currency_rates jsonb not null default '{"EUR":0.92,"GBP":0.79}'::jsonb,
  enabled_currencies text[] not null default '{USD,EUR,GBP}',
  support_email text not null default '',
  default_returns_policy text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id) values (true) on conflict do nothing;

-- ---------------------------------------------------------------- helpers
create or replace function public.current_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select coalesce((select role = 'owner' from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select coalesce((select status = 'active' from public.profiles where id = auth.uid()), false) $$;

create or replace function public.owns_shop(target_shop uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select exists (select 1 from public.shops where id = target_shop and owner_id = auth.uid()) $$;

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.reviews enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.platform_settings enable row level security;

-- profiles: public read of the directory fields; users update their own row;
-- role and status are owner-only (enforced by trigger below).
create policy "profiles are publicly readable" on public.profiles for select using (true);
create policy "users update their own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "owners manage profiles" on public.profiles for all using (public.is_owner()) with check (public.is_owner());

create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if not public.is_owner() then
    if new.role is distinct from old.role or new.status is distinct from old.status then
      raise exception 'Only the marketplace owner can change role or status';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- shops / categories / products: public read, owner-scoped writes.
create policy "shops are publicly readable" on public.shops for select using (true);
create policy "shop owners write their shop" on public.shops for insert with check (auth.uid() = owner_id);
create policy "shop owners update their shop" on public.shops for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owners manage shops" on public.shops for all using (public.is_owner()) with check (public.is_owner());

create policy "categories are publicly readable" on public.categories for select using (true);
create policy "owners manage categories" on public.categories for all using (public.is_owner()) with check (public.is_owner());

create policy "active products are publicly readable" on public.products
  for select using (status = 'active' or public.owns_shop(shop_id) or public.is_owner());
create policy "shop owners create products" on public.products
  for insert with check (public.owns_shop(shop_id) and public.is_active_user());
create policy "shop owners update products" on public.products
  for update using (public.owns_shop(shop_id) or public.is_owner()) with check (public.owns_shop(shop_id) or public.is_owner());
create policy "shop owners delete products" on public.products
  for delete using (public.owns_shop(shop_id) or public.is_owner());

-- reviews: public read; buyers write for their own delivered, unreviewed item;
-- sellers reply on their own products.
create policy "reviews are publicly readable" on public.reviews for select using (true);
create policy "buyers create reviews for delivered items" on public.reviews for insert with check (
  auth.uid() = buyer_id
  and exists (
    select 1
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.id = order_item_id
      and o.buyer_id = auth.uid()
      and oi.fulfillment_status = 'delivered'
      and oi.reviewed = false
  )
);
create policy "buyers edit their own review" on public.reviews for update using (auth.uid() = buyer_id) with check (auth.uid() = buyer_id);
create policy "sellers reply on their products" on public.reviews for update using (
  exists (
    select 1 from public.products p
    where p.id = product_id and (public.owns_shop(p.shop_id) or public.is_owner())
  )
) with check (true);

-- orders: buyer, participating seller and owner only.
create policy "buyers read their orders" on public.orders for select using (buyer_id = auth.uid() or public.is_owner());
create policy "sellers read orders containing their items" on public.orders for select using (
  exists (select 1 from public.order_items oi where oi.order_id = orders.id and oi.seller_id = auth.uid())
);
create policy "order items follow the order" on public.order_items for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and (o.buyer_id = auth.uid() or public.is_owner())
  )
  or seller_id = auth.uid()
);
create policy "sellers update their own items" on public.order_items for update using (
  seller_id = auth.uid() or public.is_owner()
) with check (
  seller_id = auth.uid() or public.is_owner()
);

-- cart / wishlist: strictly per user.
create policy "cart is per user" on public.cart_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "wishlist is per user" on public.wishlist_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- settings: public read, owner write.
create policy "settings are publicly readable" on public.platform_settings for select using (true);
create policy "owners manage settings" on public.platform_settings for update using (public.is_owner()) with check (public.is_owner());

-- ---------------------------------------------------------------- checkout
-- Server-side totals, stock check and decrement in one transaction so the
-- client can never set its own price or oversell an item.
create or replace function public.place_order(
  p_items jsonb,
  p_address jsonb,
  p_note text default null,
  p_card_last4 text default '4242'
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer uuid := auth.uid();
  v_order public.orders;
  v_subtotal int := 0;
  v_shipping int := 0;
  v_all_free boolean := true;
  v_settings public.platform_settings;
  v_line record;
  v_product public.products;
  v_number text;
  v_order_id uuid := gen_random_uuid();
begin
  if v_buyer is null then
    raise exception 'Sign in to check out';
  end if;
  if not exists (select 1 from public.profiles where id = v_buyer and status = 'active') then
    raise exception 'This account cannot place orders';
  end if;

  select * into v_settings from public.platform_settings where id;

  for v_line in
    select (item ->> 'product_id')::uuid as product_id, (item ->> 'quantity')::int as quantity
    from jsonb_array_elements(p_items) as item
  loop
    select * into v_product from public.products where id = v_line.product_id for update;
    if v_product is null or v_product.status <> 'active' then
      raise exception 'A listing in the cart is no longer available';
    end if;
    if v_product.stock < v_line.quantity then
      raise exception 'Not enough stock for %', v_product.title;
    end if;
    v_subtotal := v_subtotal + v_product.price_cents * v_line.quantity;
    if not v_product.free_shipping then
      v_all_free := false;
    end if;
  end loop;

  if v_subtotal = 0 then
    raise exception 'The cart is empty';
  end if;

  if not v_all_free and v_subtotal < v_settings.free_shipping_threshold_cents then
    v_shipping := v_settings.flat_shipping_cents;
  end if;

  select coalesce(max((regexp_replace(order_number, '\D', '', 'g'))::int), 1041) + 1
    into v_number from public.orders;
  v_number := 'AM-' || v_number::text;

  insert into public.orders (
    id, order_number, buyer_id, status, subtotal_cents, shipping_cents, total_cents,
    shipping_address, note, payment_status, card_last4, timeline
  ) values (
    v_order_id, v_number, v_buyer, 'processing', v_subtotal, v_shipping, v_subtotal + v_shipping,
    p_address, p_note, 'simulated_paid', right(p_card_last4, 4),
    jsonb_build_array(
      jsonb_build_object('status', 'paid', 'at', now()),
      jsonb_build_object('status', 'processing', 'at', now())
    )
  ) returning * into v_order;

  for v_line in
    select (item ->> 'product_id')::uuid as product_id, (item ->> 'quantity')::int as quantity
    from jsonb_array_elements(p_items) as item
  loop
    select * into v_product from public.products where id = v_line.product_id;
    insert into public.order_items (
      order_id, product_id, seller_id, shop_id, title_snapshot, image_snapshot,
      unit_price_cents, quantity, fulfillment_status
    ) values (
      v_order_id, v_product.id, v_product.seller_id, v_product.shop_id, v_product.title,
      coalesce(v_product.images[1], ''), v_product.price_cents, v_line.quantity, 'processing'
    );
    update public.products
      set stock = stock - v_line.quantity, updated_at = now()
      where id = v_product.id;
  end loop;

  delete from public.cart_items where user_id = v_buyer;
  return v_order;
end;
$$;

-- Keeps the product rating aggregate correct without trusting the client.
create or replace function public.recalc_product_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p
    set rating_avg = coalesce((select round(avg(rating)::numeric, 1) from public.reviews where product_id = v_product), 0),
        review_count = (select count(*) from public.reviews where product_id = v_product),
        updated_at = now()
    where p.id = v_product;
  return null;
end;
$$;

create trigger reviews_recalc_rating
  after insert or update or delete on public.reviews
  for each row execute function public.recalc_product_rating();

-- ---------------------------------------------------------------- grants
-- Supabase's Data API needs explicit grants for new public tables.
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.shops, public.categories, public.products,
  public.reviews, public.platform_settings to anon, authenticated;
grant select, insert, update, delete on public.cart_items, public.wishlist_items to authenticated;
grant select, insert, update on public.products, public.shops, public.reviews to authenticated;
grant select, insert on public.orders, public.order_items to authenticated;
grant update on public.orders, public.order_items to authenticated;
grant update on public.profiles, public.platform_settings to authenticated;
grant insert, update, delete on public.categories to authenticated;
grant execute on function public.place_order(jsonb, jsonb, text, text) to authenticated;
