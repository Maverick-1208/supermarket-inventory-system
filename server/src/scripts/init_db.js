// PostgreSQL initialization and dataset seed script
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = parseInt(process.env.DB_PORT || '5432', 10);
const dbUser = process.env.DB_USER || 'postgres';
const dbPassword = process.env.DB_PASSWORD || 'postgres';
const dbName = process.env.DB_NAME || 'supermarket_db';
const useSsl = process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false;

const PRODUCTS_PER_CATEGORY = 15;

function resolveDatasetPath() {
    const candidates = [
        process.env.BIGBASKET_CSV_PATH,
        path.resolve(process.cwd(), 'data', 'BigBasket Products.csv'),
        'D:\\BigBasket Products.csv'
    ].filter(Boolean);
    return candidates.find((p) => fs.existsSync(p));
}

function loadBigBasketCatalog() {
    const csvPath = resolveDatasetPath();
    if (!csvPath) {
        throw new Error('Dataset CSV not found. Set BIGBASKET_CSV_PATH in server/.env.');
    }

    console.log(`Reading product dataset from ${csvPath}...`);
    const records = parse(fs.readFileSync(csvPath, 'utf8'), {
        columns: true,
        skip_empty_lines: true,
        trim: true
    });

    const byCategory = new Map();
    const seen = new Set();

    for (const r of records) {
        const rawName = (r.product || '').trim();
        const category = (r.category || '').trim();
        const brand = (r.brand || '').trim();
        const price = parseFloat(r.sale_price);
        const rating = parseFloat(r.rating) || 0;

        if (!rawName || !category || isNaN(price) || price <= 0 || price > 5000) continue;

        const fullName = brand && !rawName.toLowerCase().startsWith(brand.toLowerCase())
            ? `${brand} ${rawName}`
            : rawName;

        if (fullName.length > 130) continue;

        const key = `${category.toLowerCase()}::${fullName.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);

        if (!byCategory.has(category)) byCategory.set(category, []);
        byCategory.get(category).push({
            name: fullName,
            category,
            price: Number(price.toFixed(2)),
            rating
        });
    }

    const categories = [...byCategory.keys()].sort();
    const selectedProducts = [];
    let counter = 1;

    for (const cat of categories) {
        const picked = byCategory.get(cat)
            .sort((a, b) => (b.rating - a.rating) || (a.price - b.price))
            .slice(0, PRODUCTS_PER_CATEGORY);

        picked.forEach((item, idx) => {
            const reorderLevel = item.price > 500 ? 6 : item.price > 150 ? 12 : 20;
            const stockQuantity = idx % 5 === 1
                ? Math.max(2, reorderLevel - 4)
                : idx % 7 === 3
                    ? reorderLevel
                    : reorderLevel + 15 + ((counter * 7) % 35);

            selectedProducts.push({
                product_id: `BB${String(counter).padStart(4, '0')}`,
                name: item.name,
                category_name: cat,
                selling_price: item.price,
                stock_quantity: stockQuantity,
                reorder_level: reorderLevel
            });
            counter++;
        });
    }

    return { categories, selectedProducts };
}

async function ensureDatabaseExists() {
    if (process.env.DATABASE_URL) return; // Managed cloud DBs already create the database

    const adminClient = new Client({
        host: dbHost,
        port: dbPort,
        user: dbUser,
        password: dbPassword,
        database: 'postgres',
        ssl: useSsl
    });

    await adminClient.connect();
    try {
        const res = await adminClient.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
        if (res.rowCount === 0) {
            console.log(`Creating PostgreSQL database "${dbName}"...`);
            await adminClient.query(`CREATE DATABASE "${dbName}"`);
        }
    } finally {
        await adminClient.end();
    }
}

async function initDB() {
    const { categories, selectedProducts } = loadBigBasketCatalog();
    console.log(`Parsed ${categories.length} BigBasket categories and selected ${selectedProducts.length} Indian supermarket products.`);

    console.log(`Connecting to PostgreSQL on ${dbHost}:${dbPort}...`);
    await ensureDatabaseExists();

    const client = new Client(
        process.env.DATABASE_URL
            ? {
                connectionString: process.env.DATABASE_URL,
                ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false }
            }
            : {
                host: dbHost,
                port: dbPort,
                user: dbUser,
                password: dbPassword,
                database: dbName,
                ssl: useSsl
            }
    );

    await client.connect();

    try {
        console.log('Ensuring 5 core PostgreSQL tables exist...');

        // 1. Category
        await client.query(`
            CREATE TABLE IF NOT EXISTS category (
                category_id SERIAL PRIMARY KEY,
                category_name VARCHAR(100) NOT NULL UNIQUE
            );
        `);

        // 2. User ("user" is quoted because user is a reserved keyword in PostgreSQL)
        await client.query(`
            CREATE TABLE IF NOT EXISTS "user" (
                user_id SERIAL PRIMARY KEY,
                username VARCHAR(50) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(30) NOT NULL CHECK (role IN ('STORE_MANAGER', 'INVENTORY_STAFF', 'CASHIER'))
            );
        `);

        // 3. Product
        await client.query(`
            CREATE TABLE IF NOT EXISTS product (
                product_id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                category_id INTEGER NOT NULL REFERENCES category(category_id) ON DELETE RESTRICT ON UPDATE CASCADE,
                selling_price NUMERIC(10, 2) NOT NULL CHECK (selling_price > 0),
                stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
                reorder_level INTEGER NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
                is_active SMALLINT NOT NULL DEFAULT 1
            );
        `);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_product_category ON product(category_id);`);

        // 4. Purchase
        await client.query(`
            CREATE TABLE IF NOT EXISTS purchase (
                purchase_id SERIAL PRIMARY KEY,
                product_id VARCHAR(50) NOT NULL REFERENCES product(product_id) ON DELETE RESTRICT ON UPDATE CASCADE,
                recorded_by INTEGER NOT NULL REFERENCES "user"(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
                quantity_received INTEGER NOT NULL CHECK (quantity_received > 0),
                unit_cost NUMERIC(10, 2) NOT NULL CHECK (unit_cost > 0),
                purchase_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                supplier_name VARCHAR(150) NOT NULL
            );
        `);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_purchase_product ON purchase(product_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_purchase_user ON purchase(recorded_by);`);

        // 5. Sale
        await client.query(`
            CREATE TABLE IF NOT EXISTS sale (
                sale_id SERIAL PRIMARY KEY,
                product_id VARCHAR(50) NOT NULL REFERENCES product(product_id) ON DELETE RESTRICT ON UPDATE CASCADE,
                cashier_id INTEGER NOT NULL REFERENCES "user"(user_id) ON DELETE RESTRICT ON UPDATE CASCADE,
                quantity_sold INTEGER NOT NULL CHECK (quantity_sold > 0),
                selling_price NUMERIC(10, 2) NOT NULL CHECK (selling_price > 0),
                sale_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                bill_reference VARCHAR(50) NOT NULL
            );
        `);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_sale_product ON sale(product_id);`);
        await client.query(`CREATE INDEX IF NOT EXISTS idx_sale_cashier ON sale(cashier_id);`);

        // Clear existing data and reset serial sequences cleanly
        console.log('Clearing old dataset (sales, purchases, products, categories)...');
        await client.query(`TRUNCATE TABLE sale, purchase, product, category RESTART IDENTITY CASCADE;`);

        // Seed Staff Users
        console.log('Ensuring staff user accounts exist...');
        const users = [
            { username: 'manager', pass: 'manager123', role: 'STORE_MANAGER' },
            { username: 'inventory', pass: 'inventory123', role: 'INVENTORY_STAFF' },
            { username: 'cashier', pass: 'cashier123', role: 'CASHIER' }
        ];

        for (const u of users) {
            const hash = await bcrypt.hash(u.pass, 10);
            await client.query(
                `INSERT INTO "user" (username, password_hash, role) 
                 VALUES ($1, $2, $3)
                 ON CONFLICT (username) DO UPDATE 
                 SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role`,
                [u.username, hash, u.role]
            );
        }

        const userRows = (await client.query(`SELECT user_id, username FROM "user"`)).rows;
        const userMap = {};
        for (const u of userRows) {
            userMap[u.username] = u.user_id;
        }

        // Seed BigBasket Categories
        console.log('Seeding BigBasket categories...');
        for (const catName of categories) {
            await client.query(`INSERT INTO category (category_name) VALUES ($1)`, [catName]);
        }

        const catRows = (await client.query(`SELECT category_id, category_name FROM category`)).rows;
        const catMap = {};
        for (const r of catRows) {
            catMap[r.category_name] = r.category_id;
        }

        // Seed BigBasket Products
        console.log('Seeding BigBasket Indian supermarket products...');
        for (const p of selectedProducts) {
            const catId = catMap[p.category_name];
            await client.query(
                `INSERT INTO product (product_id, name, category_id, selling_price, stock_quantity, reorder_level, is_active)
                 VALUES ($1, $2, $3, $4, $5, $6, 1)`,
                [p.product_id, p.name, catId, p.selling_price, p.stock_quantity, p.reorder_level]
            );
        }

        // Seed sample Purchase History
        console.log('Seeding sample inward purchase history...');
        const indianSuppliers = [
            'Metro Cash & Carry India',
            'Reliance Retail Wholesale',
            'Amul Dairy Cooperative',
            'ITC Wholesale Distributors',
            'Hindustan Unilever Depot',
            'BigBasket B2B Supply'
        ];

        for (let i = 0; i < Math.min(8, selectedProducts.length); i++) {
            const prod = selectedProducts[i * 15] || selectedProducts[i];
            const cost = Number((prod.selling_price * 0.78).toFixed(2));
            const qty = 25 + (i * 5);
            const supplier = indianSuppliers[i % indianSuppliers.length];
            const daysAgo = (i % 4) + 1;
            await client.query(
                `INSERT INTO purchase (product_id, recorded_by, quantity_received, unit_cost, purchase_date, supplier_name)
                 VALUES ($1, $2, $3, $4, NOW() - ($5 || ' days')::INTERVAL, $6)`,
                [prod.product_id, userMap['inventory'], qty, cost, String(daysAgo), supplier]
            );
        }

        // Seed sample Sales History
        console.log('Seeding sample counter sales history...');
        const sampleBills = [
            { billRef: 'BILL-20261207-101', idx: 15, qty: 2 },
            { billRef: 'BILL-20261207-101', idx: 90, qty: 1 },
            { billRef: 'BILL-20261208-102', idx: 45, qty: 3 },
            { billRef: 'BILL-20261208-102', idx: 150, qty: 2 },
            { billRef: 'BILL-20261209-103', idx: 60, qty: 1 },
            { billRef: 'BILL-20261209-103', idx: 105, qty: 2 }
        ];

        for (const sb of sampleBills) {
            const prod = selectedProducts[sb.idx] || selectedProducts[0];
            await client.query(
                `INSERT INTO sale (product_id, cashier_id, quantity_sold, selling_price, sale_date, bill_reference)
                 VALUES ($1, $2, $3, $4, NOW() - INTERVAL '1 day', $5)`,
                [prod.product_id, userMap['cashier'], sb.qty, prod.selling_price, sb.billRef]
            );
        }

        console.log('PostgreSQL database initialization and seeding completed successfully!');
    } catch (err) {
        console.error('Error during PostgreSQL DB initialization:', err);
        throw err;
    } finally {
        await client.end();
    }
}

initDB().catch(err => {
    console.error(err);
    process.exit(1);
});
