import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import purchaseRoutes from './routes/purchaseRoutes.js';
import saleRoutes from './routes/saleRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import reportRoutes from './routes/reportRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
    res.json({
        status: 'UP',
        system: 'FreshMart Inventory and Replenishment API',
        timestamp: new Date().toISOString()
    });
});

app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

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
