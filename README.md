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

## Database tools

Database admin screen (Supabase Studio): http://127.0.0.1:54323

Stop the database when you're done: `npm run db:stop`

## Project layout

- `src/app` – pages (`/` shop, `/products/[id]` product page, `/admin` farm admin)
- `src/components` – shared UI pieces
- `src/lib` – Supabase client and helpers
- `supabase/migrations` – database tables
- `supabase/seed.sql` – sample data for local testing
