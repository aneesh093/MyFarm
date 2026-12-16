# MyFarm

Pre-book organic produce from our farm, delivered in 10 to 15 days. Built with Next.js and Supabase.

## Run it locally

You need **Node.js 20 or newer** and **Docker Desktop** (running) on your Mac.

1. Install packages:

   ```bash
   npm install
   ```

2. Start the local database (the first run downloads Docker images and takes a few minutes):

   ```bash
   npm run db:start
   ```

   When it finishes it prints a **Project URL** (or API URL) and a **Publishable** (or anon) key.

3. Create your local settings file:

   ```bash
   cp .env.example .env.local
   ```

   Open `.env.local` and paste the key from step 2 into `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

4. Load the tables and sample products:

   ```bash
   npm run db:reset
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000. You should see four sample products.

## Farm admin

Open http://localhost:3000/admin/login and sign in with the local test account:

- Email: `admin@myfarm.local`
- Password: `myfarm-admin`

From there you can add products with photos, hide or delete them, and add harvest batches (harvest date, quantity, delivery window). Customers only see products marked "Show to customers", and only harvests that still have quantity left.

This test account is created by `npm run db:reset` and exists only on your Mac.

## Customer sign-in (mobile number + OTP), currently off

Right now customers check out as guests by typing their mobile number. Sign-in with a one-time code is built but switched off. To switch it on:

1. In `supabase/config.jsonc`, set `auth.sms.enabled` and `auth.sms.twilio.enabled` to `true`.
2. Add `NEXT_PUBLIC_CUSTOMER_LOGIN=on` to `.env.local`.
3. Run `npm run db:stop`, `npm run db:start`, then restart `npm run dev`.

Locally no real SMS is sent. Use these test numbers:

- `98765 43210`, code `123456`
- `98765 43211`, code `123456`

They're set under `auth.sms.test_otp` in `supabase/config.jsonc`. After changing that file, restart the database with `npm run db:stop` then `npm run db:start`.

For the live site you'll need an SMS provider account (Twilio, MessageBird, Vonage or Textlocal) connected in the Supabase dashboard.

## Try a booking

1. On the shop, open a product, pick a harvest and quantity, and press **Pre-book**.
2. Open **Basket**, fill in your name, a mobile number (10 digits, starting 6 to 9) and address (any 6-digit PIN), and place the order.
3. You land on the order page. Customers can cancel from here until the order is packed. **My orders** lists orders placed from this browser (or, with sign-in on, every order for that number).
4. In the admin, **Orders** shows every booking, what to harvest, and lets you move each order to Confirmed, Packed, Out for delivery and Delivered. **Reports** shows bookings and money per week and your top products. **Delivery** sets your PIN codes, delivery charge and minimum order.
5. On a past order, customers can press **Book again** to put the same items back in their basket from the next open harvest.

## Go live

Do this once your local testing is done and your changes are pushed to GitHub. It puts the database online with Supabase and the app online with Vercel. Both have free plans that are enough to start.

### 1. Create the online database (Supabase)

1. Sign in at https://supabase.com with GitHub and create a **New project**. Pick the **Mumbai** region (closest to your customers) and save the database password somewhere safe.
2. In your project folder, log in and link it (the project ref is the short code in the project's dashboard URL):

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   ```

3. Check what will be created, then create the tables:

   ```bash
   npx supabase db push --remote --dry-run
   npx supabase db push --remote
   ```

   This does **not** load the sample products or the test admin account. The live shop starts empty.

4. Create your admin login. In the Supabase dashboard open **Authentication → Users → Add user → Create new user**, enter your email and a strong password, and tick **Auto Confirm User**. Then open **SQL Editor** and run (with your email):

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

5. Under **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**. Only you need an account while customer sign-in is off.
6. Under **Project Settings → API keys**, copy the **Project URL** and the **publishable** (anon) key for the next step.

### 2. Put the app online (Vercel)

1. Sign in at https://vercel.com with GitHub, choose **Add New → Project**, and import the `MyFarm` repository.
2. Under **Environment Variables** add:
   - `NEXT_PUBLIC_SUPABASE_URL` = the Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the publishable key
3. Press **Deploy**. You get a link like `https://myfarm-xxxx.vercel.app`.
4. In Vercel open **Settings → Functions → Function Regions** and pick **Mumbai (bom1)**, so the app sits next to the database. Redeploy afterwards.
5. Back in Supabase, open **Authentication → URL Configuration** and set **Site URL** to your Vercel link.

From then on, every push to the `main` branch on GitHub updates the live site automatically. Branches and pull requests get their own preview links.

### 3. Before you share the link

1. Sign in at `/admin/login` on the live link, add your real products, photos and harvest batches, and set your PIN codes under **Delivery**.
2. Place one test order from your phone, move it through to Delivered in the admin, then cancel or ignore it. **Reports** will count it, so cancel it if you want clean numbers.
3. On your phone, open the link and use **Add to Home Screen** (Safari share menu, or Chrome menu) to check the app icon.
4. Share the link on WhatsApp.

### Later database changes

When a new file appears in `supabase/migrations`, test it locally with `npm run db:reset` as usual. After you push it to GitHub, run `npx supabase db push --remote` to apply it to the live database. Run it before (or right after) the Vercel deploy that needs it.

## Database tools

Database admin screen (Supabase Studio): http://127.0.0.1:54323

Stop the database when you're done: `npm run db:stop`

## Project layout

- `src/app` – pages (`/` shop, `/products/[id]` product page, `/admin` farm admin)
- `src/components` – shared UI pieces
- `src/lib` – Supabase client and helpers
- `supabase/migrations` – database tables
- `supabase/seed.sql` – sample data for local testing
