# Sweet Layers: cake ordering demo

Live demo for the "Cake Ordering Website" technical offer: customer website plus admin dashboard.
Next.js on Vercel, Supabase for login, database, photos and live updates.

What is simulated in the demo (real in the delivered product):
- **Card payment**: the "DemoPay" page stands in for Paymob's hosted payment page.
- **Emails**: saved to an **Email outbox** page instead of being sent.
- **Demo strip** (dark bar at the top): one-click logins, outbox link, language switch.

## Setup (one time, ~15 minutes)

### 1. Supabase
1. Create a new project at supabase.com (free tier, region close to Egypt, e.g. Frankfurt).
2. **SQL Editor** → paste all of [supabase/schema.sql](supabase/schema.sql) → Run. This creates the tables and loads the sample cakes.
3. **Authentication → Sign In / Providers → Email**: keep Email **on**, turn **off** "Confirm email".
   (Customers sign up with a phone number; email is optional. No SMS provider is needed: accounts are created on the server.)
4. **Project Settings → API**: copy the Project URL, the anon (publishable) key and the service_role (secret) key.

### 2. Local
```bash
cp .env.example .env.local
```
Fill in `.env.local` with the three values and choose a `DEMO_PASSWORD`. Then:
```bash
npm install
```
```bash
node --env-file=.env.local scripts/create-demo-users.mjs
```
This creates the three demo accounts, loads sample orders and runs a self-check. Then:
```bash
npm run dev
```
Open http://localhost:3000.

### 3. Vercel
1. Push this folder to a GitHub repository, then **Add New → Project** in Vercel and import it.
2. Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DEMO_PASSWORD`.
   The service role key is used only on the server (phone sign-up, phone login, managing admins). The Supabase Vercel integration adds it for you.
3. Deploy.

## Demo accounts
| Button in demo strip | Email | Can do |
|---|---|---|
| Customer | customer@sweetlayers.demo | Shop, orders, account |
| Owner (admin) | owner@sweetlayers.demo | Everything, incl. products, roles, reset |
| Order staff | staff@sweetlayers.demo | Orders and customers only |

All use `DEMO_PASSWORD`. Visitors can also register their own account.

## 5-minute meeting script
1. **Shop** (Customer): browse categories, switch to **العربية** to show the right-to-left layout, switch back.
2. Open a cake → choose **size** (price changes) → type **text on cake** → add to cart.
3. Checkout → saved address, **delivery date + time slot**, notes → **Cash on delivery** → place order.
4. Second browser window (or phone) logged in as **Owner** on the dashboard: the order pops in **live**.
5. Owner: open the order → **Confirmed** → **Sent for preparation** → **Print warehouse sheet** (Save as PDF).
6. Customer window: **My orders** shows the new status; **Email outbox** shows the confirmation, admin alert and status emails.
7. Place a second order with **Card** → DemoPay → show **declined card**, then pay successfully.
8. Owner: **Products** → edit a price and stock, add a pack option (e.g. Box of 8 = 8 pieces), hide a cake, upload a photo; **Admins** → add an order-staff member.
9. Log in as **Order staff** → Products is not available: role-based access.
10. Before sending the link to the client: Owner → **Reset demo data**.

## Reset
Dashboard sidebar (Owner) → **Reset demo data**: removes visitor accounts and orders and restores the sample catalogue.
Re-running `schema.sql` also works; it keeps the demo accounts.

## Not in the demo
Excel export, real emails, email verification and password reset, Paymob sandbox, SMS, discount codes, mobile apps, warehouse integration. Admin dashboard is English only; the customer website is English and Arabic.
