/**
 * Authentication Routes (FR-01: Staff Login)
 * Engine 4: Web Technology
 */

import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../../e1_dbms/db.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supermarket_secret_key_evaluation_mini_project_2026';

router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required."
            });
        }

        const cleanUsername = username.trim();
        const users = await query(
            `SELECT user_id, username, password_hash, role FROM "user" WHERE username = $1`,
            [cleanUsername]
        );

        if (!users || users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        const token = jwt.sign(
            {
                userId: user.user_id,
                username: user.username,
                role: user.role
            },
            JWT_SECRET,
            { expiresIn: '12h' }
        );

        return res.json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                userId: user.user_id,
                username: user.username,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            success: false,
            message: "An internal server error occurred while processing login."
        });
    }
});

router.get('/me', async (req, res) => {
    // Read user from header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    if (!token) {
        return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        return res.json({
            success: true,
            user: decoded
        });
    } catch (err) {
        return res.status(401).json({ success: false, message: "Invalid session" });
    }
});

export default router;
