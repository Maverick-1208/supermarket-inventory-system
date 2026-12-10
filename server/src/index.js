/**
 * Supermarket Inventory and Replenishment Management System
 * Backend Server Entry Point
 * 
 * Engine Mapping:
 * - E1: DBMS Engine (Niket) -> Database connection, schema & transactions
 * - E2: DSA Engine (Kanchana) -> Product search, filter, merge-sort & reorder check
 * - E3: OS Engine (Akshit) -> Critical sections, mutex locks & race condition prevention
 * - E4: Web Technology (Naina) -> Express REST API, auth middleware & presentation endpoints
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './engines/e4_web/routes/authRoutes.js';
import productRoutes from './engines/e4_web/routes/productRoutes.js';
import categoryRoutes from './engines/e4_web/routes/categoryRoutes.js';
import purchaseRoutes from './engines/e4_web/routes/purchaseRoutes.js';
import saleRoutes from './engines/e4_web/routes/saleRoutes.js';
import inventoryRoutes from './engines/e4_web/routes/inventoryRoutes.js';
import reportRoutes from './engines/e4_web/routes/reportRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/reports', reportRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'UP',
        system: 'Supermarket Inventory and Replenishment Management System',
        engines: {
            E1: 'DBMS — Data and Transaction Engine (Niket)',
            E2: 'DSA — Product Search and Reorder Engine (Kanchana)',
            E3: 'OS — Concurrency and Process Coordination Engine (Akshit)',
            E4: 'Web Technology — Staff Interaction Engine (Naina)'
        },
        timestamp: new Date().toISOString()
    });
});

// Central 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central Error Handler
app.use((err, req, res, next) => {
    console.error("Unhandled server error:", err);
    res.status(500).json({
        success: false,
        message: err.message || "An unexpected server error occurred."
    });
});

app.listen(PORT, () => {
    console.log(`================================================================`);
    console.log(`Supermarket Inventory and Replenishment Management System Server`);
    console.log(`Listening on http://localhost:${PORT}`);
    console.log(`Presentation Layer (E4): Express.js REST API`);
    console.log(`Application Layer (E2 & E3): DSA Algorithms & OS Mutex Locking`);
    console.log(`Data Layer (E1): PostgreSQL (5 core tables)`);
    console.log(`================================================================`);
});
