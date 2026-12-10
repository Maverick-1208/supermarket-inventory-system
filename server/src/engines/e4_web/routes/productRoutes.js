/**
 * Product Management Routes (FR-02)
 * Integrates Engine 2 (DSA Search & Filter) and Engine 1 (DBMS)
 */

import express from 'express';
import { query } from '../../e1_dbms/db.js';
import { DsaSearchEngine } from '../../e2_dsa/searchEngine.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/products - Accessible to all authenticated staff
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { search, categoryId, status, sortKey = 'name', sortDir = 'asc' } = req.query;

        // Fetch products with category names from DBMS
        const rawProducts = await query(
            `SELECT p.product_id, p.name, p.category_id, c.category_name, 
                    p.selling_price, p.stock_quantity, p.reorder_level, p.is_active
             FROM product p
             JOIN category c ON p.category_id = c.category_id
             ORDER BY p.name ASC`
        );

        // Process through Engine 2 (DSA Engine)
        // Step 1: Search using DSA linear/prefix search
        let processed = DsaSearchEngine.search(rawProducts, search);

        // Step 2: Filter by category and low-stock condition
        processed = DsaSearchEngine.filter(processed, {
            categoryId,
            status,
            onlyActive: req.query.includeInactive === 'true' ? false : true
        });

        // Step 3: Sort using DSA Merge Sort
        processed = DsaSearchEngine.mergeSort(processed, sortKey, sortDir);

        return res.json({
            success: true,
            count: processed.length,
            data: processed
        });
    } catch (error) {
        console.error("Fetch products error:", error);
        return res.status(500).json({ success: false, message: "Failed to load products." });
    }
});

// GET /api/products/:id - Single product details
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const products = await query(
            `SELECT p.product_id, p.name, p.category_id, c.category_name, 
                    p.selling_price, p.stock_quantity, p.reorder_level, p.is_active
             FROM product p
             JOIN category c ON p.category_id = c.category_id
             WHERE p.product_id = $1`,
            [req.params.id]
        );

        if (products.length === 0) {
            return res.status(404).json({ success: false, message: "Product not found. Please check the product ID or name." });
        }

        return res.json({ success: true, data: products[0] });
    } catch (error) {
        console.error("Fetch product by ID error:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve product details." });
    }
});

// POST /api/products - Create product (INVENTORY_STAFF & STORE_MANAGER)
router.post('/', authenticateToken, requireRole(['INVENTORY_STAFF', 'STORE_MANAGER']), async (req, res) => {
    try {
        const { product_id, name, category_id, selling_price, stock_quantity = 0, reorder_level = 0 } = req.body;

        // Validations
        if (!product_id || product_id.trim() === '') {
            return res.status(400).json({ success: false, message: "Product ID is required." });
        }
        if (!name || name.trim() === '') {
            return res.status(400).json({ success: false, message: "Product name cannot be empty." });
        }
        if (!category_id) {
            return res.status(400).json({ success: false, message: "Category must be selected." });
        }

        const price = Number(selling_price);
        if (isNaN(price) || price <= 0) {
            return res.status(400).json({ success: false, message: "Selling price must be a positive number greater than zero." });
        }

        const stock = Number(stock_quantity);
        if (isNaN(stock) || stock < 0) {
            return res.status(400).json({ success: false, message: "Stock quantity cannot be negative." });
        }

        const reorder = Number(reorder_level);
        if (isNaN(reorder) || reorder < 0) {
            return res.status(400).json({ success: false, message: "Reorder level cannot be negative." });
        }

        const cleanId = product_id.trim().toUpperCase();

        // Check duplicate product_id
        const existing = await query(`SELECT product_id FROM product WHERE product_id = $1`, [cleanId]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: "A product with this ID already exists." });
        }

        // Verify category exists
        const cats = await query(`SELECT category_id FROM category WHERE category_id = $1`, [category_id]);
        if (cats.length === 0) {
            return res.status(400).json({ success: false, message: "Selected category does not exist." });
        }

        await query(
            `INSERT INTO product (product_id, name, category_id, selling_price, stock_quantity, reorder_level, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, 1)`,
            [cleanId, name.trim(), category_id, price, stock, reorder]
        );

        return res.status(201).json({
            success: true,
            message: "Product created successfully.",
            data: {
                product_id: cleanId,
                name: name.trim(),
                category_id,
                selling_price: price,
                stock_quantity: stock,
                reorder_level: reorder
            }
        });
    } catch (error) {
        console.error("Create product error:", error);
        return res.status(500).json({ success: false, message: "Failed to create product." });
    }
});

// PUT /api/products/:id - Update product
router.put('/:id', authenticateToken, requireRole(['INVENTORY_STAFF', 'STORE_MANAGER']), async (req, res) => {
    try {
        const productId = req.params.id;
        const { name, category_id, selling_price, reorder_level } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).json({ success: false, message: "Product name cannot be empty." });
        }

        const price = Number(selling_price);
        if (isNaN(price) || price <= 0) {
            return res.status(400).json({ success: false, message: "Selling price must be greater than zero." });
        }

        const reorder = Number(reorder_level);
        if (isNaN(reorder) || reorder < 0) {
            return res.status(400).json({ success: false, message: "Reorder level cannot be negative." });
        }

        // Check existence
        const prods = await query(`SELECT product_id FROM product WHERE product_id = $1`, [productId]);
        if (prods.length === 0) {
            return res.status(404).json({ success: false, message: "Product not found. Please check the product ID or name." });
        }

        // Verify category exists
        if (!category_id) {
            return res.status(400).json({ success: false, message: "Category must be selected." });
        }
        const cats = await query(`SELECT category_id FROM category WHERE category_id = $1`, [category_id]);
        if (cats.length === 0) {
            return res.status(400).json({ success: false, message: "Selected category does not exist." });
        }

        await query(
            `UPDATE product SET name = $1, category_id = $2, selling_price = $3, reorder_level = $4
             WHERE product_id = $5`,
            [name.trim(), category_id, price, reorder, productId]
        );

        return res.json({ success: true, message: "Product updated successfully." });
    } catch (error) {
        console.error("Update product error:", error);
        return res.status(500).json({ success: false, message: "Failed to update product." });
    }
});

// PATCH /api/products/:id/deactivate - Deactivate or reactivate product (FR-02)
router.patch('/:id/deactivate', authenticateToken, requireRole(['INVENTORY_STAFF', 'STORE_MANAGER']), async (req, res) => {
    try {
        const productId = req.params.id;
        const prods = await query(`SELECT product_id, is_active FROM product WHERE product_id = $1`, [productId]);

        if (prods.length === 0) {
            return res.status(404).json({ success: false, message: "Product not found." });
        }

        const newStatus = prods[0].is_active === 1 ? 0 : 1;
        await query(`UPDATE product SET is_active = $1 WHERE product_id = $2`, [newStatus, productId]);

        return res.json({
            success: true,
            message: newStatus === 1 ? "Product reactivated successfully." : "Product deactivated successfully.",
            isActive: newStatus === 1
        });
    } catch (error) {
        console.error("Toggle deactivate error:", error);
        return res.status(500).json({ success: false, message: "Failed to update product status." });
    }
});

export default router;
