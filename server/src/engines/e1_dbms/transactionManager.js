import { getConnection } from './db.js';

async function fetchActiveProduct(client, productId) {
    const res = await client.query(
        'SELECT product_id, name, selling_price, stock_quantity, reorder_level, is_active FROM product WHERE product_id = $1 FOR UPDATE',
        [productId]
    );
    if (res.rows.length === 0) throw new Error('Product not found. Please check the product ID or name.');
    const p = res.rows[0];
    if (p.is_active === 0) throw new Error(`Product "${p.name}" (${productId}) is deactivated.`);
    return p;
}

export class TransactionManager {
    static async recordPurchase({ productId, quantityReceived, unitCost, supplierName, purchaseDate, recordedBy }) {
        const qty = Number(quantityReceived);
        const cost = Number(unitCost);
        if (!Number.isInteger(qty) || qty <= 0) throw new Error('Quantity must be greater than zero.');
        if (isNaN(cost) || cost <= 0) throw new Error('Unit cost must be greater than zero.');
        if (!supplierName || !supplierName.trim()) throw new Error('Supplier name cannot be empty.');

        let dateVal = null;
        if (purchaseDate && String(purchaseDate).trim()) {
            const parsed = new Date(purchaseDate);
            if (isNaN(parsed.getTime())) throw new Error('Purchase date must be valid.');
            const raw = String(purchaseDate).trim();
            dateVal = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw} ${new Date().toTimeString().slice(0, 8)}` : parsed.toISOString();
        }

        const client = await getConnection();
        try {
            await client.query('BEGIN');
            const p = await fetchActiveProduct(client, productId);
            const oldStock = Number(p.stock_quantity);
            const newStock = oldStock + qty;

            const sql = dateVal
                ? 'INSERT INTO purchase (product_id, recorded_by, quantity_received, unit_cost, supplier_name, purchase_date) VALUES ($1, $2, $3, $4, $5, $6) RETURNING purchase_id'
                : 'INSERT INTO purchase (product_id, recorded_by, quantity_received, unit_cost, supplier_name, purchase_date) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING purchase_id';
            const args = dateVal
                ? [productId, recordedBy, qty, cost, supplierName.trim(), dateVal]
                : [productId, recordedBy, qty, cost, supplierName.trim()];

            const inserted = await client.query(sql, args);
            await client.query('UPDATE product SET stock_quantity = $1 WHERE product_id = $2', [newStock, productId]);
            await client.query('COMMIT');

            return {
                success: true,
                purchaseId: inserted.rows[0].purchase_id,
                productId,
                productName: p.name,
                previousStock: oldStock,
                quantityReceived: qty,
                updatedStock: newStock,
                reorderLevel: p.reorder_level,
                isLowStock: newStock <= p.reorder_level
            };
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    static async recordSale({ billReference, items, cashierId, onBeforeCommit = null }) {
        if (!Array.isArray(items) || items.length === 0) throw new Error('Sale must contain at least one product item.');

        const qtyMap = new Map();
        for (const item of items) {
            if (!item || !item.productId) throw new Error('Product ID is required for each sale item.');
            const qty = Number(item.quantitySold);
            if (!Number.isInteger(qty) || qty <= 0) throw new Error('Quantity must be greater than zero.');
            qtyMap.set(item.productId, (qtyMap.get(item.productId) || 0) + qty);
        }

        const sorted = [...qtyMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        const client = await getConnection();

        try {
            await client.query('BEGIN');
            const verified = [];

            for (const [productId, qtySold] of sorted) {
                const p = await fetchActiveProduct(client, productId);
                const price = Number(p.selling_price);
                const stock = Number(p.stock_quantity);
                if (isNaN(price) || price <= 0) throw new Error(`Invalid selling price configured for "${p.name}".`);
                if (stock < qtySold) throw new Error(`Insufficient stock for "${p.name}". Available quantity: ${stock}.`);

                verified.push({
                    productId: p.product_id,
                    name: p.name,
                    sellingPrice: price,
                    quantitySold: qtySold,
                    currentStock: stock,
                    newStock: stock - qtySold,
                    reorderLevel: Number(p.reorder_level)
                });
            }

            const saleIds = [];
            let totalBillAmount = 0;

            for (const item of verified) {
                const res = await client.query(
                    'INSERT INTO sale (product_id, cashier_id, quantity_sold, selling_price, bill_reference, sale_date) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING sale_id',
                    [item.productId, cashierId, item.quantitySold, item.sellingPrice, billReference]
                );
                saleIds.push(res.rows[0].sale_id);
                await client.query('UPDATE product SET stock_quantity = $1 WHERE product_id = $2', [item.newStock, item.productId]);
                totalBillAmount += item.sellingPrice * item.quantitySold;
            }

            if (typeof onBeforeCommit === 'function') await onBeforeCommit(client);
            await client.query('COMMIT');

            return {
                success: true,
                billReference,
                totalBillAmount: Number(totalBillAmount.toFixed(2)),
                saleIds,
                items: verified.map((d) => ({
                    productId: d.productId,
                    productName: d.name,
                    quantitySold: d.quantitySold,
                    sellingPrice: d.sellingPrice,
                    lineTotal: Number((d.sellingPrice * d.quantitySold).toFixed(2)),
                    previousStock: d.currentStock,
                    updatedStock: d.newStock,
                    reorderLevel: d.reorderLevel,
                    isLowStock: d.newStock <= d.reorderLevel
                }))
            };
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }
}
