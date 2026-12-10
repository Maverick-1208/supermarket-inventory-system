/**
 * ENGINE 1: DBMS — Data and Transaction Engine
 * Assigned Student: Niket
 * 
 * Responsibilities:
 * - Atomic execution of Purchase and Stock Increase operations
 * - Atomic execution of Multi-product Sale and Stock Reduction operations
 * - Preventing partial commits or orphan records via strict ROLLBACK
 * - Row-level locking (SELECT ... FOR UPDATE) inside PostgreSQL transactions
 */

import { getConnection } from './db.js';

export class TransactionManager {
    /**
     * WORKFLOW A — PURCHASE RECORDING
     * Steps:
     * 1. Start database transaction (BEGIN).
     * 2. Lock product row (FOR UPDATE) to prevent concurrent update anomalies.
     * 3. Insert purchase record (RETURNING purchase_id).
     * 4. Update product stock (stock_quantity = stock_quantity + quantity_received).
     * 5. Commit both operations atomically.
     * 6. Roll back entirely if any step fails.
     */
    static async recordPurchase({ productId, quantityReceived, unitCost, supplierName, purchaseDate, recordedBy }) {
        const client = await getConnection();
        try {
            await client.query('BEGIN');

            // 1. Fetch and lock product row
            const prodRes = await client.query(
                `SELECT product_id, name, stock_quantity, reorder_level, is_active 
                 FROM product WHERE product_id = $1 FOR UPDATE`,
                [productId]
            );

            if (!prodRes.rows || prodRes.rows.length === 0) {
                throw new Error(`Product not found. Please check the product ID or name.`);
            }

            const product = prodRes.rows[0];
            if (product.is_active === 0) {
                throw new Error(`Product "${product.name}" (${productId}) is deactivated and cannot be restocked.`);
            }

            const oldStock = Number(product.stock_quantity);
            const qty = Number(quantityReceived);
            const cost = Number(unitCost);

            if (isNaN(qty) || !Number.isInteger(qty) || qty <= 0) {
                throw new Error("Quantity must be greater than zero.");
            }
            if (isNaN(cost) || cost <= 0) {
                throw new Error("Unit cost must be greater than zero.");
            }
            if (!supplierName || supplierName.trim() === '') {
                throw new Error("Supplier name cannot be empty.");
            }

            // Validate purchase date if supplied; otherwise default to current timestamp
            let formattedDate = null;
            if (purchaseDate !== undefined && purchaseDate !== null && String(purchaseDate).trim() !== '') {
                const parsed = new Date(purchaseDate);
                if (isNaN(parsed.getTime())) {
                    throw new Error("Purchase date must be valid.");
                }
                const dateStr = String(purchaseDate).trim();
                if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
                    const nowTime = new Date().toTimeString().slice(0, 8);
                    formattedDate = `${dateStr} ${nowTime}`;
                } else {
                    formattedDate = parsed.toISOString();
                }
            }

            // 2. Insert into purchase table
            let purchaseResult;
            if (formattedDate) {
                purchaseResult = await client.query(
                    `INSERT INTO purchase (product_id, recorded_by, quantity_received, unit_cost, supplier_name, purchase_date)
                     VALUES ($1, $2, $3, $4, $5, $6)
                     RETURNING purchase_id`,
                    [productId, recordedBy, qty, cost, supplierName.trim(), formattedDate]
                );
            } else {
                purchaseResult = await client.query(
                    `INSERT INTO purchase (product_id, recorded_by, quantity_received, unit_cost, supplier_name, purchase_date)
                     VALUES ($1, $2, $3, $4, $5, NOW())
                     RETURNING purchase_id`,
                    [productId, recordedBy, qty, cost, supplierName.trim()]
                );
            }

            // 3. Update product stock quantity
            const newStock = oldStock + qty;
            await client.query(
                `UPDATE product SET stock_quantity = $1 WHERE product_id = $2`,
                [newStock, productId]
            );

            // 4. Commit atomic transaction
            await client.query('COMMIT');

            return {
                success: true,
                purchaseId: purchaseResult.rows[0].purchase_id,
                productId,
                productName: product.name,
                previousStock: oldStock,
                quantityReceived: qty,
                updatedStock: newStock,
                reorderLevel: product.reorder_level,
                isLowStock: newStock <= product.reorder_level
            };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    /**
     * WORKFLOW B — SALES / CHECKOUT RECORDING
     * Supports Multi-Product Billing sharing one bill_reference.
     * All items must pass validation, or the complete bill is rolled back.
     * Reads authoritative selling_price and stock_quantity from PostgreSQL.
     */
    static async recordSale({ billReference, items, cashierId, onBeforeCommit = null }) {
        if (!items || !Array.isArray(items) || items.length === 0) {
            throw new Error("Sale must contain at least one product item.");
        }

        // Aggregate quantities by productId so duplicate lines in one bill are checked cumulatively
        const aggregatedMap = new Map();
        for (const rawItem of items) {
            if (!rawItem || !rawItem.productId) {
                throw new Error("Product ID is required for each sale item.");
            }
            const qtySold = Number(rawItem.quantitySold);
            if (isNaN(qtySold) || !Number.isInteger(qtySold) || qtySold <= 0) {
                throw new Error("Quantity must be greater than zero.");
            }
            const prevQty = aggregatedMap.get(rawItem.productId) || 0;
            aggregatedMap.set(rawItem.productId, prevQty + qtySold);
        }

        // Sort productIds to maintain deterministic lock acquisition order (prevents DB deadlocks)
        const sortedEntries = [...aggregatedMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));

        const client = await getConnection();
        try {
            await client.query('BEGIN');

            const processedDetails = [];

            // Phase 1: Recheck latest stock from DB and lock all rows
            for (const [productId, qtySold] of sortedEntries) {
                const prodRes = await client.query(
                    `SELECT product_id, name, selling_price, stock_quantity, reorder_level, is_active
                     FROM product WHERE product_id = $1 FOR UPDATE`,
                    [productId]
                );

                if (!prodRes.rows || prodRes.rows.length === 0) {
                    throw new Error(`Product not found. Please check the product ID or name.`);
                }

                const product = prodRes.rows[0];
                if (product.is_active === 0) {
                    throw new Error(`Product "${product.name}" (${productId}) is deactivated and cannot be sold.`);
                }

                const dbPrice = Number(product.selling_price);
                if (isNaN(dbPrice) || dbPrice <= 0) {
                    throw new Error(`Invalid selling price configured for "${product.name}".`);
                }

                const currentStock = Number(product.stock_quantity);
                if (currentStock < qtySold) {
                    throw new Error(
                        `Insufficient stock for "${product.name}". Available quantity: ${currentStock}.`
                    );
                }

                processedDetails.push({
                    productId: product.product_id,
                    name: product.name,
                    sellingPrice: dbPrice,
                    quantitySold: qtySold,
                    currentStock,
                    newStock: currentStock - qtySold,
                    reorderLevel: Number(product.reorder_level)
                });
            }

            // Phase 2: Insert sales records & deduct stock atomically
            const saleIds = [];
            let totalBillAmount = 0;

            for (const item of processedDetails) {
                const saleRes = await client.query(
                    `INSERT INTO sale (product_id, cashier_id, quantity_sold, selling_price, bill_reference, sale_date)
                     VALUES ($1, $2, $3, $4, $5, NOW())
                     RETURNING sale_id`,
                    [item.productId, cashierId, item.quantitySold, item.sellingPrice, billReference]
                );
                saleIds.push(saleRes.rows[0].sale_id);

                await client.query(
                    `UPDATE product SET stock_quantity = $1 WHERE product_id = $2`,
                    [item.newStock, item.productId]
                );

                totalBillAmount += (item.sellingPrice * item.quantitySold);
            }

            // Optional hook for testing simulated DB failures prior to commit
            if (typeof onBeforeCommit === 'function') {
                await onBeforeCommit(client);
            }

            // Phase 3: Commit transaction
            await client.query('COMMIT');

            return {
                success: true,
                billReference,
                totalBillAmount: Number(totalBillAmount.toFixed(2)),
                saleIds,
                items: processedDetails.map(d => ({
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
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }
}
