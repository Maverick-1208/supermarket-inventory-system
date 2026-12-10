# FreshMart — Supermarket Inventory & Replenishment System

A full-stack web application for managing single-branch supermarket inventory, supplier purchase entries, counter checkout billing, low-stock reorder alerts, and branch reports.

## Tech Stack
- **Frontend:** React, Vite, Lucide Icons, custom SVG charts
- **Backend:** Node.js, Express.js, JWT authentication (`bcryptjs` password hashing)
- **Database:** PostgreSQL (`pg` driver)

## Database Tables (`supermarket_db`)
1. `category` — Product categories
2. `user` — Staff accounts (`STORE_MANAGER`, `INVENTORY_STAFF`, `CASHIER`)
3. `product` — Catalog items, selling prices, current stock, and reorder levels
4. `purchase` — Supplier deliveries (increases product stock atomically)
5. `sale` — Itemized checkout lines grouped by `bill_reference` (decreases product stock atomically)

## Module Breakdown
- **E1 — DBMS (`server/src/engines/e1_dbms/`):** PostgreSQL pool, schema, and atomic purchase/sale transactions with `SELECT ... FOR UPDATE` and rollback.
- **E2 — DSA (`server/src/engines/e2_dsa/`):** Product search, category/status filtering, Merge Sort, and low-stock detection (`stock_quantity <= reorder_level`).
- **E3 — OS (`server/src/engines/e3_os/`):** Per-product async mutex locks and sorted lock ordering to serialize concurrent stock updates.
- **E4 — Web (`server/src/engines/e4_web/`, `client/`):** REST API routes, role-based middleware, and staff dashboards for Cashier, Inventory Officer, and Store Manager.

## Setup & Running Locally

### 1. Environment Variables
Copy `server/.env.example` to `server/.env` and update your PostgreSQL credentials if needed:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=supermarket_db
JWT_SECRET=change_this_secret_key
```

### 2. Install Dependencies & Seed Database
```bash
npm --prefix server install
npm --prefix client install
npm run db:init
```

### 3. Start Backend & Frontend
```bash
# Terminal 1 (Backend on port 5000)
npm run start:server

# Terminal 2 (Frontend on port 3000)
npm run start:client
```
Open `http://localhost:3000` in your browser.

### 4. Run Integration Tests
With the backend and PostgreSQL running:
```bash
npm test
```

## Seeded Staff Accounts (Local Dev)
| Role | Username | Password |
| :--- | :--- | :--- |
| Store Manager | `manager` | `manager123` |
| Inventory Staff | `inventory` | `inventory123` |
| Cashier | `cashier` | `cashier123` |
