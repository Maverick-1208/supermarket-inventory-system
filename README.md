# Supermarket Inventory and Replenishment Management System
**Computer Science and Engineering University Mini-Project**

---

## 1. Project Overview

The **Supermarket Inventory and Replenishment Management System** is a modular web application engineered for a single-branch supermarket. It digitizes product catalog management, supplier purchase receiving with automatic stock increments, cashier point-of-sale (POS) billing with overselling prevention, algorithmic reorder-level alerts, and managerial executive reporting.

---

## 2. Technical Architecture & Engine Allocations

The project strictly follows a **Client–Server Architecture with a Three-Tier Layered Structure**:
1. **Presentation Layer:** Staff-facing web application and REST endpoints (**Engine 4: Web Technology**).
2. **Application Layer:** Search algorithms, sorting, reorder threshold checks (**Engine 2: DSA**), and concurrency critical section coordination (**Engine 3: Operating Systems**).
3. **Data Layer:** PostgreSQL relational schema, foreign keys, `CHECK` constraints, row-level locks, and atomic ACID transactions (**Engine 1: DBMS**).

| Engine ID | Engine Name | Assigned Student | Core Responsibility |
| :--- | :--- | :--- | :--- |
| **E1** | **DBMS — Data & Transaction Engine** | **Niket** | 5 core database tables, primary/foreign keys, purchase/sale atomic transactions, and rollback. |
| **E2** | **DSA — Product Search & Reorder Engine** | **Kanchana** | Prefix/substring search, merge-sort algorithms, category filtering, and reorder condition evaluation (`stock <= reorder_level`). |
| **E3** | **OS — Concurrency Coordination Engine** | **Akshit** | Critical sections, per-product mutex locks, race condition prevention (e.g., simultaneous checkout requests), and transaction ordering. |
| **E4** | **Web Technology — Staff Interaction Engine** | **Naina** | Role-based staff home pages (Cashier, Inventory Staff, Store Manager), forms, bill generation, and reports. |

---

## 3. Database Design — Exactly FIVE Core Tables

In accordance with strict project constraints, no extraneous tables (such as Supplier, Customer, Replenishment, or SaleItem) are introduced:

1. `category` (`category_id`, `category_name`)
2. `user` (`user_id`, `username`, `password_hash`, `role`)
3. `product` (`product_id`, `name`, `category_id`, `selling_price`, `stock_quantity`, `reorder_level`, `is_active`)
4. `purchase` (`purchase_id`, `product_id`, `recorded_by`, `quantity_received`, `unit_cost`, `purchase_date`, `supplier_name`)
5. `sale` (`sale_id`, `product_id`, `cashier_id`, `quantity_sold`, `selling_price`, `sale_date`, `bill_reference`)

---

## 4. User Roles and Development / Demo Credentials

> **Notice:** The accounts below are **Development / Demo Credentials** seeded for local testing and university mini-project evaluation only. Passwords are stored in MySQL as `bcryptjs` hashes.

| Role | Username | Password | Purpose & Dedicated Home Page |
| :--- | :--- | :--- | :--- |
| **CASHIER** | `cashier` | `cashier123` | **POS & Billing Counter:** Fast product search, live stock indicators, multi-item cart, oversell prevention, receipt generation. |
| **INVENTORY_STAFF** | `inventory` | `inventory123` | **Inventory & Replenishment Desk:** Low-stock alerts (`stock <= reorder_level`), one-click restocking with purchase date, product CRUD, category management (add/rename/delete). |
| **STORE_MANAGER** | `manager` | `manager123` | **Executive Dashboard:** Branch KPIs, quick links, Current Inventory, Low-Stock, Sales & Purchase reports with date filters, and live OS Concurrency Telemetry. |

*Note: The login page includes **One-Click Role Logins** for evaluators to test each role directly.*

---

## 5. Prerequisites & Quick Start

### Prerequisites
* **Node.js** (v18 or higher)
* **PostgreSQL Server** (running on port `5432`, default user `postgres` / password `postgres`, or configure `DATABASE_URL` / `DB_*` in `server/.env`)

### Step 1: Initialize Database & Seed BigBasket Products
```bash
npm run db:init
```
*(Creates `supermarket_db` in PostgreSQL, the 5 relational tables, staff accounts, 11 BigBasket categories, and 165 Indian supermarket products).*

### Step 2: Start the Backend Server
```bash
npm run start:server
```
*Backend runs on `http://localhost:5000`.*

### Step 3: Start the Frontend Application
```bash
npm run start:client
```
*Frontend runs on `http://localhost:3000`.*

---

## 6. Implemented Requirements and Module Mapping

| Requirement ID | Description | Engine(s) | Implemented Modules |
| :--- | :--- | :--- | :--- |
| **FR-01** | Staff Login & Session Auth | E4, E1 | `server/src/engines/e4_web/routes/authRoutes.js`, `client/src/components/LoginPage.jsx` |
| **FR-02** | Product Management (Add, View, Update, Deactivate) | E4, E2, E1 | `server/src/engines/e4_web/routes/productRoutes.js`, `client/src/components/InventoryHome.jsx` |
| **FR-03** | Category Management (Prevent Duplicate / Linked Delete) | E4, E1 | `server/src/engines/e4_web/routes/categoryRoutes.js`, `client/src/components/InventoryHome.jsx` |
| **FR-04** | Purchase Recording (Quantity, Cost, Date, Supplier Text) | E4, E3, E1 | `server/src/engines/e4_web/routes/purchaseRoutes.js`, `client/src/components/InventoryHome.jsx` |
| **FR-05** | Automatic Stock Increase on Purchase | E1, E3 | `server/src/engines/e1_dbms/transactionManager.js` (`recordPurchase`) |
| **FR-06** | Sales & Multi-Product Checkout Billing | E4, E2, E1 | `server/src/engines/e4_web/routes/saleRoutes.js`, `client/src/components/CashierHome.jsx` |
| **FR-07** | Automatic Stock Reduction & Overselling Prevention | E3, E1 | `server/src/engines/e3_os/concurrencyCoordinator.js`, `transactionManager.js` (`recordSale`) |
| **FR-08** | Low-Stock Identification & Alerts (`stock <= reorder_level`) | E2, E4 | `server/src/engines/e2_dsa/searchEngine.js`, `inventoryRoutes.js`, `InventoryHome.jsx` |
| **FR-09** | Basic Inventory, Purchase, Sales & Low-Stock Reports | E4, E1, E2 | `server/src/engines/e4_web/routes/reportRoutes.js`, `client/src/components/ManagerHome.jsx` |
| **FR-10** | Role-Based Access Control (3 Roles Only) | E4 | `server/src/engines/e4_web/middleware/auth.js`, `client/src/App.jsx` |
| **NFR-01** | Performance (< 3 seconds per operation) | All | Verified in `server/src/scripts/run_tests.js` (max observed latency < 500ms) |
| **NFR-02** | Security & Data Integrity (bcrypt, JWT, ACID Rollback) | E1, E3, E4 | `auth.js`, `schema.sql`, `transactionManager.js`, `concurrencyCoordinator.js` |

---

## 7. Automated Test Suite (Section 16 Requirements)

An automated test suite (`server/src/scripts/run_tests.js`) validates all 10 Functional Requirements (FR-01 through FR-10) and both Non-Functional Requirements (NFR-01, NFR-02) across 17 automated assertions:

```bash
npm test
```

### Verified Scenarios:
1. **Test 1 — Login Authentication (FR-01):** Valid credentials return JWT; invalid credentials rejected.
2. **Test 2 — Product & Category Validation (FR-02, FR-03):** Valid products saved; duplicates rejected; linked category deletion prevented; unlinked category deleted cleanly.
3. **Test 3 — Purchase Stock Increase (FR-04, FR-05):** Inward purchase of 50 units increases stock from 20 to 70.
4. **Test 4 — Sale Stock Reduction (FR-06, FR-07):** Sale of 2 units reduces stock from 70 to 68.
5. **Test 5 — Overselling Prevention (FR-07):** Attempting to sell 75 units when only 68 are in stock is rejected; stock remains 68.
6. **Test 6 & 7 — Low-Stock & Boundary Checks (FR-08):** Products where `stock <= reorder_level` (both `<` and `=`) appear in low-stock alert list and low-stock report.
7. **Test 8 — Simulated DB Failure Rollback:** Simulated DB error prior to commit rolls back sale rows and leaves stock unchanged.
8. **Test 9 — Role-Based Access Control (FR-10):** Cashier forbidden from modifying products/purchases; Inventory staff forbidden from recording sales (HTTP 403).
9. **Test 10 — OS Concurrency Coordination (Engine 3):** Simultaneous checkout requests (Cashier A: 7 units, Cashier B: 5 units on available 10 units) are serialized via mutex locks; one succeeds, one is rejected, and stock never becomes negative.
10. **Test 11 — Purchase Input Validation:** Negative quantities and invalid dates strictly rejected.
11. **Test 12 — Multi-Product Billing Atomicity:** If any item in a multi-product bill has insufficient stock, the entire transaction rolls back without partial deductions.
12. **Test 13 — Reports & NFR-01 Performance:** Inventory, Low-Stock, Purchase, and Sales report endpoints succeed under 3 seconds.
