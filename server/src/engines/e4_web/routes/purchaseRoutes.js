import express from 'express';
import { query } from '../../e1_dbms/db.js';
import { TransactionManager } from '../../e1_dbms/transactionManager.js';
import { ConcurrencyCoordinator } from '../../e3_os/concurrencyCoordinator.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
    try {
        const { limit = 50, productId } = req.query;
        const params = [];
        let sql = `
            SELECT p.purchase_id, p.product_id, prod.name AS product_name,
                   p.quantity_received, p.unit_cost, (p.quantity_received * p.unit_cost) AS total_cost,
                   p.supplier_name, p.purchase_date, u.username AS recorded_by_user
            FROM purchase p
            JOIN product prod ON p.product_id = prod.product_id
            JOIN "user" u ON p.recorded_by = u.user_id`;

        if (productId) {
            params.push(productId);
            sql += ` WHERE p.product_id = $${params.length}`;
        }
        params.push(parseInt(limit, 10) || 50);
        sql += ` ORDER BY p.purchase_date DESC LIMIT $${params.length}`;

        const purchases = await query(sql, params);
        return res.json({ success: true, count: purchases.length, data: purchases });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Failed to load purchase records.' });
    }
});

router.post('/', authenticateToken, requireRole(['INVENTORY_STAFF', 'STORE_MANAGER']), async (req, res) => {
    try {
        const { product_id, quantity_received, unit_cost, supplier_name, purchase_date } = req.body;
        const qty = Number(quantity_received);
        const cost = Number(unit_cost);

        if (!product_id) return res.status(400).json({ success: false, message: 'Product is required.' });
        if (!Number.isInteger(qty) || qty <= 0) return res.status(400).json({ success: false, message: 'Quantity must be greater than zero.' });
        if (isNaN(cost) || cost <= 0) return res.status(400).json({ success: false, message: 'Unit cost must be greater than zero.' });
        if (!supplier_name || !supplier_name.trim()) return res.status(400).json({ success: false, message: 'Supplier name cannot be empty.' });
        if (purchase_date && String(purchase_date).trim() && isNaN(new Date(purchase_date).getTime())) {
            return res.status(400).json({ success: false, message: 'Purchase date must be valid.' });
        }

        const result = await ConcurrencyCoordinator.executeInCriticalSection([product_id], product_id, () =>
            TransactionManager.recordPurchase({
                productId: product_id,
                quantityReceived: qty,
                unitCost: cost,
                supplierName: supplier_name.trim(),
                purchaseDate: purchase_date,
                recordedBy: req.user.userId
            })
        );

        return res.status(201).json({
            success: true,
            message: `Purchase recorded successfully. Stock for ${result.productName} increased by ${result.quantityReceived}.`,
            data: result
        });
    } catch (err) {
        return res.status(400).json({
            success: false,
            message: err.message || 'Unable to complete the transaction. No stock changes were saved.'
        });
    }
});

export default router;
