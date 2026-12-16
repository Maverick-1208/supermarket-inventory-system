import { getConnection } from './db.js';

export class TransactionManager {

    static async recordPurchase({ productId, quantityReceived, unitCost, supplierName, purchaseDate, recordedBy }) {
        const client = await getConnection();
        try {
            await client.query('BEGIN');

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

            const newStock = oldStock + qty;
            await client.query(
                `UPDATE product SET stock_quantity = $1 WHERE product_id = $2`,
                [newStock, productId]
            );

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

    static async recordSale({ billReference, items, cashierId, onBeforeCommit = null }) {
        if (!items || !Array.isArray(items) || items.length === 0) {
            throw new Error("Sale must contain at least one product item.");
        }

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

        const sortedEntries = [...aggregatedMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));

        const client = await getConnection();
        try {
            await client.query('BEGIN');

            const processedDetails = [];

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

            if (typeof onBeforeCommit === 'function') {
                await onBeforeCommit(client);
            }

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
