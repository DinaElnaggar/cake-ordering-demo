# Mazaq: snack maker website and wholesale ordering demo

Live demo for the "Official Website & Wholesale Ordering Portal" offer: public website, wholesale portal and dashboard. Mazaq is an invented brand; prices, pack counts and contact details are samples. Photos are from Unsplash.
Next.js exported as a static site for GitHub Pages. No server and no database: the sample catalog, accounts and orders live in each visitor's browser (`localStorage`).

What that means when you show it:
- Every browser has its own copy of the demo. An order placed on your phone does **not** appear on your laptop.
- Two tabs or windows of the **same** browser share the demo and update live, and each can be logged in as someone else.
- Clearing the browser's site data starts again from the sample data.

What is simulated in the demo (real in the delivered product):
- **Accounts, orders and stock**: kept in the browser instead of a database (rules in [lib/db.ts](lib/db.ts), storage in [lib/store.ts](lib/store.ts)).
- **WhatsApp messages**: saved to a **WhatsApp messages** page instead of being sent.
- **Account documents**: the file fields are shown, but files are not uploaded or saved.
- **Demo strip** (dark bar at the top): one-click logins and the messages page.

## Design rules
No people as the main subject, no slanted text, no small capitals, no status dots, say what the business does, real photos, real product details, one font (Alexandria), one color (blue), ample spacing, one movement (the home slider). Theme: [app/globals.css](app/globals.css).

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
Use the links in the demo strip (no password): **Approved trader** opens the wholesale catalog, **Dashboard** logs in as the owner. Visitors can also request their own account, which waits for approval.

## Meeting script
1. **Home**: what the business makes, product lines, how it works. Switch to **عربي** for right to left.
2. **Products**: search, pick a category, open a product. Prices are hidden from visitors.
3. **Order wholesale** → **Request an account** → "under review".
4. **Dashboard** → **Traders** → open the request → **Approve account**.
5. **Approved trader**: add cartons (the minimum order is 3,000 EGP), review, submit.
6. **Dashboard**: the order is under **New orders**. Confirm it, move it to **Out for delivery**, mark cash collected.
7. **WhatsApp messages** shows what the trader would receive.

## Reset
Dashboard sidebar (Owner) → **Reset demo data**: removes accounts and orders made in this browser and restores the samples.

## Not in the demo
News, branches, prices per location, assigning orders to branches and reps, rejecting or suspending traders, one-time codes, password reset, editing website text, reports, and an Arabic dashboard.
