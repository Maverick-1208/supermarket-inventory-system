/**
 * ENGINE 1: DBMS — Data and Transaction Engine
 * Assigned Student: Niket
 * 
 * Responsibilities:
 * - PostgreSQL connection pool management
 * - Transaction execution and rollbacks
 * - Maintaining data integrity and constraints
 * - Serving as the single source of truth for stock quantities
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool, types } = pg;

// Return PostgreSQL NUMERIC/DECIMAL (OID 1700) and INT8/BIGINT (OID 20) as JS Numbers
types.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));
types.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10)));

const poolConfig = process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
        max: 15
    }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'supermarket_db',
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
        max: 15
    };

const pool = new Pool(poolConfig);

// Helper for single query execution using pool
export async function query(sql, params = []) {
    const result = await pool.query(sql, params);
    return result.rows;
}

// Helper to acquire a dedicated client for atomic multi-statement transactions
export async function getConnection() {
    return await pool.connect();
}

export default pool;
