// Unit tests for search/reorder algorithms (E2) and mutex concurrency coordinator (E3)

import assert from 'node:assert/strict';
import { DsaSearchEngine } from '../engines/e2_dsa/searchEngine.js';
import { ConcurrencyCoordinator } from '../engines/e3_os/concurrencyCoordinator.js';

const sampleCatalog = [
    { product_id: 'BB0001', name: 'Amul Butter 100g', category_id: 2, selling_price: 58, stock_quantity: 20, reorder_level: 10, is_active: 1 },
    { product_id: 'BB0002', name: 'Tata Salt 1kg', category_id: 7, selling_price: 28, stock_quantity: 8, reorder_level: 15, is_active: 1 },
    { product_id: 'BB0003', name: 'Britannia Bread', category_id: 2, selling_price: 40, stock_quantity: 10, reorder_level: 10, is_active: 1 },
    { product_id: 'BB0004', name: 'Inactive Item', category_id: 7, selling_price: 99, stock_quantity: 0, reorder_level: 5, is_active: 0 }
];

// 1. Search by ID and partial name
assert.equal(DsaSearchEngine.search(sampleCatalog, 'BB0002').length, 1);
assert.equal(DsaSearchEngine.search(sampleCatalog, 'butter')[0].product_id, 'BB0001');
assert.equal(DsaSearchEngine.search(sampleCatalog, '').length, 4);

// 2. Filter by active status, category, and low_stock
const activeOnly = DsaSearchEngine.filter(sampleCatalog, { onlyActive: true });
assert.equal(activeOnly.length, 3);
assert.equal(DsaSearchEngine.filter(activeOnly, { categoryId: 2 }).length, 2);
assert.equal(DsaSearchEngine.filter(activeOnly, { status: 'low_stock' }).length, 2);

// 3. Merge Sort ascending and descending
const byPriceAsc = DsaSearchEngine.mergeSort(activeOnly, 'selling_price', 'asc');
assert.deepEqual(byPriceAsc.map(p => p.product_id), ['BB0002', 'BB0003', 'BB0001']);
const byPriceDesc = DsaSearchEngine.mergeSort(activeOnly, 'selling_price', 'desc');
assert.deepEqual(byPriceDesc.map(p => p.product_id), ['BB0001', 'BB0003', 'BB0002']);

// 4. Low-stock boundary check (stock <= reorder_level)
const lowStock = DsaSearchEngine.identifyLowStock(activeOnly);
assert.equal(lowStock.length, 2);
assert.equal(lowStock[0].product_id, 'BB0002');
assert.equal(lowStock[0].stock_deficit, 7);
assert.equal(lowStock[1].product_id, 'BB0003');
assert.equal(lowStock[1].stock_deficit, 0);

// 5. ConcurrencyCoordinator serializes parallel updates on shared product ID
let sharedBalance = 10;
const results = await Promise.all([
    ConcurrencyCoordinator.executeInCriticalSection(['BB0002'], 'SALE_A', async () => {
        await new Promise(r => setTimeout(r, 15));
        if (sharedBalance < 7) return false;
        sharedBalance -= 7;
        return true;
    }),
    ConcurrencyCoordinator.executeInCriticalSection(['BB0002'], 'SALE_B', async () => {
        if (sharedBalance < 5) return false;
        sharedBalance -= 5;
        return true;
    })
]);

assert.deepEqual(results, [true, false]);
assert.equal(sharedBalance, 3);

console.log('All E2 (search/sort/reorder) & E3 (mutex concurrency) unit tests passed.');
