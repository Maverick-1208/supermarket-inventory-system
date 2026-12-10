-- ====================================================================
-- ENGINE 1: DBMS — Data and Transaction Engine (Assigned: Niket)
-- Supermarket Inventory and Replenishment Management System
-- PostgreSQL Schema: Exactly FIVE Core Entities
-- 1. category
-- 2. product
-- 3. purchase
-- 4. sale
-- 5. "user"
-- ====================================================================

-- --------------------------------------------------------------------
-- TABLE 1: CATEGORY
-- Stores supermarket product categories
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS category (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE
);

-- --------------------------------------------------------------------
-- TABLE 5: USER
-- Stores staff login credentials and role-based permissions
-- Allowed roles: STORE_MANAGER, INVENTORY_STAFF, CASHIER
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "user" (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('STORE_MANAGER', 'INVENTORY_STAFF', 'CASHIER'))
);

-- --------------------------------------------------------------------
-- TABLE 2: PRODUCT
-- Central inventory table tracking prices, stock quantity, and reorder levels
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product (
    product_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category_id INTEGER NOT NULL REFERENCES category(category_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    selling_price NUMERIC(10, 2) NOT NULL CHECK (selling_price > 0),
    stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    reorder_level INTEGER NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    is_active SMALLINT NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_product_category ON product(category_id);

-- --------------------------------------------------------------------
-- TABLE 3: PURCHASE
-- Records incoming inventory received from suppliers
-- Supplier name is stored as text (NO separate Supplier table)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS purchase (
    purchase_id SERIAL PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL REFERENCES product(product_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    recorded_by INTEGER NOT NULL REFERENCES "user"(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    quantity_received INTEGER NOT NULL CHECK (quantity_received > 0),
    unit_cost NUMERIC(10, 2) NOT NULL CHECK (unit_cost > 0),
    purchase_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    supplier_name VARCHAR(150) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_purchase_product ON purchase(product_id);
CREATE INDEX IF NOT EXISTS idx_purchase_user ON purchase(recorded_by);

-- --------------------------------------------------------------------
-- TABLE 4: SALE
-- Records individual product line items sold at checkout
-- Grouped by bill_reference (NO separate SaleItem table)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sale (
    sale_id SERIAL PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL REFERENCES product(product_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    cashier_id INTEGER NOT NULL REFERENCES "user"(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    quantity_sold INTEGER NOT NULL CHECK (quantity_sold > 0),
    selling_price NUMERIC(10, 2) NOT NULL CHECK (selling_price > 0),
    sale_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    bill_reference VARCHAR(50) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sale_product ON sale(product_id);
CREATE INDEX IF NOT EXISTS idx_sale_cashier ON sale(cashier_id);
