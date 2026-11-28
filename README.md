# SHUFS WMS

A web-based warehouse management system with user accounts and roles.

## Features
- **Products / SKUs** with unit, cost, barcode and reorder level
- **Warehouses and bin locations** (add many bins at once)
- **Live stock levels** per location, with filters, value totals and CSV export
- **Inbound receiving**: create a receipt, add items with put-away locations, receive into stock
- **Outbound orders**: add items, see an automatic **pick list** (which bin to pick from), confirm picked and ship
- **Transfers** between locations and **stock counts / adjustments** with a reason
- **Movement log** of every stock change (who, when, from, to), filterable and exportable
- **Reports**: inventory value by warehouse, activity, top shipped, reorder needed, slow movers
- **Dashboard** with KPIs, low-stock alerts and recent activity
- **Users and roles**
  - Admin: everything, including managing users
  - Manager: products, warehouses, stock adjustments and all operations
  - Staff: receiving, orders/picking and transfers

Stack: Next.js 15 (App Router, server actions), PostgreSQL, signed-cookie sessions with bcrypt passwords.

## Deploy on Render (free)
1. Push this repo to GitHub.
2. In Render: **New → Blueprint**, pick this repo. Render reads `render.yaml` and creates the web service and a Postgres database.
3. When asked, enter **ADMIN_EMAIL** and **ADMIN_PASSWORD**. That becomes the first admin account (created on first start).
4. Open the `onrender.com` URL and sign in. Add more users under **Users**.

Notes on the free plan: the app sleeps after 15 minutes idle (first visit then takes ~1 minute), and Render's free Postgres expires after 30 days unless upgraded (Basic is about $6/month).

## Run locally
```bash
cp .env.example .env   # set DATABASE_URL etc.
npm install
npm run migrate        # creates tables + first admin
npm run seed:demo      # optional sample data
npm run dev
```
