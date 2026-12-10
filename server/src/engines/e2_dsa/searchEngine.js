/**
 * ENGINE 2: DSA — Product Search and Reorder Engine
 * Assigned Student: Kanchana
 * 
 * Responsibilities:
 * - Algorithmic product searching (Product ID exact match, Prefix/Substring match on Name)
 * - Filtering products by category, availability, and low-stock condition
 * - Custom sorting algorithms (Merge Sort implementation for catalog sorting)
 * - Identifying low-stock products based on the reorder condition:
 *   Current Stock <= Reorder Level
 */

export class DsaSearchEngine {
    /**
     * Search products by keyword (matches product_id case-insensitively or name substring)
     * Time Complexity: O(N) where N is number of products in memory
     */
    static search(products, query) {
        if (!query || query.trim() === '') {
            return products;
        }

        const cleanQuery = query.trim().toLowerCase();
        const results = [];

        for (let i = 0; i < products.length; i++) {
            const p = products[i];
            const pId = (p.product_id || '').toLowerCase();
            const pName = (p.name || '').toLowerCase();

            // Product ID match or Name substring match
            if (pId === cleanQuery || pId.includes(cleanQuery) || pName.includes(cleanQuery)) {
                results.push(p);
            }
        }

        return results;
    }

    /**
     * Filter products by category and active status
     */
    static filter(products, { categoryId, status, onlyActive = true }) {
        let filtered = products;

        if (onlyActive) {
            filtered = filtered.filter(p => p.is_active === 1 || p.is_active === true);
        }

        if (categoryId && categoryId !== 'all') {
            const catIdNum = parseInt(categoryId);
            filtered = filtered.filter(p => p.category_id === catIdNum);
        }

        if (status === 'low_stock') {
            filtered = filtered.filter(p => Number(p.stock_quantity) <= Number(p.reorder_level));
        } else if (status === 'sufficient') {
            filtered = filtered.filter(p => Number(p.stock_quantity) > Number(p.reorder_level));
        }

        return filtered;
    }

    /**
     * Reorder Level Evaluation Algorithm
     * Evaluates the condition: current_stock <= reorder_level
     * Example:
     * Milk: Current stock = 8, Reorder level = 15. Since 8 <= 15 -> Low Stock.
     */
    static identifyLowStock(products) {
        const lowStockList = [];

        for (let i = 0; i < products.length; i++) {
            const product = products[i];
            const currentStock = Number(product.stock_quantity);
            const reorderThreshold = Number(product.reorder_level);

            // Reorder condition: stock_quantity <= reorder_level
            if (currentStock <= reorderThreshold) {
                lowStockList.push({
                    ...product,
                    current_stock: currentStock,
                    reorder_level: reorderThreshold,
                    stock_deficit: Math.max(0, reorderThreshold - currentStock),
                    status: currentStock === 0 ? 'Out of Stock' : 'Low Stock'
                });
            }
        }

        // Sort by priority: highest deficit and lowest current stock first
        return this.mergeSort(lowStockList, 'stock_quantity', 'asc');
    }

    /**
     * Merge Sort Algorithm for deterministic, stable sorting of product lists
     * Time Complexity: O(N log N)
     * Space Complexity: O(N)
     */
    static mergeSort(array, key = 'name', direction = 'asc') {
        if (!array || array.length <= 1) {
            return array || [];
        }

        const mid = Math.floor(array.length / 2);
        const left = this.mergeSort(array.slice(0, mid), key, direction);
        const right = this.mergeSort(array.slice(mid), key, direction);

        return this.merge(left, right, key, direction);
    }

    static merge(left, right, key, direction) {
        const result = [];
        let i = 0;
        let j = 0;

        while (i < left.length && j < right.length) {
            let valA = left[i][key];
            let valB = right[j][key];

            if (typeof valA === 'string') valA = valA.toLowerCase();
            if (typeof valB === 'string') valB = valB.toLowerCase();

            let comparison = 0;
            if (valA < valB) comparison = -1;
            else if (valA > valB) comparison = 1;

            if (direction === 'desc') {
                comparison = -comparison;
            }

            if (comparison <= 0) {
                result.push(left[i]);
                i++;
            } else {
                result.push(right[j]);
                j++;
            }
        }

        return result.concat(left.slice(i)).concat(right.slice(j));
    }
}
