/**
 * Purchase Recording Routes (FR-04, FR-05)
 * Coordinates E3 (OS Concurrency Coordinator) and E1 (DBMS Transaction Manager)
 */

import express from 'express';
import { query } from '../../e1_dbms/db.js';
import { TransactionManager } from '../../e1_dbms/transactionManager.js';
import { ConcurrencyCoordinator } from '../../e3_os/concurrencyCoordinator.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/purchases - View purchase history
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { limit = 50, productId } = req.query;
        let sql = `
            SELECT p.purchase_id, p.product_id, prod.name AS product_name,
                   p.quantity_received, p.unit_cost, (p.quantity_received * p.unit_cost) AS total_cost,
                   p.supplier_name, p.purchase_date, u.username AS recorded_by_user
            FROM purchase p
            JOIN product prod ON p.product_id = prod.product_id
            JOIN "user" u ON p.recorded_by = u.user_id
        `;
        const params = [];

        if (productId) {
            params.push(productId);
            sql += ` WHERE p.product_id = $${params.length} `;
        }

        params.push(parseInt(limit) || 50);
        sql += ` ORDER BY p.purchase_date DESC LIMIT $${params.length}`;

        const purchases = await query(sql, params);
        return res.json({ success: true, count: purchases.length, data: purchases });
    } catch (error) {
        console.error("Fetch purchases error:", error);
        return res.status(500).json({ success: false, message: "Failed to load purchase records." });
    }
});

// POST /api/purchases - Record incoming stock from supplier (INVENTORY_STAFF, STORE_MANAGER)
router.post('/', authenticateToken, requireRole(['INVENTORY_STAFF', 'STORE_MANAGER']), async (req, res) => {
    try {
        const { product_id, quantity_received, unit_cost, supplier_name, purchase_date } = req.body;
        const recordedBy = req.user.userId;

        // Basic payload validation
        if (!product_id) {
            return res.status(400).json({ success: false, message: "Product is required." });
        }

        const qty = Number(quantity_received);
        if (isNaN(qty) || !Number.isInteger(qty) || qty <= 0) {
            return res.status(400).json({ success: false, message: "Quantity must be greater than zero." });
        }

        const cost = Number(unit_cost);
        if (isNaN(cost) || cost <= 0) {
            return res.status(400).json({ success: false, message: "Unit cost must be greater than zero." });
        }

        if (!supplier_name || supplier_name.trim() === '') {
            return res.status(400).json({ success: false, message: "Supplier name cannot be empty." });
        }

        if (purchase_date !== undefined && purchase_date !== null && String(purchase_date).trim() !== '') {
            const parsedDate = new Date(purchase_date);
            if (isNaN(parsedDate.getTime())) {
                return res.status(400).json({ success: false, message: "Purchase date must be valid." });
            }
        }

        // STEP 1: Coordinate through E3 (OS Concurrency Coordinator) to prevent race conditions on shared stock
        const result = await ConcurrencyCoordinator.executeInCriticalSection(
            [product_id],
            `PURCHASE_STOCK_INCREASE_${product_id}`,
            async () => {
                // STEP 2: Atomic transaction in E1 (DBMS Engine)
                return await TransactionManager.recordPurchase({
                    productId: product_id,
                    quantityReceived: qty,
                    unitCost: cost,
                    supplierName: supplier_name.trim(),
                    purchaseDate: purchase_date,
                    recordedBy
                });
            }
        );

        return res.status(201).json({
            success: true,
            message: `Purchase recorded successfully. Stock for ${result.productName} increased by ${result.quantityReceived}.`,
            data: result
        });
    } catch (error) {
        console.error("Record purchase error:", error);
        return res.status(400).json({
            success: false,
            message: error.message || "Unable to complete the transaction. No stock changes were saved."
        });
    }
});

export default router;
