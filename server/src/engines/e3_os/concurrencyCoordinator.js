const queues = new Map();

function lockOne(productId, fn) {
    const prev = queues.get(productId) || Promise.resolve();
    const next = prev.then(fn, fn);
    const tail = next.catch(() => {});
    queues.set(productId, tail);
    tail.then(() => {
        if (queues.get(productId) === tail) queues.delete(productId);
    });
    return next;
}

export class ConcurrencyCoordinator {
    static async executeInCriticalSection(productIds, _taskName, criticalOperation) {
        const ids = [...new Set(productIds)].sort();
        let run = criticalOperation;
        for (let i = ids.length - 1; i >= 0; i--) {
            const id = ids[i];
            const inner = run;
            run = () => lockOne(id, inner);
        }
        return run();
    }

    static getTelemetry() {
        return {
            totalMonitoredProducts: queues.size,
            activeLocks: [...queues.keys()].map((id) => ({ productId: id, isLocked: true, queueLength: 0 })),
            recentEvents: []
        };
    }
}
