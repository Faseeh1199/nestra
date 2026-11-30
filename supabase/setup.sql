-- NUSTStore: complete database setup. Paste this whole file into Supabase → SQL Editor → Run (once).
-- Generated from supabase/migrations/*.sql

-- ===== supabase/migrations/0001_nestra_schema.sql =====
-- =====================================================================
-- NUSTStore – Campus Lifestyle & Sharing Marketplace
-- Initial schema: tables, enums, indexes, constraints, triggers, RLS.
-- Target: Supabase (PostgreSQL 15+). Run with `supabase db push`.
-- =====================================================================

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";   -- rental double-booking guard
create extension if not exists "pg_trgm";      -- fast fuzzy search

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type app_role as enum ('student','seller','accommodation_provider','cleaning_provider','inspector','admin','super_admin');
create type listing_status as enum ('draft','pending_review','active','paused','reserved','completed','rejected','archived');
create type listing_type as enum ('sale','rent','swap','donation');
create type item_condition as enum ('new','like_new','good','fair','needs_repair');
create type request_status as enum ('pending','accepted','rejected','cancelled','confirmed','in_progress','completed','disputed');
create type inspection_status as enum ('draft','submitted','approved','suspended','rejected');
create type inspection_template_kind as enum ('item','electrical','accommodation','cleaning_service');
create type gender_policy as enum ('boys','girls','mixed');
create type room_type as enum ('single','shared','private','paying_guest');
create type stay_term as enum ('short','long','both');
create type report_status as enum ('open','reviewing','resolved','dismissed');

-- ---------------------------------------------------------------------
-- Platform settings (single row, admin-editable)
-- ---------------------------------------------------------------------
create table platform_settings (
  id boolean primary key default true check (id),
  -- Accepted institutional e-mail domains. Intentionally EMPTY by default:
  -- populate only with domains confirmed by NUST IT (e.g. via admin panel).
  allowed_email_domains text[] not null default '{}',
  enforce_email_domains boolean not null default true,
  whatsapp_community_url text,
  support_email text,
  updated_at timestamptz not null default now()
);
insert into platform_settings (id) values (true);

-- ---------------------------------------------------------------------
-- Profiles & roles
-- ---------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  registration_number text unique,
  school text,
  hostel text,
  contact_number text,            -- private: exposed only via get_contact_for()
  avatar_url text,
  bio text,
  student_verified boolean not null default false,  -- set by admin only
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_roles (
  user_id uuid not null references profiles(id) on delete cascade,
  role app_role not null,
  granted_by uuid references profiles(id),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.has_role(r app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role = r)
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role in ('admin','super_admin'))
$$;

-- New auth user -> enforce domain + create profile + default student role
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  s platform_settings;
  domain text := lower(split_part(new.email, '@', 2));
begin
  select * into s from platform_settings where id;
  if s.enforce_email_domains then
    if coalesce(array_length(s.allowed_email_domains,1),0) = 0 then
      raise exception 'Registration is closed: no institutional e-mail domains have been configured.';
    end if;
    if not (domain = any (s.allowed_email_domains)) then
      raise exception 'Please register with an accepted NUST e-mail address.';
    end if;
  end if;
  insert into profiles (id, full_name, email, registration_number, school, hostel, contact_number)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    nullif(new.raw_user_meta_data->>'registration_number',''),
    nullif(new.raw_user_meta_data->>'school',''),
    nullif(new.raw_user_meta_data->>'hostel',''),
    nullif(new.raw_user_meta_data->>'contact_number','')
  );
  insert into user_roles (user_id, role) values (new.id, 'student');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Generic updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger trg_profiles_touch before update on profiles for each row execute function touch_updated_at();

-- ---------------------------------------------------------------------
-- Accommodation
-- ---------------------------------------------------------------------
create table accommodation_listings (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  description text not null,
  gender gender_policy not null,
  room_type room_type not null,
  term stay_term not null default 'long',
  address text not null,
  area text not null,
  distance_km numeric(5,2) check (distance_km >= 0),
  monthly_rent integer not null check (monthly_rent >= 0),         -- PKR
  security_deposit integer not null default 0 check (security_deposit >= 0),
  capacity smallint not null default 1 check (capacity > 0),
  rooms_available smallint not null default 0 check (rooms_available >= 0),
  available_from date,
  furnished boolean not null default false,
  attached_bath boolean not null default false,
  air_conditioned boolean not null default false,
  wifi boolean not null default false,
  laundry boolean not null default false,
  mess boolean not null default false,
  power_backup boolean not null default false,
  security_notes text,
  rules text[] not null default '{}',
  images text[] not null default '{}',
  status listing_status not null default 'pending_review',
  -- "Verified" is written ONLY by staff after an approved verification visit.
  verified_at timestamptz,
  verified_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on accommodation_listings (status, monthly_rent);
create index on accommodation_listings (gender, room_type);
create index accommodation_search_idx on accommodation_listings using gin ((name || ' ' || area || ' ' || description) gin_trgm_ops);
create trigger trg_acc_touch before update on accommodation_listings for each row execute function touch_updated_at();

-- Prevent non-staff from self-verifying or self-approving
create or replace function public.guard_accommodation_admin_fields()
returns trigger language plpgsql as $$
begin
  if not public.is_staff() then
    if tg_op = 'INSERT' then
      new.verified_at := null; new.verified_by := null;
      new.status := 'pending_review';
    else
      new.verified_at := old.verified_at; new.verified_by := old.verified_by;
      if new.status in ('active','rejected') and old.status <> new.status then
        new.status := old.status;
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger trg_acc_guard before insert or update on accommodation_listings for each row execute function guard_accommodation_admin_fields();

create table accommodation_inquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references accommodation_listings(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  move_in date,
  duration_months smallint,
  occupants smallint default 1,
  message text not null,
  status request_status not null default 'pending',
  provider_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on accommodation_inquiries (listing_id, status);
create index on accommodation_inquiries (student_id);

-- ---------------------------------------------------------------------
-- Items (shared base for sale / rent / swap / donation listings)
-- ---------------------------------------------------------------------
create table items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  listing_type listing_type not null,
  title text not null check (char_length(title) between 3 and 120),
  description text not null,
  category text not null,
  condition item_condition not null,        -- SELLER-PROVIDED condition
  pickup_location text not null,
  status listing_status not null default 'pending_review',
  -- Sale
  price integer check (price >= 0),
  original_price integer check (original_price >= 0),
  negotiable boolean default false,
  purchase_date date,
  -- Rent
  rate_day integer check (rate_day >= 0),
  rate_week integer check (rate_week >= 0),
  rate_month integer check (rate_month >= 0),
  security_deposit integer check (security_deposit >= 0),
  rental_instructions text,
  managed_rental boolean default false,      -- NUSTStore team facilitates
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sale_needs_price check (listing_type <> 'sale' or price is not null),
  constraint rent_needs_rate check (listing_type <> 'rent' or coalesce(rate_day, rate_week, rate_month) is not null),
  constraint donation_is_free check (listing_type <> 'donation' or coalesce(price,0) = 0)
);
create index on items (listing_type, status, category);
create index on items (owner_id);
create index on items (price);
create index items_search_idx on items using gin ((title || ' ' || description || ' ' || category) gin_trgm_ops);
create trigger trg_items_touch before update on items for each row execute function touch_updated_at();

create or replace function public.guard_item_admin_fields()
returns trigger language plpgsql as $$
begin
  if not public.is_staff() then
    if tg_op = 'INSERT' then new.status := 'pending_review';
    elsif new.status in ('active','rejected') and old.status = 'pending_review' then new.status := old.status;
    end if;
  end if;
  return new;
end $$;
create trigger trg_items_guard before insert or update on items for each row execute function guard_item_admin_fields();

create table item_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id) on delete cascade,
  storage_path text not null,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index on item_images (item_id, position);

-- Rentals ---------------------------------------------------------------
create table rental_requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id) on delete cascade,
  borrower_id uuid not null references profiles(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  estimated_total integer not null check (estimated_total >= 0),
  deposit integer not null default 0,
  managed boolean not null default false,
  message text,
  status request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date),
  -- No two CONFIRMED/in-progress bookings for the same item may overlap.
  constraint no_overlapping_confirmed_rentals exclude using gist (
    item_id with =, daterange(start_date, end_date, '[]') with &&
  ) where (status in ('confirmed','in_progress'))
);
create index on rental_requests (item_id, status);
create index on rental_requests (borrower_id);

-- Swaps -----------------------------------------------------------------
create table swap_listings (
  item_id uuid primary key references items(id) on delete cascade,
  wanted_items text[] not null default '{}',
  open_to_offers boolean not null default true,
  estimated_value integer check (estimated_value >= 0)
);

create table swap_proposals (
  id uuid primary key default gen_random_uuid(),
  swap_item_id uuid not null references swap_listings(item_id) on delete cascade,
  proposer_id uuid not null references profiles(id) on delete cascade,
  offered_title text not null,
  offered_description text,
  offered_condition item_condition not null,
  offered_images text[] not null default '{}',
  offered_item_id uuid references items(id) on delete set null,  -- if proposer listed it
  cash_difference integer not null default 0,  -- + proposer adds cash, - asks for cash
  message text,
  status request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on swap_proposals (swap_item_id, status);
create index on swap_proposals (proposer_id);

-- Buy & Sell ------------------------------------------------------------
create table purchase_inquiries (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id) on delete cascade,
  buyer_id uuid not null references profiles(id) on delete cascade,
  offer_amount integer check (offer_amount >= 0),     -- null = asking price
  message text not null,
  status request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on purchase_inquiries (item_id, status);
create index on purchase_inquiries (buyer_id);

-- Donations -------------------------------------------------------------
create table donations (
  item_id uuid primary key references items(id) on delete cascade,
  availability text,
  recipient_id uuid references profiles(id),
  completed_at timestamptz
);

create table donation_requests (
  id uuid primary key default gen_random_uuid(),
  donation_item_id uuid not null references donations(item_id) on delete cascade,
  requester_id uuid not null references profiles(id) on delete cascade,
  reason text not null,
  status request_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (donation_item_id, requester_id)
);

-- Impact stats are COMPUTED from real completed donations — never hard-coded.
create or replace view donation_impact as
select
  (select count(*) from donations d join items i on i.id = d.item_id where i.status <> 'rejected') as items_listed,
  (select count(*) from donations where completed_at is not null) as successful_donations,
  (select count(distinct p) from (
      select i.owner_id p from donations d join items i on i.id = d.item_id where d.completed_at is not null
      union select recipient_id from donations where completed_at is not null) s) as participating_students,
  (select count(*) from donations where completed_at is not null) as items_reused;

-- ---------------------------------------------------------------------
-- Clean & Care
-- ---------------------------------------------------------------------
create table cleaning_services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  category text not null,
  description text not null,
  base_price integer not null check (base_price >= 0),
  duration_label text not null,
  service_location text not null,
  availability text,
  before_image text,
  after_image text,
  images text[] not null default '{}',
  -- Electronics/specialist services must be backed by a qualified provider,
  -- confirmed by staff. Public listing is blocked until true.
  requires_specialist boolean not null default false,
  specialist_qualified boolean not null default false,
  status listing_status not null default 'pending_review',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint specialist_must_be_qualified check (
    not (requires_specialist and status = 'active' and not specialist_qualified))
);
create index on cleaning_services (status, category);

create table cleaning_bookings (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references cleaning_services(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  item_description text not null,
  item_images text[] not null default '{}',
  preferred_at timestamptz not null,
  requirements text,
  estimated_price integer not null check (estimated_price >= 0),
  final_price integer,
  status request_status not null default 'pending',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on cleaning_bookings (service_id, status);
create index on cleaning_bookings (student_id);

-- ---------------------------------------------------------------------
-- Inspection framework (category-specific templates, configurable weights)
-- ---------------------------------------------------------------------
create table inspection_templates (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  name text not null,
  kind inspection_template_kind not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table inspection_criteria (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references inspection_templates(id) on delete cascade,
  key text not null,
  label text not null,
  description text,
  weight numeric(5,2) not null check (weight >= 0 and weight <= 100),
  position smallint not null default 0,
  unique (template_id, key)
);

create table inspection_reports (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references inspection_templates(id),
  -- exactly one subject
  item_id uuid references items(id) on delete cascade,
  accommodation_id uuid references accommodation_listings(id) on delete cascade,
  cleaning_service_id uuid references cleaning_services(id) on delete cascade,
  inspector_id uuid references profiles(id),
  inspection_team text,
  inspected_on date not null default current_date,
  notes text,
  photos text[] not null default '{}',
  overall_score numeric(3,2),       -- computed by trigger from weighted scores
  status inspection_status not null default 'draft',
  approved_by uuid references profiles(id),
  approved_at timestamptz,
  suspended_reason text,
  created_at timestamptz not null default now(),
  constraint one_subject check (num_nonnulls(item_id, accommodation_id, cleaning_service_id) = 1)
);
create index on inspection_reports (item_id) where status = 'approved';
create index on inspection_reports (accommodation_id) where status = 'approved';
create index on inspection_reports (cleaning_service_id) where status = 'approved';

create table inspection_scores (
  report_id uuid not null references inspection_reports(id) on delete cascade,
  criterion_id uuid not null references inspection_criteria(id),
  score smallint not null check (score between 1 and 5),
  note text,
  primary key (report_id, criterion_id)
);

create or replace function public.recompute_inspection_score()
returns trigger language plpgsql security definer set search_path = public as $$
declare rid uuid := coalesce(new.report_id, old.report_id);
begin
  update inspection_reports r set overall_score = (
    select round(sum(s.score * c.weight) / nullif(sum(c.weight),0), 2)
    from inspection_scores s join inspection_criteria c on c.id = s.criterion_id
    where s.report_id = rid)
  where r.id = rid;
  return null;
end $$;
create trigger trg_inspection_score after insert or update or delete on inspection_scores
for each row execute function recompute_inspection_score();

-- ---------------------------------------------------------------------
-- Reviews (customer reviews — kept separate from inspections)
-- ---------------------------------------------------------------------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  item_id uuid references items(id) on delete cascade,
  accommodation_id uuid references accommodation_listings(id) on delete cascade,
  cleaning_service_id uuid references cleaning_services(id) on delete cascade,
  subject_user_id uuid references profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  constraint review_subject check (num_nonnulls(item_id, accommodation_id, cleaning_service_id, subject_user_id) >= 1)
);
create index on reviews (item_id); create index on reviews (accommodation_id); create index on reviews (cleaning_service_id);

create table favourites (
  user_id uuid not null references profiles(id) on delete cascade,
  item_id uuid references items(id) on delete cascade,
  accommodation_id uuid references accommodation_listings(id) on delete cascade,
  cleaning_service_id uuid references cleaning_services(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint fav_one check (num_nonnulls(item_id, accommodation_id, cleaning_service_id) = 1)
);
create unique index favourites_unique on favourites (user_id, coalesce(item_id, accommodation_id, cleaning_service_id));

-- ---------------------------------------------------------------------
-- Notifications, messages, reports, disputes, activity log
-- ---------------------------------------------------------------------
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, read_at, created_at desc);

create table messages (
  id uuid primary key default gen_random_uuid(),
  context_type text not null check (context_type in ('rental','swap','purchase','donation','accommodation','cleaning')),
  context_id uuid not null,
  sender_id uuid not null references profiles(id) on delete cascade,
  recipient_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on messages (context_type, context_id, created_at);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id) on delete cascade,
  subject_type text not null,
  subject_id uuid not null,
  reason text not null,
  status report_status not null default 'open',
  created_at timestamptz not null default now()
);

create table disputes (
  id uuid primary key default gen_random_uuid(),
  opened_by uuid not null references profiles(id) on delete cascade,
  against_user uuid references profiles(id),
  context_type text not null,
  context_id uuid not null,
  description text not null,
  status report_status not null default 'open',
  resolution text,
  resolved_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on activity_logs (created_at desc);

-- ---------------------------------------------------------------------
-- Notification triggers
-- ---------------------------------------------------------------------
create or replace function public.notify(uid uuid, k text, t text, b text, l text)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, kind, title, body, link) values (uid, k, t, b, l)
$$;

create or replace function public.on_rental_request() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; ttl text;
begin
  select owner_id, title into owner, ttl from items where id = new.item_id;
  if tg_op = 'INSERT' then perform notify(owner, 'rental_request', 'New rental request', ttl, '/dashboard?tab=requests');
  elsif new.status <> old.status then perform notify(new.borrower_id, 'rental_status', 'Rental request ' || new.status::text, ttl, '/dashboard?tab=rentals'); end if;
  return new;
end $$;
create trigger trg_rental_notify after insert or update on rental_requests for each row execute function on_rental_request();

create or replace function public.on_swap_proposal() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; ttl text;
begin
  select owner_id, title into owner, ttl from items where id = new.swap_item_id;
  if tg_op = 'INSERT' then perform notify(owner, 'swap_proposal', 'New swap proposal', new.offered_title || ' for ' || ttl, '/dashboard?tab=swaps');
  elsif new.status <> old.status then perform notify(new.proposer_id, 'swap_status', 'Swap proposal ' || new.status::text, ttl, '/dashboard?tab=swaps'); end if;
  return new;
end $$;
create trigger trg_swap_notify after insert or update on swap_proposals for each row execute function on_swap_proposal();

create or replace function public.on_purchase_inquiry() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; ttl text;
begin
  select owner_id, title into owner, ttl from items where id = new.item_id;
  if tg_op = 'INSERT' then perform notify(owner, 'purchase_inquiry', 'New purchase inquiry', ttl, '/dashboard?tab=sales');
  elsif new.status <> old.status then perform notify(new.buyer_id, 'purchase_status', 'Purchase request ' || new.status::text, ttl, '/dashboard?tab=purchases'); end if;
  return new;
end $$;
create trigger trg_purchase_notify after insert or update on purchase_inquiries for each row execute function on_purchase_inquiry();

create or replace function public.on_donation_request() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; ttl text;
begin
  select owner_id, title into owner, ttl from items where id = new.donation_item_id;
  if tg_op = 'INSERT' then perform notify(owner, 'donation_request', 'Someone requested your donation', ttl, '/dashboard?tab=donations');
  elsif new.status <> old.status then perform notify(new.requester_id, 'donation_status', 'Donation request ' || new.status::text, ttl, '/dashboard?tab=donations'); end if;
  return new;
end $$;
create trigger trg_donation_notify after insert or update on donation_requests for each row execute function on_donation_request();

create or replace function public.on_accommodation_inquiry() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; nm text;
begin
  select provider_id, name into owner, nm from accommodation_listings where id = new.listing_id;
  if tg_op = 'INSERT' then perform notify(owner, 'stay_inquiry', 'New accommodation inquiry', nm, '/dashboard?tab=properties');
  elsif new.status <> old.status then perform notify(new.student_id, 'stay_status', 'Inquiry ' || new.status::text, nm, '/dashboard?tab=stays'); end if;
  return new;
end $$;
create trigger trg_acc_inquiry_notify after insert or update on accommodation_inquiries for each row execute function on_accommodation_inquiry();

create or replace function public.on_cleaning_booking() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; nm text;
begin
  select provider_id, name into owner, nm from cleaning_services where id = new.service_id;
  if tg_op = 'INSERT' then perform notify(owner, 'cleaning_booking', 'New cleaning booking', nm, '/dashboard?tab=care');
  elsif new.status <> old.status then perform notify(new.student_id, 'cleaning_status', 'Booking ' || new.status::text, nm, '/dashboard?tab=care'); end if;
  return new;
end $$;
create trigger trg_cleaning_notify after insert or update on cleaning_bookings for each row execute function on_cleaning_booking();

create or replace function public.on_inspection_approved() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status <> 'approved') then
    select coalesce(
      (select owner_id from items where id = new.item_id),
      (select provider_id from accommodation_listings where id = new.accommodation_id),
      (select provider_id from cleaning_services where id = new.cleaning_service_id)) into owner;
    perform notify(owner, 'inspection', 'Inspection report published', 'Score: ' || coalesce(new.overall_score::text,'—') || ' / 5', null);
  end if;
  return new;
end $$;
create trigger trg_inspection_notify after insert or update on inspection_reports for each row execute function on_inspection_approved();

-- Contact details are shared only once a workflow has been accepted.
create or replace function public.get_contact_for(other uuid)
returns text language sql stable security definer set search_path = public as $$
  select p.contact_number from profiles p where p.id = other and (
    exists (select 1 from rental_requests r join items i on i.id = r.item_id
            where r.status in ('accepted','confirmed','in_progress')
              and ((r.borrower_id = auth.uid() and i.owner_id = other) or (r.borrower_id = other and i.owner_id = auth.uid())))
 or exists (select 1 from purchase_inquiries q join items i on i.id = q.item_id
            where q.status = 'accepted'
              and ((q.buyer_id = auth.uid() and i.owner_id = other) or (q.buyer_id = other and i.owner_id = auth.uid())))
 or exists (select 1 from swap_proposals s join items i on i.id = s.swap_item_id
            where s.status = 'accepted'
              and ((s.proposer_id = auth.uid() and i.owner_id = other) or (s.proposer_id = other and i.owner_id = auth.uid())))
 or exists (select 1 from donation_requests d join items i on i.id = d.donation_item_id
            where d.status = 'accepted'
              and ((d.requester_id = auth.uid() and i.owner_id = other) or (d.requester_id = other and i.owner_id = auth.uid())))
 or exists (select 1 from accommodation_inquiries a join accommodation_listings l on l.id = a.listing_id
            where a.status = 'accepted'
              and ((a.student_id = auth.uid() and l.provider_id = other) or (a.student_id = other and l.provider_id = auth.uid())))
  )
$$;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table platform_settings enable row level security;
alter table profiles enable row level security;
alter table user_roles enable row level security;
alter table accommodation_listings enable row level security;
alter table accommodation_inquiries enable row level security;
alter table items enable row level security;
alter table item_images enable row level security;
alter table rental_requests enable row level security;
alter table swap_listings enable row level security;
alter table swap_proposals enable row level security;
alter table purchase_inquiries enable row level security;
alter table donations enable row level security;
alter table donation_requests enable row level security;
alter table cleaning_services enable row level security;
alter table cleaning_bookings enable row level security;
alter table inspection_templates enable row level security;
alter table inspection_criteria enable row level security;
alter table inspection_reports enable row level security;
alter table inspection_scores enable row level security;
alter table reviews enable row level security;
alter table favourites enable row level security;
alter table notifications enable row level security;
alter table messages enable row level security;
alter table reports enable row level security;
alter table disputes enable row level security;
alter table activity_logs enable row level security;

-- settings
create policy "settings readable" on platform_settings for select using (true);
create policy "settings staff write" on platform_settings for update using (is_staff());

-- profiles: owners + staff see full row; public sees safe columns via view below
create policy "own profile read" on profiles for select using (id = auth.uid() or is_staff());
create policy "own profile update" on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and student_verified = (select student_verified from profiles where id = auth.uid()));
create policy "staff profile update" on profiles for update using (is_staff());

create or replace view public_profiles with (security_invoker = false) as
  select id, full_name, school, avatar_url, student_verified, created_at from profiles;
grant select on public_profiles to anon, authenticated;

-- roles
create policy "read own roles" on user_roles for select using (user_id = auth.uid() or is_staff());
create policy "staff manage roles" on user_roles for all using (is_staff()) with check (
  is_staff() and (role <> 'super_admin' or has_role('super_admin')));

-- accommodation
create policy "public active stays" on accommodation_listings for select using (status = 'active' or provider_id = auth.uid() or is_staff());
create policy "providers create stays" on accommodation_listings for insert with check (provider_id = auth.uid() and has_role('accommodation_provider'));
create policy "providers edit own stays" on accommodation_listings for update using (provider_id = auth.uid() or is_staff());
create policy "providers delete own stays" on accommodation_listings for delete using (provider_id = auth.uid() or is_staff());

create policy "inquiry parties read" on accommodation_inquiries for select using (
  student_id = auth.uid() or is_staff() or exists (select 1 from accommodation_listings l where l.id = listing_id and l.provider_id = auth.uid()));
create policy "students inquire" on accommodation_inquiries for insert with check (student_id = auth.uid() and status = 'pending');
create policy "inquiry parties update" on accommodation_inquiries for update using (
  student_id = auth.uid() or is_staff() or exists (select 1 from accommodation_listings l where l.id = listing_id and l.provider_id = auth.uid()));

-- items
create policy "public active items" on items for select using (status in ('active','reserved','completed') or owner_id = auth.uid() or is_staff());
create policy "students create items" on items for insert with check (owner_id = auth.uid());
create policy "owners update items" on items for update using (owner_id = auth.uid() or is_staff());
create policy "owners delete items" on items for delete using (owner_id = auth.uid() or is_staff());

create policy "images follow item" on item_images for select using (exists (select 1 from items i where i.id = item_id));
create policy "owners manage images" on item_images for all using (exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()))
  with check (exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));

-- rental requests
create policy "rental parties read" on rental_requests for select using (
  borrower_id = auth.uid() or is_staff() or exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
create policy "borrowers request" on rental_requests for insert with check (
  borrower_id = auth.uid() and status = 'pending'
  and not exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
create policy "rental parties update" on rental_requests for update using (
  borrower_id = auth.uid() or is_staff() or exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
-- public calendar of confirmed bookings (dates only)
create or replace view rental_booked_ranges with (security_invoker = false) as
  select item_id, start_date, end_date from rental_requests where status in ('confirmed','in_progress');
grant select on rental_booked_ranges to anon, authenticated;

-- swaps
create policy "swap listings public" on swap_listings for select using (true);
create policy "swap listing owner" on swap_listings for all using (exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()))
  with check (exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
create policy "swap parties read" on swap_proposals for select using (
  proposer_id = auth.uid() or is_staff() or exists (select 1 from items i where i.id = swap_item_id and i.owner_id = auth.uid()));
create policy "propose swap" on swap_proposals for insert with check (
  proposer_id = auth.uid() and status = 'pending'
  and not exists (select 1 from items i where i.id = swap_item_id and i.owner_id = auth.uid()));
create policy "swap parties update" on swap_proposals for update using (
  proposer_id = auth.uid() or is_staff() or exists (select 1 from items i where i.id = swap_item_id and i.owner_id = auth.uid()));

-- purchases
create policy "purchase parties read" on purchase_inquiries for select using (
  buyer_id = auth.uid() or is_staff() or exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
create policy "buyers inquire" on purchase_inquiries for insert with check (
  buyer_id = auth.uid() and status = 'pending'
  and not exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
create policy "purchase parties update" on purchase_inquiries for update using (
  buyer_id = auth.uid() or is_staff() or exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));

-- donations
create policy "donations public" on donations for select using (true);
create policy "donation owner" on donations for all using (exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()) or is_staff())
  with check (exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()) or is_staff());
create policy "donation req parties read" on donation_requests for select using (
  requester_id = auth.uid() or is_staff() or exists (select 1 from items i where i.id = donation_item_id and i.owner_id = auth.uid()));
create policy "request donation" on donation_requests for insert with check (requester_id = auth.uid() and status = 'pending');
create policy "donation req parties update" on donation_requests for update using (
  requester_id = auth.uid() or is_staff() or exists (select 1 from items i where i.id = donation_item_id and i.owner_id = auth.uid()));

-- cleaning
create policy "active services public" on cleaning_services for select using (status = 'active' or provider_id = auth.uid() or is_staff());
create policy "providers create services" on cleaning_services for insert with check (provider_id = auth.uid() and has_role('cleaning_provider') and specialist_qualified = false);
create policy "providers update services" on cleaning_services for update using (provider_id = auth.uid() or is_staff())
  with check (is_staff() or specialist_qualified = (select s.specialist_qualified from cleaning_services s where s.id = cleaning_services.id));
create policy "booking parties read" on cleaning_bookings for select using (
  student_id = auth.uid() or is_staff() or exists (select 1 from cleaning_services s where s.id = service_id and s.provider_id = auth.uid()));
create policy "students book" on cleaning_bookings for insert with check (student_id = auth.uid() and status = 'pending');
create policy "booking parties update" on cleaning_bookings for update using (
  student_id = auth.uid() or is_staff() or exists (select 1 from cleaning_services s where s.id = service_id and s.provider_id = auth.uid()));

-- inspections: public sees approved only; inspectors/staff manage
create policy "templates public" on inspection_templates for select using (true);
create policy "templates staff" on inspection_templates for all using (is_staff()) with check (is_staff());
create policy "criteria public" on inspection_criteria for select using (true);
create policy "criteria staff" on inspection_criteria for all using (is_staff()) with check (is_staff());
create policy "approved reports public" on inspection_reports for select using (status = 'approved' or inspector_id = auth.uid() or is_staff());
create policy "inspectors create" on inspection_reports for insert with check ((has_role('inspector') and inspector_id = auth.uid() and status in ('draft','submitted')) or is_staff());
create policy "inspectors edit drafts" on inspection_reports for update using ((inspector_id = auth.uid() and status in ('draft','submitted')) or is_staff())
  with check (is_staff() or status in ('draft','submitted'));
create policy "scores follow report" on inspection_scores for select using (exists (select 1 from inspection_reports r where r.id = report_id));
create policy "scores by inspector" on inspection_scores for all using (exists (select 1 from inspection_reports r where r.id = report_id and ((r.inspector_id = auth.uid() and r.status in ('draft','submitted')) or is_staff())))
  with check (exists (select 1 from inspection_reports r where r.id = report_id and ((r.inspector_id = auth.uid() and r.status in ('draft','submitted')) or is_staff())));

-- reviews
create policy "reviews public" on reviews for select using (true);
create policy "write own review" on reviews for insert with check (author_id = auth.uid());
create policy "edit own review" on reviews for update using (author_id = auth.uid());
create policy "delete own review" on reviews for delete using (author_id = auth.uid() or is_staff());

-- favourites / notifications / messages
create policy "own favourites" on favourites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notifications" on notifications for select using (user_id = auth.uid());
create policy "mark own notifications" on notifications for update using (user_id = auth.uid());
create policy "message parties" on messages for select using (sender_id = auth.uid() or recipient_id = auth.uid() or is_staff());
create policy "send message" on messages for insert with check (sender_id = auth.uid());

-- reports / disputes / logs
create policy "own reports" on reports for select using (reporter_id = auth.uid() or is_staff());
create policy "file report" on reports for insert with check (reporter_id = auth.uid());
create policy "staff reports" on reports for update using (is_staff());
create policy "dispute parties" on disputes for select using (opened_by = auth.uid() or against_user = auth.uid() or is_staff());
create policy "open dispute" on disputes for insert with check (opened_by = auth.uid());
create policy "staff disputes" on disputes for update using (is_staff());
create policy "staff logs" on activity_logs for select using (is_staff());
create policy "staff write logs" on activity_logs for insert with check (is_staff() and actor_id = auth.uid());

-- =====================================================================
-- Storage buckets (public read for listing media, private for evidence)
-- =====================================================================
insert into storage.buckets (id, name, public) values
  ('listing-media','listing-media', true),
  ('inspection-evidence','inspection-evidence', true),
  ('service-media','service-media', true),
  ('private-uploads','private-uploads', false)
on conflict (id) do nothing;

create policy "media public read" on storage.objects for select using (bucket_id in ('listing-media','inspection-evidence','service-media'));
create policy "users upload own folder" on storage.objects for insert to authenticated with check (
  bucket_id in ('listing-media','service-media','private-uploads') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "users delete own files" on storage.objects for delete to authenticated using ((storage.foldername(name))[1] = auth.uid()::text);
create policy "inspectors upload evidence" on storage.objects for insert to authenticated with check (
  bucket_id = 'inspection-evidence' and (has_role('inspector') or is_staff()));
create policy "private read own" on storage.objects for select to authenticated using (
  bucket_id = 'private-uploads' and ((storage.foldername(name))[1] = auth.uid()::text or is_staff()));

-- ===== supabase/migrations/0002_inspection_templates.sql =====
-- Seed category-specific inspection templates. Weights are editable by admins.
with t as (
  insert into inspection_templates (key, name, kind) values
    ('item_general','General item inspection','item'),
    ('item_electrical','Electrical & electronics inspection','electrical'),
    ('accommodation','Accommodation inspection','accommodation'),
    ('cleaning_service','Cleaning service quality audit','cleaning_service')
  returning id, key)
insert into inspection_criteria (template_id, key, label, weight, position)
select t.id, c.key, c.label, c.weight, c.pos from t join (values
  ('item_general','overall_quality','Overall Quality',20,1),
  ('item_general','hygiene','Hygiene & Cleanliness',20,2),
  ('item_general','physical_condition','Physical Condition',15,3),
  ('item_general','functionality','Functionality',15,4),
  ('item_general','safety','Safety',15,5),
  ('item_general','completeness','Completeness',5,6),
  ('item_general','authenticity','Authenticity',5,7),
  ('item_general','value','Value for Money',5,8),
  ('item_electrical','overall_quality','Overall Quality',15,1),
  ('item_electrical','hygiene','Hygiene & Cleanliness',10,2),
  ('item_electrical','physical_condition','Physical Condition',15,3),
  ('item_electrical','functionality','Functionality',20,4),
  ('item_electrical','safety','Electrical Safety',25,5),
  ('item_electrical','completeness','Completeness',5,6),
  ('item_electrical','authenticity','Authenticity',5,7),
  ('item_electrical','value','Value for Money',5,8),
  ('accommodation','hygiene','Hygiene',20,1),
  ('accommodation','room_condition','Room Condition',20,2),
  ('accommodation','facilities','Facilities',15,3),
  ('accommodation','security','Security Arrangements',20,4),
  ('accommodation','maintenance','Maintenance',15,5),
  ('accommodation','accuracy','Accuracy of Listing',10,6),
  ('cleaning_service','cleaning_quality','Cleaning Quality',30,1),
  ('cleaning_service','hygiene','Hygiene',25,2),
  ('cleaning_service','timeliness','Timeliness',15,3),
  ('cleaning_service','professionalism','Professionalism',15,4),
  ('cleaning_service','value','Value for Money',15,5)
) as c(tkey, key, label, weight, pos) on c.tkey = t.key;

-- ===== supabase/migrations/0003_admin_controls.sql =====
-- =====================================================================
-- 0003 – Admin controls: suspensions, rejection reasons, admin allow-list
-- =====================================================================

alter table profiles add column if not exists suspended boolean not null default false;
alter table profiles add column if not exists suspended_reason text;

-- E-mails allowed to register even if their domain isn't a NUST domain
-- (e.g. the platform owner's admin account).
alter table platform_settings add column if not exists allowlisted_emails text[] not null default '{}';

alter table items add column if not exists rejection_reason text;
alter table accommodation_listings add column if not exists rejection_reason text;
alter table cleaning_services add column if not exists rejection_reason text;

create or replace function public.is_suspended()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select suspended from profiles where id = auth.uid()), false)
$$;

-- Registration: allow-listed e-mails bypass the domain rule.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  s platform_settings;
  addr text := lower(new.email);
  domain text := lower(split_part(new.email, '@', 2));
begin
  select * into s from platform_settings where id;
  if s.enforce_email_domains and not (addr = any (s.allowlisted_emails)) then
    if coalesce(array_length(s.allowed_email_domains,1),0) = 0 then
      raise exception 'Registration is closed: no institutional e-mail domains have been configured.';
    end if;
    if not (domain = any (s.allowed_email_domains)) then
      raise exception 'Please register with an accepted NUST e-mail address.';
    end if;
  end if;
  insert into profiles (id, full_name, email, registration_number, school, hostel, contact_number)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    nullif(new.raw_user_meta_data->>'registration_number',''),
    nullif(new.raw_user_meta_data->>'school',''),
    nullif(new.raw_user_meta_data->>'hostel',''),
    nullif(new.raw_user_meta_data->>'contact_number','')
  );
  insert into user_roles (user_id, role) values (new.id, 'student');
  return new;
end $$;

-- Users cannot lift their own suspension.
drop policy if exists "own profile update" on profiles;
create policy "own profile update" on profiles for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and student_verified = (select p.student_verified from profiles p where p.id = auth.uid())
    and suspended = (select p.suspended from profiles p where p.id = auth.uid())
  );

-- Suspended users cannot post or request anything.
drop policy if exists "students create items" on items;
create policy "students create items" on items for insert with check (owner_id = auth.uid() and not is_suspended());
drop policy if exists "borrowers request" on rental_requests;
create policy "borrowers request" on rental_requests for insert with check (
  borrower_id = auth.uid() and status = 'pending' and not is_suspended()
  and not exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
drop policy if exists "propose swap" on swap_proposals;
create policy "propose swap" on swap_proposals for insert with check (
  proposer_id = auth.uid() and status = 'pending' and not is_suspended()
  and not exists (select 1 from items i where i.id = swap_item_id and i.owner_id = auth.uid()));
drop policy if exists "buyers inquire" on purchase_inquiries;
create policy "buyers inquire" on purchase_inquiries for insert with check (
  buyer_id = auth.uid() and status = 'pending' and not is_suspended()
  and not exists (select 1 from items i where i.id = item_id and i.owner_id = auth.uid()));
drop policy if exists "request donation" on donation_requests;
create policy "request donation" on donation_requests for insert with check (requester_id = auth.uid() and status = 'pending' and not is_suspended());
drop policy if exists "students inquire" on accommodation_inquiries;
create policy "students inquire" on accommodation_inquiries for insert with check (student_id = auth.uid() and status = 'pending' and not is_suspended());
drop policy if exists "students book" on cleaning_bookings;
create policy "students book" on cleaning_bookings for insert with check (student_id = auth.uid() and status = 'pending' and not is_suspended());

-- Any edit by the owner to an approved listing's content sends it back to review.
create or replace function public.guard_item_admin_fields()
returns trigger language plpgsql as $$
begin
  if not public.is_staff() then
    new.rejection_reason := case when tg_op = 'INSERT' then null else old.rejection_reason end;
    if tg_op = 'INSERT' then
      new.status := 'pending_review';
    else
      -- owners may only pause/resume an approved ad, mark it sold/completed or archive it
      if new.status in ('active','rejected') and old.status in ('pending_review','rejected') then
        new.status := old.status;
      end if;
      if (new.title, new.description, new.price, new.category) is distinct from (old.title, old.description, old.price, old.category)
         and old.status not in ('pending_review') then
        new.status := 'pending_review';
      end if;
    end if;
  end if;
  return new;
end $$;

-- Notify owners when staff approve or reject their listing.
create or replace function public.on_listing_moderated() returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; ttl text; link text;
begin
  if new.status is distinct from old.status and old.status = 'pending_review' and new.status in ('active','rejected') then
    if tg_table_name = 'items' then owner := new.owner_id; ttl := new.title;
    elsif tg_table_name = 'accommodation_listings' then owner := new.provider_id; ttl := new.name;
    else owner := new.provider_id; ttl := new.name; end if;
    perform notify(owner,
      case when new.status = 'active' then 'listing_approved' else 'listing_rejected' end,
      case when new.status = 'active' then 'Your listing is live' else 'Your listing was not approved' end,
      ttl || coalesce(' — ' || new.rejection_reason, ''), '/dashboard?tab=listings');
  end if;
  return new;
end $$;
drop trigger if exists trg_items_moderated on items;
create trigger trg_items_moderated after update on items for each row execute function on_listing_moderated();
drop trigger if exists trg_acc_moderated on accommodation_listings;
create trigger trg_acc_moderated after update on accommodation_listings for each row execute function on_listing_moderated();
drop trigger if exists trg_svc_moderated on cleaning_services;
create trigger trg_svc_moderated after update on cleaning_services for each row execute function on_listing_moderated();

-- Cleaning services: providers cannot approve their own services.
create or replace function public.guard_service_admin_fields()
returns trigger language plpgsql as $$
begin
  if not public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'pending_review'; new.specialist_qualified := false; new.rejection_reason := null;
    else
      new.specialist_qualified := old.specialist_qualified; new.rejection_reason := old.rejection_reason;
      if new.status in ('active','rejected') and old.status in ('pending_review','rejected') then new.status := old.status; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_svc_guard on cleaning_services;
create trigger trg_svc_guard before insert or update on cleaning_services for each row execute function guard_service_admin_fields();

-- ===== supabase/migrations/0004_subdomain_emails.sql =====
-- 0004 – An accepted domain also accepts its sub-domains
-- (e.g. "nust.edu.pk" accepts name@nust.edu.pk and name@student.nust.edu.pk).
create or replace function public.email_domain_allowed(domain text, allowed text[])
returns boolean language sql immutable as $$
  select exists (select 1 from unnest(allowed) a where domain = lower(a) or domain like '%.' || lower(a))
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  s platform_settings;
  addr text := lower(new.email);
  domain text := lower(split_part(new.email, '@', 2));
begin
  select * into s from platform_settings where id;
  if s.enforce_email_domains and not (addr = any (s.allowlisted_emails)) then
    if coalesce(array_length(s.allowed_email_domains,1),0) = 0 then
      raise exception 'Registration is closed: no institutional e-mail domains have been configured.';
    end if;
    if not public.email_domain_allowed(domain, s.allowed_email_domains) then
      raise exception 'Please register with an accepted NUST e-mail address.';
    end if;
  end if;
  insert into profiles (id, full_name, email, registration_number, school, hostel, contact_number)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    nullif(new.raw_user_meta_data->>'registration_number',''),
    nullif(new.raw_user_meta_data->>'school',''),
    nullif(new.raw_user_meta_data->>'hostel',''),
    nullif(new.raw_user_meta_data->>'contact_number','')
  );
  insert into user_roles (user_id, role) values (new.id, 'student');
  return new;
end $$;

-- ===== supabase/migrations/0005_api_grants.sql =====
-- 0005 – Explicit Data API privileges. Newer Supabase projects may not grant these
-- automatically. Row Level Security (enabled on every table) still governs access.
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;

-- ===== supabase/migrations/0006_profiles_on_confirmation.sql =====
-- 0006 – Profiles (and registration numbers) are created only after the e-mail is confirmed.
-- An unconfirmed sign-up (e.g. a misspelled e-mail) can no longer block a registration number.

create or replace function public.create_profile_for(u auth.users)
returns void language plpgsql security definer set search_path = public as $$
declare reg text := nullif(trim(u.raw_user_meta_data->>'registration_number'), '');
begin
  if exists (select 1 from profiles where id = u.id) then return; end if;
  -- If a confirmed account already uses this registration number, create the profile without it
  -- (admin can resolve it in Admin → Users) instead of failing the confirmation.
  if reg is not null and exists (select 1 from profiles where registration_number = reg) then
    reg := null;
  end if;
  insert into profiles (id, full_name, email, registration_number, school, hostel, contact_number)
  values (u.id, coalesce(u.raw_user_meta_data->>'full_name', ''), u.email, reg,
          nullif(u.raw_user_meta_data->>'school',''), nullif(u.raw_user_meta_data->>'hostel',''),
          nullif(u.raw_user_meta_data->>'contact_number',''));
  insert into user_roles (user_id, role) values (u.id, 'student') on conflict do nothing;
end $$;

-- On sign-up: only check the e-mail domain. Create the profile now only if already confirmed
-- (e.g. users added in the dashboard with "Auto Confirm", or if e-mail confirmation is turned off).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  s platform_settings;
  addr text := lower(new.email);
  domain text := lower(split_part(new.email, '@', 2));
begin
  select * into s from platform_settings where id;
  if s.enforce_email_domains and not (addr = any (s.allowlisted_emails)) then
    if coalesce(array_length(s.allowed_email_domains,1),0) = 0 then
      raise exception 'Registration is closed: no institutional e-mail domains have been configured.';
    end if;
    if not public.email_domain_allowed(domain, s.allowed_email_domains) then
      raise exception 'Please register with an accepted NUST e-mail address.';
    end if;
  end if;
  if new.email_confirmed_at is not null then
    perform public.create_profile_for(new);
  end if;
  return new;
end $$;

-- When the user clicks the confirmation link.
create or replace function public.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    perform public.create_profile_for(new);
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users
for each row execute function public.handle_user_confirmed();

-- Used by the sign-up form for a friendly early message. Only says yes/no.
create or replace function public.registration_number_taken(reg text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where registration_number = nullif(trim(reg), ''))
$$;
grant execute on function public.registration_number_taken(text) to anon, authenticated;

-- Clean-up: remove profiles of accounts that never confirmed, and create missing ones for confirmed accounts.
delete from profiles p using auth.users u where u.id = p.id and u.email_confirmed_at is null;
do $$ declare r auth.users; begin
  for r in select * from auth.users where email_confirmed_at is not null
           and not exists (select 1 from profiles where id = auth.users.id) loop
    perform public.create_profile_for(r);
  end loop;
end $$;
