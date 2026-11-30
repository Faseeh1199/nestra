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
