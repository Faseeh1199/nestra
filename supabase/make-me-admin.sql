-- STEP A (run BEFORE you sign up): let your own e-mail register and set the NUST domains.
-- Replace the values in quotes, then Run.
update platform_settings set
  allowlisted_emails    = array['your-own-email@gmail.com'],     -- your own e-mail (any provider)
  allowed_email_domains = array['CONFIRMED-NUST-DOMAIN'];      -- e.g. the e-mail ending NUST gives students, without @ (confirm with NUST IT)

-- STEP B (run AFTER you've signed up on the website and clicked the e-mail link):
-- makes your account the super admin.
insert into user_roles (user_id, role)
select id, 'super_admin' from profiles where email = lower('your-own-email@gmail.com')
on conflict do nothing;
insert into user_roles (user_id, role)
select id, 'admin' from profiles where email = lower('your-own-email@gmail.com')
on conflict do nothing;
