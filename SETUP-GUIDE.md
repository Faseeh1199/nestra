# NESTRA – Go-live guide (no coding needed)

Takes about 20 minutes. You'll use three websites: **Supabase** (database), **Vercel** (hosting) and your **NESTRA site**.

---

## Step 1 – Create the database (Supabase)

1. Go to **https://supabase.com** → sign in with GitHub → **New project**.
2. Name: `nestra`. Choose a strong database password (save it somewhere). Region: pick the closest (e.g. *Singapore* or *Mumbai*). Click **Create**. Wait ~2 minutes.
3. In the left menu open **SQL Editor** → **New query**.
4. Open this file on GitHub: `supabase/setup.sql` (in your `nestra` repository) → click **Copy raw file** → paste into the SQL editor → click **Run**. You should see "Success. No rows returned".

## Step 2 – Allow your own account and set the NUST e-mail endings

1. Ask NUST IT (or check your own student e-mail) for the exact e-mail ending students use — the part after `@`.
2. In the SQL Editor, open a new query and paste this, replacing the two values:

```sql
update platform_settings set
  allowlisted_emails    = array['your-own-email@gmail.com'],
  allowed_email_domains = array['the-nust-ending-without-@'];
```
Click **Run**. (You can add more endings later from the admin panel.)

## Step 3 – Connect Vercel to the database

1. In Supabase: **Project Settings → API** (or **Connect**). Copy:
   - **Project URL** (looks like `https://abcd.supabase.co`)
   - **anon / public key** (a long text; may be called *publishable key*)
2. In Vercel: open your **nestra** project → **Settings → Environment Variables**. Add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | the Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon/public key |
| `NEXT_PUBLIC_SITE_URL` | your site link, e.g. `https://nestra-xnfj.vercel.app` |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | (optional) your support e-mail |

3. Go to **Deployments** → the top one → **⋯ → Redeploy**. The "Demo mode" banner disappears when it's done.

## Step 4 – Tell Supabase your website address

Supabase → **Authentication → URL Configuration**:
- **Site URL**: your Vercel link
- **Redirect URLs**: add `https://YOUR-LINK.vercel.app/auth/callback`

## Step 5 – Make yourself the admin

1. On your website click the **account icon → Create your student account** and sign up with the e-mail you allow-listed in Step 2.
2. Open the verification e-mail and click the link.
3. Back in Supabase **SQL Editor**, run (with your e-mail):

```sql
insert into user_roles (user_id, role)
select id, 'super_admin' from profiles where email = lower('your-own-email@gmail.com')
on conflict do nothing;
insert into user_roles (user_id, role)
select id, 'admin' from profiles where email = lower('your-own-email@gmail.com')
on conflict do nothing;
```

4. Sign in on the website and go to **`/admin`** (e.g. `https://nestra-xnfj.vercel.app/admin`). Bookmark it. The **How to use** tab explains each section.

---

## Day-to-day

- **Sellers** sign up → **Sell / List an item** → the ad waits for you.
- **You** open `/admin` → **Approvals** → Approve or Reject (with a reason).
- **Buyers** send requests; once the seller accepts, both see each other's phone number and a WhatsApp link in **My NESTRA**.
- Hostel owners / cleaning services / inspectors: add their e-mail under **Admin → Settings → Extra e-mails allowed**, let them sign up, then give them the role under **Admin → Users → Roles**.

## Before a big launch

- **E-mail sending:** Supabase's built-in e-mail only sends a few sign-up e-mails per hour. Connect a free e-mail service (e.g. Resend or Brevo) under **Supabase → Authentication → Emails → SMTP settings**.
- **Own domain (optional):** buy e.g. `nestra.pk` and add it in **Vercel → Settings → Domains**.
- **Photos:** replace the sample Unsplash images with your own photography.
- **Policies:** have the Terms and Privacy pages reviewed.
