/**
 * Automated Test Suite
 * Validating Functional Requirements (FR-01 to FR-10) and Non-Functional Requirements (NFR-01, NFR-02)
 * As specified in Section 16 of the Project Specification.
 */

import { TransactionManager } from '../engines/e1_dbms/transactionManager.js';
import pool, { query } from '../engines/e1_dbms/db.js';

const BASE_URL = 'http://localhost:5000/api';

async function req(endpoint, options = {}, token = null) {
    const start = Date.now();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    const elapsedMs = Date.now() - start;
    return { status: res.status, ok: res.ok, data, elapsedMs };
}

async function runTests() {
    console.log('========================================================================');
    console.log('RUNNING VERIFICATION TEST SUITE (Section 16 - Requirements 1 to 12)');
    console.log('========================================================================\n');

    let passed = 0;
    let failed = 0;
    let maxLatencyMs = 0;

    function assert(name, condition, details = '') {
        if (condition) {
            console.log(`[PASS] ${name}`);
            passed++;
        } else {
            console.error(`[FAIL] ${name} - ${details}`);
            failed++;
        }
    }

    const createdProductIds = [];
    let createdCategoryId = null;

    try {
        // -------------------------------------------------------------
        // TEST 1 — Login Authentication & Role Token Generation
        // -------------------------------------------------------------
        console.log('--- Test 1: Staff Authentication (FR-01) ---');
        const validLogin = await req('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username: 'manager', password: 'manager123' })
        });
        maxLatencyMs = Math.max(maxLatencyMs, validLogin.elapsedMs);
        assert(
            'Test 1.1: Valid login returns HTTP 200 and JWT token',
            validLogin.status === 200 && Boolean(validLogin.data.token) && validLogin.data.user.role === 'STORE_MANAGER'
        );

        const invalidLogin = await req('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username: 'manager', password: 'wrongpassword' })
        });
        assert('Test 1.2: Invalid password returns HTTP 401 rejected', invalidLogin.status === 401 && !invalidLogin.data.token);

        const managerToken = validLogin.data.token;

        const cashierLogin = await req('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username: 'cashier', password: 'cashier123' })
        });
        const cashierToken = cashierLogin.data.token;

        const inventoryLogin = await req('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username: 'inventory', password: 'inventory123' })
        });
        const inventoryToken = inventoryLogin.data.token;

        // -------------------------------------------------------------
        // TEST 2 — Product Creation, Category Rules & Validation (FR-02, FR-03)
        // -------------------------------------------------------------
        console.log('\n--- Test 2: Product & Category Creation / Validation (FR-02, FR-03) ---');
        const testProdId = `TEST_P_${Date.now().toString().slice(-4)}`;
        createdProductIds.push(testProdId);

        const createProd = await req('/products', {
            method: 'POST',
            body: JSON.stringify({
                product_id: testProdId,
                name: 'Organic Honey 500g',
                category_id: 1, // Grocery
                selling_price: 150.00,
                stock_quantity: 20,
                reorder_level: 10
            })
        }, inventoryToken);
        maxLatencyMs = Math.max(maxLatencyMs, createProd.elapsedMs);
        assert('Test 2.1: Valid product creation succeeds', createProd.status === 201 && createProd.data.data.product_id === testProdId);

        const dupProd = await req('/products', {
            method: 'POST',
            body: JSON.stringify({
                product_id: testProdId,
                name: 'Another Honey',
                category_id: 1,
                selling_price: 120.00,
                stock_quantity: 5,
                reorder_level: 10
            })
        }, inventoryToken);
        assert('Test 2.2: Duplicate Product ID is rejected', dupProd.status === 400);

        // Category linked-deletion protection
        const delLinkedCat = await req('/categories/1', { method: 'DELETE' }, inventoryToken);
        assert('Test 2.3: Deleting category linked to existing products is prevented', delLinkedCat.status === 400);

        const tempCat = await req('/categories', {
            method: 'POST',
            body: JSON.stringify({ category_name: `TempCat_${Date.now().toString().slice(-4)}` })
        }, inventoryToken);
        createdCategoryId = tempCat.data?.data?.category_id || null;
        const delEmptyCat = await req(`/categories/${createdCategoryId}`, { method: 'DELETE' }, inventoryToken);
        assert('Test 2.4: Creating & deleting unlinked category succeeds', tempCat.status === 201 && delEmptyCat.status === 200);
        if (delEmptyCat.status === 200) createdCategoryId = null;

        // -------------------------------------------------------------
        // TEST 3 — Purchase Recording: Initial = 20, Purchase = 50 -> Expected = 70 (FR-04, FR-05)
        // -------------------------------------------------------------
        console.log('\n--- Test 3: Purchase Recording & Stock Increase (FR-04, FR-05) ---');
        const purchaseRes = await req('/purchases', {
            method: 'POST',
            body: JSON.stringify({
                product_id: testProdId,
                quantity_received: 50,
                unit_cost: 110.00,
                supplier_name: 'Himalayan Organics',
                purchase_date: '2026-12-09'
            })
        }, inventoryToken);
        maxLatencyMs = Math.max(maxLatencyMs, purchaseRes.elapsedMs);
        assert(
            'Test 3: Inward purchase increases stock from 20 to 70 (+50)',
            purchaseRes.status === 201 && purchaseRes.data.data.updatedStock === 70,
            `Expected 70, got ${purchaseRes.data?.data?.updatedStock}`
        );

        // -------------------------------------------------------------
        // TEST 4 — Sale Recording: Initial = 70, Sale = 2 -> Expected = 68 (FR-06, FR-07)
        // -------------------------------------------------------------
        console.log('\n--- Test 4: Sale Recording & Stock Reduction (FR-06, FR-07) ---');
        const saleRes = await req('/sales', {
            method: 'POST',
            body: JSON.stringify({
                items: [{ productId: testProdId, quantitySold: 2 }]
            })
        }, cashierToken);
        maxLatencyMs = Math.max(maxLatencyMs, saleRes.elapsedMs);
        const updatedStockAfterSale = saleRes.data.data?.items[0]?.updatedStock;
        assert(
            'Test 4: Sale deduction reduces stock from 70 to 68 (-2)',
            saleRes.status === 201 && updatedStockAfterSale === 68,
            `Expected 68, got ${updatedStockAfterSale}`
        );

        // -------------------------------------------------------------
        // TEST 5 — Overselling Prevention: Available = 68, Sale Request = 75 (FR-07)
        // -------------------------------------------------------------
        console.log('\n--- Test 5: Overselling Prevention (FR-07) ---');
        const oversellRes = await req('/sales', {
            method: 'POST',
            body: JSON.stringify({
                items: [{ productId: testProdId, quantitySold: 75 }]
            })
        }, cashierToken);
        const afterOversell = await req(`/products/${testProdId}`, {}, cashierToken);
        assert(
            'Test 5: Sale exceeding available stock is rejected and stock remains 68',
            oversellRes.status === 400 &&
            oversellRes.data.message.includes('Insufficient stock') &&
            afterOversell.data.data.stock_quantity === 68
        );

        // -------------------------------------------------------------
        // TEST 6 & 7 — Low-Stock Detection & Reorder Boundary Condition (FR-08)
        // -------------------------------------------------------------
        console.log('\n--- Test 6 & 7: Low-Stock Detection & Reorder Boundary (FR-08) ---');
        // Reduce stock to exactly 10 (reorder level = 10)
        await req('/sales', {
            method: 'POST',
            body: JSON.stringify({
                items: [{ productId: testProdId, quantitySold: 58 }]
            })
        }, cashierToken);

        const lowStockCheck = await req('/inventory/low-stock', {}, inventoryToken);
        maxLatencyMs = Math.max(maxLatencyMs, lowStockCheck.elapsedMs);
        const foundBoundaryItem = lowStockCheck.data.data?.find(p => p.product_id === testProdId);
        assert(
            'Test 7: Reorder Boundary Check (current_stock = 10 <= reorder_level = 10 triggers alert)',
            Boolean(foundBoundaryItem) && foundBoundaryItem.current_stock === 10
        );

        // Sell 2 more units -> remaining stock = 8 < reorder_level = 10
        await req('/sales', {
            method: 'POST',
            body: JSON.stringify({
                items: [{ productId: testProdId, quantitySold: 2 }]
            })
        }, cashierToken);

        const lowStockBelow = await req('/reports/low-stock', {}, managerToken);
        const foundBelow = lowStockBelow.data.data?.find(p => p.product_id === testProdId);
        assert(
            'Test 6: Low-Stock Detection via /api/reports/low-stock (current_stock = 8 <= reorder_level = 10)',
            Boolean(foundBelow) && foundBelow.current_stock === 8
        );

        // -------------------------------------------------------------
        // TEST 8 — Simulated Database Failure Rollback (Section 16 Test 8)
        // -------------------------------------------------------------
        console.log('\n--- Test 8: Simulated Database Failure Rollback ---');
        const stockBeforeSimFail = (await req(`/products/${testProdId}`, {}, cashierToken)).data.data.stock_quantity;
        const simBillRef = `SIM-FAIL-${Date.now()}`;
        let simErrorCaught = false;
        try {
            await TransactionManager.recordSale({
                billReference: simBillRef,
                items: [{ productId: testProdId, quantitySold: 3 }],
                cashierId: cashierLogin.data.user.userId,
                onBeforeCommit: async () => {
                    throw new Error('Simulated DB write failure before commit');
                }
            });
        } catch (err) {
            simErrorCaught = err.message.includes('Simulated DB write failure');
        }
        const stockAfterSimFail = (await req(`/products/${testProdId}`, {}, cashierToken)).data.data.stock_quantity;
        const leakedSales = await query(`SELECT COUNT(*) AS cnt FROM sale WHERE bill_reference = $1`, [simBillRef]);
        assert(
            'Test 8: Simulated DB failure rolls back sale record and leaves stock unchanged',
            simErrorCaught && stockAfterSimFail === stockBeforeSimFail && leakedSales[0].cnt === 0,
            `Before: ${stockBeforeSimFail}, After: ${stockAfterSimFail}, Leaked rows: ${leakedSales[0].cnt}`
        );

        // -------------------------------------------------------------
        // TEST 9 — Role-Based Access Control (RBAC) (FR-10)
        // -------------------------------------------------------------
        console.log('\n--- Test 9: Role-Based Access Control (FR-10) ---');
        const unauthorizedProdCreation = await req('/products', {
            method: 'POST',
            body: JSON.stringify({
                product_id: 'CASHIER_FAIL',
                name: 'Illegal Product',
                category_id: 1,
                selling_price: 100,
                stock_quantity: 10,
                reorder_level: 5
            })
        }, cashierToken);

        const unauthorizedPurchase = await req('/purchases', {
            method: 'POST',
            body: JSON.stringify({
                product_id: testProdId,
                quantity_received: 5,
                unit_cost: 50,
                supplier_name: 'Forbidden'
            })
        }, cashierToken);

        const unauthorizedSaleByInventory = await req('/sales', {
            method: 'POST',
            body: JSON.stringify({
                items: [{ productId: testProdId, quantitySold: 1 }]
            })
        }, inventoryToken);

        assert(
            'Test 9: RBAC enforces strict role permissions (Cashier blocked on product/purchase, Inventory blocked on sale)',
            unauthorizedProdCreation.status === 403 &&
            unauthorizedPurchase.status === 403 &&
            unauthorizedSaleByInventory.status === 403
        );

        // -------------------------------------------------------------
        // TEST 10 — Concurrent Stock Update (OS Engine Concurrency Coordination)
        // -------------------------------------------------------------
        console.log('\n--- Test 10: OS Concurrency Coordination (Engine 3: Akshit) ---');
        const raceProdId = `RACE_${Date.now().toString().slice(-4)}`;
        createdProductIds.push(raceProdId);

        await req('/products', {
            method: 'POST',
            body: JSON.stringify({
                product_id: raceProdId,
                name: 'Biscuits Concurrency Test',
                category_id: 1,
                selling_price: 20.00,
                stock_quantity: 10,
                reorder_level: 5
            })
        }, inventoryToken);

        console.log(`Initial stock for ${raceProdId} = 10 units.`);
        console.log('Dispatching simultaneous requests: Cashier A (7 units) and Cashier B (5 units)...');

        const [saleA, saleB] = await Promise.all([
            req('/sales', {
                method: 'POST',
                body: JSON.stringify({ items: [{ productId: raceProdId, quantitySold: 7 }] })
            }, cashierToken),
            req('/sales', {
                method: 'POST',
                body: JSON.stringify({ items: [{ productId: raceProdId, quantitySold: 5 }] })
            }, cashierToken)
        ]);

        const oneSucceeded = (saleA.status === 201 && saleB.status === 400) || (saleB.status === 201 && saleA.status === 400);
        const finalRaceProd = await req(`/products/${raceProdId}`, {}, cashierToken);
        const finalStock = finalRaceProd.data.data.stock_quantity;

        assert(
            'Test 10: Concurrent requests safely coordinated: exactly one succeeds and stock never goes negative',
            oneSucceeded && (finalStock === 3 || finalStock === 5) && finalStock >= 0,
            `Sale A status: ${saleA.status}, Sale B status: ${saleB.status}, Final Stock: ${finalStock}`
        );

        // -------------------------------------------------------------
        // TEST 11 — Purchase Validation (Quantity > 0, Unit Cost > 0, Valid Date)
        // -------------------------------------------------------------
        console.log('\n--- Test 11: Purchase Input Validation ---');
        const invalidPurchaseQty = await req('/purchases', {
            method: 'POST',
            body: JSON.stringify({
                product_id: testProdId,
                quantity_received: -5,
                unit_cost: 50.00,
                supplier_name: 'Test Supplier'
            })
        }, inventoryToken);

        const invalidPurchaseDate = await req('/purchases', {
            method: 'POST',
            body: JSON.stringify({
                product_id: testProdId,
                quantity_received: 5,
                unit_cost: 50.00,
                supplier_name: 'Test Supplier',
                purchase_date: 'not-a-valid-date'
            })
        }, inventoryToken);

        assert(
            'Test 11: Purchase with negative quantity or invalid date is strictly rejected',
            invalidPurchaseQty.status === 400 && invalidPurchaseDate.status === 400
        );

        // -------------------------------------------------------------
        // TEST 12 — Multi-Product Billing Atomicity
        // -------------------------------------------------------------
        console.log('\n--- Test 12: Multi-Product Billing Atomicity ---');
        const firstProdId = 'BB0001';
        const firstBefore = (await req(`/products/${firstProdId}`, {}, cashierToken)).data.data.stock_quantity;
        const multiBillFail = await req('/sales', {
            method: 'POST',
            body: JSON.stringify({
                items: [
                    { productId: firstProdId, quantitySold: 1 },
                    { productId: testProdId, quantitySold: 9999 }
                ]
            })
        }, cashierToken);
        const firstAfter = (await req(`/products/${firstProdId}`, {}, cashierToken)).data.data.stock_quantity;

        assert(
            `Test 12: Multi-product bill with one insufficient item rolls back completely (${firstProdId} stock untouched)`,
            multiBillFail.status === 400 && firstBefore === firstAfter
        );

        // -------------------------------------------------------------
        // TEST 13 — Reports, Inventory Endpoint & NFR-01 Performance (< 3000ms)
        // -------------------------------------------------------------
        console.log('\n--- Test 13: Inventory/Reports Endpoints & NFR-01 Performance ---');
        const invRes = await req('/inventory', {}, managerToken);
        const sumRes = await req('/reports/summary', {}, managerToken);
        const repInv = await req('/reports/inventory', {}, managerToken);
        const repPur = await req('/reports/purchases?startDate=2020-01-01&endDate=2030-12-31', {}, managerToken);
        const repSal = await req('/reports/sales?startDate=2020-01-01&endDate=2030-12-31', {}, managerToken);

        maxLatencyMs = Math.max(maxLatencyMs, invRes.elapsedMs, sumRes.elapsedMs, repInv.elapsedMs, repPur.elapsedMs, repSal.elapsedMs);

        assert(
            `Test 13: All report & inventory endpoints succeed within NFR-01 (<3000ms; max observed: ${maxLatencyMs}ms)`,
            invRes.status === 200 &&
            sumRes.status === 200 &&
            repInv.status === 200 &&
            repPur.status === 200 &&
            repSal.status === 200 &&
            maxLatencyMs < 3000
        );
    } finally {
        // Clean up temporary test products & associated rows so seeded DB stays tidy
        for (const pId of createdProductIds) {
            await query(`DELETE FROM sale WHERE product_id = $1`, [pId]).catch(() => {});
            await query(`DELETE FROM purchase WHERE product_id = $1`, [pId]).catch(() => {});
            await query(`DELETE FROM product WHERE product_id = $1`, [pId]).catch(() => {});
        }
        if (createdCategoryId) {
            await query(`DELETE FROM category WHERE category_id = $1`, [createdCategoryId]).catch(() => {});
        }
        await pool.end();
    }

    console.log('\n========================================================================');
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED (Total ${passed + failed} Tests)`);
    console.log('========================================================================');

    if (failed > 0) process.exit(1);
}

runTests().catch(err => {
    console.error('Test execution failed:', err);
    process.exit(1);
});
