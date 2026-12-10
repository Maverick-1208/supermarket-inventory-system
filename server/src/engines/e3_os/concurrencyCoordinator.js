/**
 * ENGINE 3: OS — Concurrency and Process Coordination Engine
 * Assigned Student: Akshit
 * 
 * Responsibilities:
 * - Coordinating concurrent stock-changing requests (Purchases & Sales)
 * - Critical section management and Mutual Exclusion (Mutex locks)
 * - Race-condition prevention (e.g. Cashier A requests 7, Cashier B requests 5 for stock 10)
 * - Safe transaction ordering: requests on the same product wait for preceding update to commit
 * - Detailed telemetry for university evaluators to observe concurrency coordination
 */

class AsyncLock {
    constructor() {
        this.locked = false;
        this.waitingQueue = [];
    }

    async acquire() {
        if (!this.locked) {
            this.locked = true;
            return;
        }

        return new Promise((resolve) => {
            this.waitingQueue.push(resolve);
        });
    }

    release() {
        if (this.waitingQueue.length > 0) {
            const nextInQueue = this.waitingQueue.shift();
            nextInQueue();
        } else {
            this.locked = false;
        }
    }
}

export class ConcurrencyCoordinator {
    static productLocks = new Map();
    static globalLock = new AsyncLock();
    static coordinationLog = [];

    /**
     * Get or create a dedicated lock for a specific product ID
     */
    static getLock(productId) {
        if (!this.productLocks.has(productId)) {
            this.productLocks.set(productId, new AsyncLock());
        }
        return this.productLocks.get(productId);
    }

    /**
     * Log concurrency event for academic demonstration
     */
    static logEvent(type, details) {
        const entry = {
            timestamp: new Date().toISOString(),
            type,
            details
        };
        this.coordinationLog.unshift(entry);
        if (this.coordinationLog.length > 50) {
            this.coordinationLog.pop();
        }
    }

    /**
     * Coordinate execution of a stock-changing critical section.
     * Takes an array of product IDs involved in the transaction.
     * Locks are acquired in lexicographical order to prevent deadlocks.
     */
    static async executeInCriticalSection(productIds, taskName, criticalOperation) {
        // Normalize and sort product IDs to prevent deadlock between intersecting bills
        const uniqueSortedIds = [...new Set(productIds)].sort();
        const startTime = Date.now();

        this.logEvent('LOCK_REQUESTED', {
            task: taskName,
            products: uniqueSortedIds,
            waitingQueueLengths: uniqueSortedIds.map(id => ({
                id,
                queued: (this.productLocks.get(id)?.waitingQueue?.length || 0)
            }))
        });

        // Acquire mutual exclusion locks sequentially
        for (const pId of uniqueSortedIds) {
            const lock = this.getLock(pId);
            await lock.acquire();
        }

        const waitDurationMs = Date.now() - startTime;
        this.logEvent('CRITICAL_SECTION_ENTERED', {
            task: taskName,
            products: uniqueSortedIds,
            waitDurationMs
        });

        try {
            // Execute the atomic DBMS operation inside the mutually exclusive critical section
            const result = await criticalOperation();
            
            this.logEvent('CRITICAL_SECTION_SUCCESS', {
                task: taskName,
                products: uniqueSortedIds,
                executionDurationMs: Date.now() - startTime - waitDurationMs
            });

            return result;
        } catch (error) {
            this.logEvent('CRITICAL_SECTION_REJECTED', {
                task: taskName,
                products: uniqueSortedIds,
                error: error.message
            });
            throw error;
        } finally {
            // Release locks in reverse order
            for (let i = uniqueSortedIds.length - 1; i >= 0; i--) {
                const pId = uniqueSortedIds[i];
                const lock = this.getLock(pId);
                lock.release();
            }

            this.logEvent('LOCKS_RELEASED', {
                task: taskName,
                products: uniqueSortedIds
            });
        }
    }

    /**
     * Expose coordination telemetry for the web dashboard (Naina / E4)
     */
    static getTelemetry() {
        const activeLocks = [];
        for (const [id, lock] of this.productLocks.entries()) {
            if (lock.locked || lock.waitingQueue.length > 0) {
                activeLocks.push({
                    productId: id,
                    isLocked: lock.locked,
                    queueLength: lock.waitingQueue.length
                });
            }
        }

        return {
            totalMonitoredProducts: this.productLocks.size,
            activeLocks,
            recentEvents: this.coordinationLog.slice(0, 15)
        };
    }
}
