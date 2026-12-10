/**
 * Sales and Checkout Routes (FR-06, FR-07)
 * Implements Multi-Product Billing, Concurrency Coordination (E3), and Atomic Commit (E1)
 */

import express from 'express';
import { query } from '../../e1_dbms/db.js';
import { TransactionManager } from '../../e1_dbms/transactionManager.js';
import { ConcurrencyCoordinator } from '../../e3_os/concurrencyCoordinator.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/sales - View sales history
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { limit = 50, billReference } = req.query;
        let sql = `
            SELECT s.sale_id, s.product_id, prod.name AS product_name,
                   s.cashier_id, u.username AS cashier_name,
                   s.quantity_sold, s.selling_price, (s.quantity_sold * s.selling_price) AS line_total,
                   s.bill_reference, s.sale_date
            FROM sale s
            JOIN product prod ON s.product_id = prod.product_id
            JOIN "user" u ON s.cashier_id = u.user_id
        `;
        const params = [];

        if (billReference) {
            params.push(billReference);
            sql += ` WHERE s.bill_reference = $${params.length} `;
        }

        params.push(parseInt(limit) || 50);
        sql += ` ORDER BY s.sale_date DESC LIMIT $${params.length}`;

        const sales = await query(sql, params);
        return res.json({ success: true, count: sales.length, data: sales });
    } catch (error) {
        console.error("Fetch sales error:", error);
        return res.status(500).json({ success: false, message: "Failed to load sales history." });
    }
});

// POST /api/sales - Complete checkout bill (CASHIER, STORE_MANAGER)
router.post('/', authenticateToken, requireRole(['CASHIER', 'STORE_MANAGER']), async (req, res) => {
    try {
        const { items } = req.body;
        const cashierId = req.user.userId;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, message: "Please add at least one product to the bill." });
        }

        // Generate standard bill reference
        const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
        const randomHex = Math.floor(1000 + Math.random() * 9000);
        const billReference = `BILL-${timestamp}-${randomHex}`;

        const productIds = items.map(item => item.productId);

        // STEP 1: Coordinate through E3 (OS Concurrency Coordinator)
        // Critical section prevents concurrent overselling race conditions
        const billResult = await ConcurrencyCoordinator.executeInCriticalSection(
            productIds,
            `CHECKOUT_${billReference}`,
            async () => {
                // STEP 2: Atomic multi-product transaction via E1 (DBMS Engine)
                return await TransactionManager.recordSale({
                    billReference,
                    items,
                    cashierId
                });
            }
        );

        return res.status(201).json({
            success: true,
            message: "Sale completed successfully. Stock quantities updated.",
            data: billResult
        });
    } catch (error) {
        console.error("Complete sale error:", error);
        // Clean error messages for cashier feedback
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to process sale. Transaction was rolled back and stock remains unchanged."
        });
    }
});

export default router;
