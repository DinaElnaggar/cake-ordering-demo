# Sweet Layers: cake ordering demo

Live demo for the "Cake Ordering Website" technical offer: customer website plus admin dashboard.
Next.js exported as a static site for GitHub Pages. No server and no database: the sample shop, accounts and orders live in each visitor's browser (`localStorage`).

What that means when you show it:
- Every browser has its own copy of the shop. An order placed on your phone does **not** appear on your laptop.
- Two tabs or windows of the **same** browser share the shop and update live, and each can be logged in as someone else.
- Clearing the browser's site data starts again from the sample data.

What is simulated in the demo (real in the delivered product):
- **Accounts, orders and stock**: kept in the browser instead of a database (rules in [lib/db.ts](lib/db.ts), storage in [lib/store.ts](lib/store.ts)).
- **Card payment**: the "DemoPay" page stands in for Paymob's hosted payment page.
- **Emails**: saved to an **Email outbox** page instead of being sent.
- **Demo strip** (dark bar at the top): one-click logins, outbox link, language switch.

The earlier Supabase version is in the git history, at commit `8bae1e5`.

## Run locally
```bash
npm install
```
```bash
npm run dev
```
Open http://localhost:3000. `npm test` checks the ordering rules (prices, stock, cancelling).

## Build for GitHub Pages
```bash
NEXT_PUBLIC_BASE_PATH=/cake-ordering-demo npm run build
```
The site is written to `out/`. The base path must be the name of the repository that serves it.

## Demo accounts
Log in with the buttons in the demo strip (these three have no password):

| Button | Can do |
|---|---|
| Customer | Shop, orders, account |
| Owner (admin) | Everything, incl. products, roles, reset |
| Order staff | Orders and customers only |

Visitors can also register their own account in their browser.

## 5-minute meeting script
1. **Shop** (Customer): browse categories, switch to **العربية** to show the right-to-left layout, switch back.
2. Open a cake → choose **size** (price changes) → type **text on cake** → add to cart.
3. Checkout → saved address, **delivery date + time slot**, notes → **Cash on delivery** → place order.
4. Second window of the **same browser**, logged in as **Owner** on the dashboard (open it before placing the order): the order pops in **live**.
5. Owner: open the order → **Confirmed** → **Sent for preparation** → **Print warehouse sheet** (Save as PDF).
6. Customer window: **My orders** shows the new status; **Email outbox** shows the confirmation, admin alert and status emails.
7. Place a second order with **Card** → DemoPay → show **declined card**, then pay successfully.
8. Owner: **Products** → edit a price and stock, add a pack option (e.g. Box of 8 = 8 pieces), hide a cake, upload a photo; **Admins** → add an order-staff member.
9. Log in as **Order staff** → Products is not available: role-based access.
10. Afterwards: Owner → **Reset demo data** to start clean next time.

## Reset
Dashboard sidebar (Owner) → **Reset demo data**: removes accounts and orders made in this browser and restores the sample catalogue.

## Not in the demo
Excel export, real emails, email verification and password reset, Paymob sandbox, SMS, discount codes, mobile apps, warehouse integration. Admin dashboard is English only; the customer website is English and Arabic.
