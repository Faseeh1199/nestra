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
