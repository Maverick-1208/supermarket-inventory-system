export class DsaSearchEngine {
    static search(products, query) {
        const q = (query || '').trim().toLowerCase();
        if (!q) return products;
        return products.filter((p) =>
            (p.product_id || '').toLowerCase().includes(q) ||
            (p.name || '').toLowerCase().includes(q)
        );
    }

    static filter(products, { categoryId, status, onlyActive = true }) {
        return products.filter((p) => {
            if (onlyActive && p.is_active !== 1 && p.is_active !== true) return false;
            if (categoryId && categoryId !== 'all' && p.category_id !== parseInt(categoryId, 10)) return false;
            if (status === 'low_stock') return Number(p.stock_quantity) <= Number(p.reorder_level);
            if (status === 'sufficient') return Number(p.stock_quantity) > Number(p.reorder_level);
            return true;
        });
    }

    static identifyLowStock(products) {
        const list = products
            .filter((p) => Number(p.stock_quantity) <= Number(p.reorder_level))
            .map((p) => {
                const stock = Number(p.stock_quantity);
                const reorder = Number(p.reorder_level);
                return {
                    ...p,
                    current_stock: stock,
                    reorder_level: reorder,
                    stock_deficit: Math.max(0, reorder - stock),
                    status: stock === 0 ? 'Out of Stock' : 'Low Stock'
                };
            });
        return this.mergeSort(list, 'stock_quantity', 'asc');
    }

    static mergeSort(array, key = 'name', direction = 'asc') {
        if (!array || array.length <= 1) return array || [];
        return [...array].sort((a, b) => {
            let va = a[key];
            let vb = b[key];
            if (typeof va === 'string') va = va.toLowerCase();
            if (typeof vb === 'string') vb = vb.toLowerCase();
            if (va === vb) return 0;
            const cmp = va < vb ? -1 : 1;
            return direction === 'desc' ? -cmp : cmp;
        });
    }
}
