import express from 'express';
import { query } from '../../e1_dbms/db.js';
import { DsaSearchEngine } from '../../e2_dsa/searchEngine.js';
import { ConcurrencyCoordinator } from '../../e3_os/concurrencyCoordinator.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
    try {
        const rawProducts = await query(
            `SELECT p.product_id, p.name, p.category_id, c.category_name,
                    p.selling_price, p.stock_quantity, p.reorder_level
             FROM product p
             JOIN category c ON p.category_id = c.category_id
             WHERE p.is_active = 1`
        );

        const sorted = DsaSearchEngine.mergeSort(rawProducts, 'name', 'asc').map(p => ({
            ...p,
            is_low_stock: Number(p.stock_quantity) <= Number(p.reorder_level),
            status: Number(p.stock_quantity) === 0
                ? 'Out of Stock'
                : Number(p.stock_quantity) <= Number(p.reorder_level)
                    ? 'Low Stock'
                    : 'Sufficient'
        }));

        return res.json({
            success: true,
            count: sorted.length,
            data: sorted
        });
    } catch (error) {
        console.error("Fetch inventory error:", error);
        return res.status(500).json({ success: false, message: "Failed to load inventory." });
    }
});

router.get('/low-stock', authenticateToken, async (req, res) => {
    try {
        const rawProducts = await query(
            `SELECT p.product_id, p.name, p.category_id, c.category_name,
                    p.selling_price, p.stock_quantity, p.reorder_level
             FROM product p
             JOIN category c ON p.category_id = c.category_id
             WHERE p.is_active = 1`
        );

        const lowStockProducts = DsaSearchEngine.identifyLowStock(rawProducts);

        return res.json({
            success: true,
            totalLowStock: lowStockProducts.length,
            data: lowStockProducts
        });
    } catch (error) {
        console.error("Fetch low stock error:", error);
        return res.status(500).json({ success: false, message: "Failed to identify low-stock items." });
    }
});

router.get('/os-telemetry', authenticateToken, (req, res) => {
    try {
        const telemetry = ConcurrencyCoordinator.getTelemetry();
        return res.json({ success: true, data: telemetry });
    } catch (error) {
        console.error("Fetch telemetry error:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve OS telemetry." });
    }
});

export default router;
