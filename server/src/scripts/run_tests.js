import pool, { query } from '../engines/e1_dbms/db.js';
import { TransactionManager } from '../engines/e1_dbms/transactionManager.js';

const API = 'http://localhost:5000/api';

async function callApi(path, method = 'GET', body = null, token = '') {
    const opts = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (token) opts.headers.Authorization = 'Bearer ' + token;
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(API + path, opts);
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
}

async function main() {
    const prodId = 'TST_' + Date.now().toString().slice(-4);
    const raceId = 'RC_' + Date.now().toString().slice(-4);
    let catId = null;

    try {
        const mgr = await callApi('/auth/login', 'POST', { username: 'manager', password: 'manager123' });
        if (mgr.status !== 200 || !mgr.data.token) throw new Error('Manager login failed');
        console.log('PASS: manager login');

        const bad = await callApi('/auth/login', 'POST', { username: 'manager', password: 'wrong' });
        if (bad.status !== 401) throw new Error('Wrong password should fail');
        console.log('PASS: invalid login rejected');

        const inv = await callApi('/auth/login', 'POST', { username: 'inventory', password: 'inventory123' });
        const cash = await callApi('/auth/login', 'POST', { username: 'cashier', password: 'cashier123' });
        const invToken = inv.data.token;
        const cashToken = cash.data.token;
        const mgrToken = mgr.data.token;

        const catRes = await callApi('/categories', 'POST', { category_name: 'TempCat_' + Date.now() }, invToken);
        if (catRes.status !== 201) throw new Error('Create category failed');
        catId = catRes.data.data.category_id;
        console.log('PASS: create category');

        const prodRes = await callApi('/products', 'POST', {
            product_id: prodId,
            name: 'Test Sugar 1kg',
            category_id: catId,
            selling_price: 45,
            stock_quantity: 20,
            reorder_level: 10
        }, invToken);
        if (prodRes.status !== 201) throw new Error('Create product failed');
        console.log('PASS: create product');

        const dupRes = await callApi('/products', 'POST', {
            product_id: prodId,
            name: 'Duplicate',
            category_id: catId,
            selling_price: 50,
            stock_quantity: 5,
            reorder_level: 2
        }, invToken);
        if (dupRes.status !== 400) throw new Error('Duplicate product should return 400');
        console.log('PASS: duplicate product rejected');

        const delCatFail = await callApi('/categories/' + catId, 'DELETE', null, invToken);
        if (delCatFail.status !== 400) throw new Error('Linked category delete should fail');
        console.log('PASS: linked category delete blocked');

        const pur = await callApi('/purchases', 'POST', {
            product_id: prodId,
            quantity_received: 50,
            unit_cost: 35,
            supplier_name: 'Test Supplier',
            purchase_date: '2026-12-01'
        }, invToken);
        if (pur.status !== 201 || pur.data.data.updatedStock !== 70) throw new Error('Purchase stock mismatch');
        console.log('PASS: purchase increased stock 20 -> 70');

        const sale = await callApi('/sales', 'POST', {
            items: [{ productId: prodId, quantitySold: 2 }]
        }, cashToken);
        if (sale.status !== 201 || sale.data.data.items[0].updatedStock !== 68) throw new Error('Sale stock mismatch');
        console.log('PASS: sale reduced stock 70 -> 68');

        const oversell = await callApi('/sales', 'POST', {
            items: [{ productId: prodId, quantitySold: 200 }]
        }, cashToken);
        if (oversell.status !== 400) throw new Error('Oversell should be rejected');
        console.log('PASS: overselling prevented');

        const lowSale = await callApi('/sales', 'POST', {
            items: [{ productId: prodId, quantitySold: 60 }]
        }, cashToken);
        if (lowSale.status !== 201) throw new Error('Low stock setup sale failed');
        const lowReport = await callApi('/reports/low-stock', 'GET', null, mgrToken);
        const foundLow = (lowReport.data.data || []).some(p => p.product_id === prodId);
        if (!foundLow) throw new Error('Product should appear in low-stock report');
        console.log('PASS: low-stock alert triggered');

        const rbac = await callApi('/products', 'POST', {
            product_id: 'RBAC_X',
            name: 'Blocked',
            category_id: catId,
            selling_price: 10
        }, cashToken);
        if (rbac.status !== 403) throw new Error('Cashier should be blocked from creating products');
        console.log('PASS: role access check');

        let rolledBack = false;
        try {
            await TransactionManager.recordSale({
                billReference: 'RB_' + Date.now(),
                items: [{ productId: prodId, quantitySold: 1 }],
                cashierId: cash.data.user.userId,
                onBeforeCommit: async () => { throw new Error('forced failure'); }
            });
        } catch (e) {
            rolledBack = true;
        }
        const afterRb = await query('SELECT stock_quantity FROM product WHERE product_id = $1', [prodId]);
        if (!rolledBack || Number(afterRb[0].stock_quantity) !== 8) throw new Error('Rollback failed');
        console.log('PASS: transaction rollback');

        await callApi('/products', 'POST', {
            product_id: raceId,
            name: 'Race Item',
            category_id: catId,
            selling_price: 20,
            stock_quantity: 10,
            reorder_level: 5
        }, invToken);
        const [r1, r2] = await Promise.all([
            callApi('/sales', 'POST', { items: [{ productId: raceId, quantitySold: 7 }] }, cashToken),
            callApi('/sales', 'POST', { items: [{ productId: raceId, quantitySold: 5 }] }, cashToken)
        ]);
        const okCount = [r1, r2].filter(r => r.status === 201).length;
        if (okCount !== 1) throw new Error('Concurrent sales should allow only 1');
        console.log('PASS: concurrent sale coordination');

        const summary = await callApi('/reports/summary', 'GET', null, mgrToken);
        if (summary.status !== 200 || !summary.data.summary) throw new Error('Summary report failed');
        console.log('PASS: reports summary');

        console.log('All 12 basic integration checks passed.');
    } finally {
        await query('DELETE FROM sale WHERE product_id = ANY($1)', [[prodId, raceId]]).catch(() => {});
        await query('DELETE FROM purchase WHERE product_id = ANY($1)', [[prodId, raceId]]).catch(() => {});
        await query('DELETE FROM product WHERE product_id = ANY($1)', [[prodId, raceId]]).catch(() => {});
        if (catId) await query('DELETE FROM category WHERE category_id = $1', [catId]).catch(() => {});
        await pool.end();
    }
}

main().catch((err) => {
    console.error('TEST FAILED:', err.message);
    process.exit(1);
});
