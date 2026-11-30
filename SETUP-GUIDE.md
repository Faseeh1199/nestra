# NUSTStore – Go-live guide (no coding needed)

About 20–30 minutes. You'll use **Vercel** (hosting), **Supabase** (database) and your **NUSTStore site**.

---

## Step 0 – Give the site its NUSTStore link

1. Vercel → open your project → **Settings → General → Project Name** → type `nuststore` → **Save**.
2. **Settings → Domains** → type `nuststore.vercel.app` → **Add**. (If it's taken, try `nuststore-pk.vercel.app` or similar.)
3. Use this link everywhere below. (Later you can buy a real domain such as `nuststore.pk` and add it on the same page.)

## Step 1 – Create the database (Supabase)

1. Go to **https://supabase.com** → **Sign in with GitHub** → **New project**.
2. Name: `nuststore`. Make a strong database password and save it. Region: **Singapore** (closest fast region to Pakistan). Click **Create new project** and wait ~2 minutes.
3. Left menu → **SQL Editor** → **New query**.
4. Open your GitHub repository → `supabase` folder → `setup.sql` → click the **Copy raw file** button (two squares icon) → paste into the Supabase SQL editor → **Run**. You should see *Success. No rows returned*.

## Step 2 – Set who can sign up

1. Find the exact e-mail ending NUST gives students (look at your own student e-mail, the part after `@`, or ask NUST IT).
2. Supabase → **SQL Editor** → **New query**, paste, change the two values, **Run**:

```sql
update platform_settings set
  allowlisted_emails    = array['your-own-email@gmail.com'],
  allowed_email_domains = array['the-nust-ending-without-the-@'];
```

Several endings? `array['ending-one', 'ending-two']`. You can change these later in **Admin → Settings**.

## Step 3 – Connect the website to the database

1. Supabase → **Project Settings** (gear icon) → **API Keys** / **Data API** (or the green **Connect** button at the top). Copy:
   - **Project URL** – looks like `https://abcdefgh.supabase.co`
   - **anon public** key (may be called **publishable** key) – a long piece of text. *Never* copy the `service_role` / secret key.
2. Vercel → your project → **Settings → Environment Variables** → add each of these (leave "All Environments" ticked):

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | the Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon / publishable key |
| `NEXT_PUBLIC_SITE_URL` | `https://nuststore.vercel.app` (your link from Step 0) |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | optional – your support e-mail |
| `NEXT_PUBLIC_WHATSAPP_COMMUNITY_URL` | optional – your WhatsApp group invite link |

3. Vercel → **Deployments** → newest one → **⋯** → **Redeploy**. When it finishes, the yellow "Demo mode" bar is gone and the site is empty and ready for real ads.

## Step 4 – Tell Supabase your website address

Supabase → **Authentication → URL Configuration**:
- **Site URL**: `https://nuststore.vercel.app`
- **Redirect URLs** → **Add URL**: `https://nuststore.vercel.app/auth/callback` → Save.

(This makes the "verify your e-mail" and "reset password" links open your site.)

## Step 5 – Make yourself the admin

1. On your site: account icon → **Create your student account**, using the e-mail you allow-listed in Step 2.
2. Open the verification e-mail and click the link (check spam).
3. Supabase → **SQL Editor** → run (with your e-mail):

```sql
insert into user_roles (user_id, role)
select id, r::app_role from profiles, unnest(array['admin','super_admin']) r
where email = lower('your-own-email@gmail.com')
on conflict do nothing;
```

4. Sign in on the site → open `https://nuststore.vercel.app/admin` → bookmark it. The **How to use** tab explains everything.

## Step 6 – Before you invite lots of students (important)

Supabase's free built-in e-mail only sends **a few sign-up e-mails per hour**. For real use connect a free e-mail service:
1. Create a free account at **https://resend.com** (or Brevo).
2. Copy its SMTP details into **Supabase → Authentication → Emails → SMTP Settings** → enable custom SMTP.
3. Sender name: `NUSTStore`.

---

## Day-to-day

- **Sellers** sign up → **Sell** → ad waits for you.
- **You** → `/admin` → **Approvals** → Approve / Reject (with a reason).
- **Buyers** send requests; when the seller accepts, both see each other's phone number + WhatsApp button in **My NUSTStore**.
- **Hostel owners / cleaning services / inspectors**: add their e-mail in **Admin → Settings → Extra e-mails allowed**, they sign up, then tick their role in **Admin → Users → Roles**. They then get an *Accommodation* / *Cleaning service* tab on the Sell page.

## If something goes wrong

- *"Registration is not open yet"* → Step 2 wasn't run, or the e-mail ending doesn't match exactly.
- *Verification link opens a broken page* → check Step 4.
- *Still says Demo mode* → Step 3: check the variable names exactly, then **Redeploy**.
- *Can't open /admin* → Step 5 query used a different e-mail than the one you signed up with.
