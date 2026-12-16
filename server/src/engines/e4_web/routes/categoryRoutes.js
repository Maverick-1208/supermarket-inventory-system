import express from 'express';
import { query } from '../../e1_dbms/db.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
    try {
        const categories = await query(
            `SELECT c.category_id, c.category_name, COUNT(p.product_id) AS product_count
             FROM category c
             LEFT JOIN product p ON c.category_id = p.category_id AND p.is_active = 1
             GROUP BY c.category_id, c.category_name
             ORDER BY c.category_name ASC`
        );
        return res.json({ success: true, data: categories });
    } catch (error) {
        console.error("Fetch categories error:", error);
        return res.status(500).json({ success: false, message: "Failed to load categories." });
    }
});

router.post('/', authenticateToken, requireRole(['INVENTORY_STAFF', 'STORE_MANAGER']), async (req, res) => {
    try {
        const { category_name } = req.body;
        if (!category_name || category_name.trim() === '') {
            return res.status(400).json({ success: false, message: "Category name cannot be empty." });
        }

        const trimmed = category_name.trim();

        const existing = await query(`SELECT category_id FROM category WHERE LOWER(category_name) = LOWER($1)`, [trimmed]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: "A category with this name already exists." });
        }

        const result = await query(`INSERT INTO category (category_name) VALUES ($1) RETURNING category_id`, [trimmed]);
        return res.status(201).json({
            success: true,
            message: "Category added successfully.",
            data: { category_id: result[0].category_id, category_name: trimmed }
        });
    } catch (error) {
        console.error("Add category error:", error);
        return res.status(500).json({ success: false, message: "Failed to create category." });
    }
});

router.put('/:id', authenticateToken, requireRole(['INVENTORY_STAFF', 'STORE_MANAGER']), async (req, res) => {
    try {
        const categoryId = parseInt(req.params.id);
        const { category_name } = req.body;

        if (isNaN(categoryId)) {
            return res.status(400).json({ success: false, message: "Invalid category ID." });
        }

        if (!category_name || category_name.trim() === '') {
            return res.status(400).json({ success: false, message: "Category name cannot be empty." });
        }

        const existingCategory = await query(`SELECT category_id FROM category WHERE category_id = $1`, [categoryId]);
        if (existingCategory.length === 0) {
            return res.status(404).json({ success: false, message: "Category not found." });
        }

        const trimmed = category_name.trim();

        const existing = await query(
            `SELECT category_id FROM category WHERE LOWER(category_name) = LOWER($1) AND category_id != $2`,
            [trimmed, categoryId]
        );
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: "Another category already exists with this name." });
        }

        await query(`UPDATE category SET category_name = $1 WHERE category_id = $2`, [trimmed, categoryId]);
        return res.json({ success: true, message: "Category updated successfully." });
    } catch (error) {
        console.error("Update category error:", error);
        return res.status(500).json({ success: false, message: "Failed to update category." });
    }
});

router.delete('/:id', authenticateToken, requireRole(['INVENTORY_STAFF', 'STORE_MANAGER']), async (req, res) => {
    try {
        const categoryId = parseInt(req.params.id);
        if (isNaN(categoryId)) {
            return res.status(400).json({ success: false, message: "Invalid category ID." });
        }

        const existingCategory = await query(`SELECT category_id, category_name FROM category WHERE category_id = $1`, [categoryId]);
        if (existingCategory.length === 0) {
            return res.status(404).json({ success: false, message: "Category not found." });
        }

        const linkedProducts = await query(
            `SELECT COUNT(*) AS count FROM product WHERE category_id = $1`,
            [categoryId]
        );

        if (linkedProducts[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete category "${existingCategory[0].category_name}" because it is linked to ${linkedProducts[0].count} existing product(s).`
            });
        }

        await query(`DELETE FROM category WHERE category_id = $1`, [categoryId]);
        return res.json({ success: true, message: `Category "${existingCategory[0].category_name}" deleted successfully.` });
    } catch (error) {
        console.error("Delete category error:", error);
        return res.status(500).json({ success: false, message: "Failed to delete category." });
    }
});

export default router;
