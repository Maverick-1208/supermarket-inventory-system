/**
 * Reports and Dashboard Summary Routes (FR-09)
 * Used primarily by STORE_MANAGER and INVENTORY_STAFF
 */

import express from 'express';
import { query } from '../../e1_dbms/db.js';
import { DsaSearchEngine } from '../../e2_dsa/searchEngine.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/reports/summary - Key Performance Indicators for Store Manager Dashboard
router.get('/summary', authenticateToken, async (req, res) => {
    try {
        // Total products & stock units
        const [prodStats] = await query(`
            SELECT COUNT(*) AS total_products, 
                   COALESCE(SUM(stock_quantity), 0) AS total_stock_units 
            FROM product WHERE is_active = 1
        `);

        // Total categories
        const [catStats] = await query(`SELECT COUNT(*) AS total_categories FROM category`);

        // Total purchases & expense
        const [purchaseStats] = await query(`
            SELECT COUNT(*) AS total_purchases_count,
                   COALESCE(SUM(quantity_received * unit_cost), 0) AS total_purchase_amount
            FROM purchase
        `);

        // Total sales & revenue
        const [saleStats] = await query(`
            SELECT COUNT(*) AS total_sales_count,
                   COUNT(DISTINCT bill_reference) AS total_bills_count,
                   COALESCE(SUM(quantity_sold * selling_price), 0) AS total_sales_revenue
            FROM sale
        `);

        // Low stock count & stock health breakdown via DSA evaluation
        const allProducts = await query(`SELECT product_id, name, stock_quantity, reorder_level FROM product WHERE is_active = 1`);
        const lowStockItems = DsaSearchEngine.identifyLowStock(allProducts);
        const outOfStockCount = allProducts.filter(p => Number(p.stock_quantity) === 0).length;
        const lowOnlyCount = lowStockItems.length - outOfStockCount;
        const sufficientCount = allProducts.length - lowStockItems.length;

        // Category-wise inventory valuation & stock units
        const categoryInventory = await query(`
            SELECT c.category_name,
                   COUNT(p.product_id) AS product_count,
                   COALESCE(SUM(p.stock_quantity), 0) AS total_units,
                   COALESCE(SUM(p.stock_quantity * p.selling_price), 0) AS total_valuation
            FROM category c
            LEFT JOIN product p ON c.category_id = p.category_id AND p.is_active = 1
            GROUP BY c.category_id, c.category_name
            ORDER BY total_valuation DESC
        `);

        // Category-wise sales revenue
        const salesByCategory = await query(`
            SELECT c.category_name,
                   COALESCE(SUM(s.quantity_sold * s.selling_price), 0) AS revenue,
                   COALESCE(SUM(s.quantity_sold), 0) AS units_sold
            FROM sale s
            JOIN product p ON s.product_id = p.product_id
            JOIN category c ON p.category_id = c.category_id
            GROUP BY c.category_id, c.category_name
            ORDER BY revenue DESC
        `);

        // Recent purchases
        const recentPurchases = await query(`
            SELECT p.purchase_id, prod.name AS product_name, p.quantity_received, 
                   p.unit_cost, (p.quantity_received * p.unit_cost) AS total_cost,
                   p.supplier_name, p.purchase_date
            FROM purchase p
            JOIN product prod ON p.product_id = prod.product_id
            ORDER BY p.purchase_date DESC LIMIT 5
        `);

        // Recent sales
        const recentSales = await query(`
            SELECT s.sale_id, prod.name AS product_name, s.quantity_sold, 
                   s.selling_price, (s.quantity_sold * s.selling_price) AS line_total,
                   s.bill_reference, s.sale_date, u.username AS cashier_name
            FROM sale s
            JOIN product prod ON s.product_id = prod.product_id
            JOIN "user" u ON s.cashier_id = u.user_id
            ORDER BY s.sale_date DESC LIMIT 5
        `);

        return res.json({
            success: true,
            summary: {
                totalProducts: prodStats.total_products,
                totalStockUnits: Number(prodStats.total_stock_units),
                totalCategories: catStats.total_categories,
                totalPurchasesCount: purchaseStats.total_purchases_count,
                totalPurchaseAmount: Number(Number(purchaseStats.total_purchase_amount).toFixed(2)),
                totalSalesCount: saleStats.total_sales_count,
                totalBillsCount: saleStats.total_bills_count,
                totalSalesRevenue: Number(Number(saleStats.total_sales_revenue).toFixed(2)),
                lowStockCount: lowStockItems.length,
                stockHealth: {
                    sufficient: sufficientCount,
                    lowStock: lowOnlyCount,
                    outOfStock: outOfStockCount
                }
            },
            categoryInventory,
            salesByCategory,
            recentPurchases,
            recentSales
        });
    } catch (error) {
        console.error("Dashboard summary error:", error);
        return res.status(500).json({ success: false, message: "Failed to generate dashboard summary." });
    }
});

// GET /api/reports/inventory - Complete inventory status report
router.get('/inventory', authenticateToken, async (req, res) => {
    try {
        const inventory = await query(`
            SELECT p.product_id, p.name, c.category_name, p.selling_price, 
                   p.stock_quantity, p.reorder_level,
                   (p.stock_quantity * p.selling_price) AS inventory_valuation,
                   CASE 
                       WHEN p.stock_quantity = 0 THEN 'OUT_OF_STOCK'
                       WHEN p.stock_quantity <= p.reorder_level THEN 'LOW_STOCK'
                       ELSE 'SUFFICIENT'
                   END AS stock_status
            FROM product p
            JOIN category c ON p.category_id = c.category_id
            WHERE p.is_active = 1
            ORDER BY p.name ASC
        `);

        return res.json({ success: true, count: inventory.length, data: inventory });
    } catch (error) {
        console.error("Inventory report error:", error);
        return res.status(500).json({ success: false, message: "Failed to generate inventory report." });
    }
});

// GET /api/reports/low-stock - Low-stock replenishment report (FR-08, FR-09)
router.get('/low-stock', authenticateToken, async (req, res) => {
    try {
        const rawProducts = await query(`
            SELECT p.product_id, p.name, p.category_id, c.category_name,
                   p.selling_price, p.stock_quantity, p.reorder_level
            FROM product p
            JOIN category c ON p.category_id = c.category_id
            WHERE p.is_active = 1
        `);

        const lowStockProducts = DsaSearchEngine.identifyLowStock(rawProducts);
        return res.json({
            success: true,
            count: lowStockProducts.length,
            data: lowStockProducts
        });
    } catch (error) {
        console.error("Low-stock report error:", error);
        return res.status(500).json({ success: false, message: "Failed to generate low-stock report." });
    }
});

// GET /api/reports/purchases - Purchase history report
router.get('/purchases', authenticateToken, async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        let sql = `
            SELECT p.purchase_id, p.product_id, prod.name AS product_name, c.category_name,
                   p.quantity_received, p.unit_cost, (p.quantity_received * p.unit_cost) AS total_cost,
                   p.supplier_name, p.purchase_date, u.username AS recorded_by
            FROM purchase p
            JOIN product prod ON p.product_id = prod.product_id
            JOIN category c ON prod.category_id = c.category_id
            JOIN "user" u ON p.recorded_by = u.user_id
        `;
        const conditions = [];
        const params = [];

        if (startDate) {
            params.push(startDate + ' 00:00:00');
            conditions.push(`p.purchase_date >= $${params.length}`);
        }
        if (endDate) {
            params.push(endDate + ' 23:59:59');
            conditions.push(`p.purchase_date <= $${params.length}`);
        }
        if (conditions.length > 0) {
            sql += ` WHERE ` + conditions.join(' AND ');
        }

        sql += ` ORDER BY p.purchase_date DESC `;

        const purchases = await query(sql, params);
        const totalExpense = purchases.reduce((sum, item) => sum + Number(item.total_cost), 0);

        return res.json({
            success: true,
            totalExpense: Number(totalExpense.toFixed(2)),
            count: purchases.length,
            data: purchases
        });
    } catch (error) {
        console.error("Purchases report error:", error);
        return res.status(500).json({ success: false, message: "Failed to generate purchase report." });
    }
});

// GET /api/reports/sales - Sales history report
router.get('/sales', authenticateToken, async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        let sql = `
            SELECT s.sale_id, s.product_id, prod.name AS product_name, c.category_name,
                   s.quantity_sold, s.selling_price, (s.quantity_sold * s.selling_price) AS line_total,
                   s.bill_reference, s.sale_date, u.username AS cashier_name
            FROM sale s
            JOIN product prod ON s.product_id = prod.product_id
            JOIN category c ON prod.category_id = c.category_id
            JOIN "user" u ON s.cashier_id = u.user_id
        `;
        const conditions = [];
        const params = [];

        if (startDate) {
            params.push(startDate + ' 00:00:00');
            conditions.push(`s.sale_date >= $${params.length}`);
        }
        if (endDate) {
            params.push(endDate + ' 23:59:59');
            conditions.push(`s.sale_date <= $${params.length}`);
        }
        if (conditions.length > 0) {
            sql += ` WHERE ` + conditions.join(' AND ');
        }

        sql += ` ORDER BY s.sale_date DESC `;

        const sales = await query(sql, params);
        const totalRevenue = sales.reduce((sum, item) => sum + Number(item.line_total), 0);

        return res.json({
            success: true,
            totalRevenue: Number(totalRevenue.toFixed(2)),
            count: sales.length,
            data: sales
        });
    } catch (error) {
        console.error("Sales report error:", error);
        return res.status(500).json({ success: false, message: "Failed to generate sales report." });
    }
});

export default router;
