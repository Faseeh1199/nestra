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
