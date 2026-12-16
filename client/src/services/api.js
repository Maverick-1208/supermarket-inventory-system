const API_BASE = '/api';

function getAuthHeader() {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

async function request(url, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
        ...(options.headers || {})
    };

    const response = await fetch(`${API_BASE}${url}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || `Request failed with status ${response.status}`);
    }

    return data;
}

export const api = {

    login: (username, password) => request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
    }),
    getMe: () => request('/auth/me'),

    getProducts: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/products${query ? `?${query}` : ''}`);
    },
    getProduct: (id) => request(`/products/${id}`),
    createProduct: (productData) => request('/products', {
        method: 'POST',
        body: JSON.stringify(productData)
    }),
    updateProduct: (id, productData) => request(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(productData)
    }),
    toggleDeactivateProduct: (id) => request(`/products/${id}/deactivate`, {
        method: 'PATCH'
    }),

    getCategories: () => request('/categories'),
    createCategory: (category_name) => request('/categories', {
        method: 'POST',
        body: JSON.stringify({ category_name })
    }),
    updateCategory: (id, category_name) => request(`/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ category_name })
    }),
    deleteCategory: (id) => request(`/categories/${id}`, {
        method: 'DELETE'
    }),

    getPurchases: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/purchases${query ? `?${query}` : ''}`);
    },
    recordPurchase: (purchaseData) => request('/purchases', {
        method: 'POST',
        body: JSON.stringify(purchaseData)
    }),

    getSales: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/sales${query ? `?${query}` : ''}`);
    },
    recordSale: (saleData) => request('/sales', {
        method: 'POST',
        body: JSON.stringify(saleData)
    }),

    getInventory: () => request('/inventory'),
    getLowStock: () => request('/inventory/low-stock'),
    getOsTelemetry: () => request('/inventory/os-telemetry'),

    getSummary: () => request('/reports/summary'),
    getInventoryReport: () => request('/reports/inventory'),
    getLowStockReport: () => request('/reports/low-stock'),
    getPurchasesReport: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/reports/purchases${query ? `?${query}` : ''}`);
    },
    getSalesReport: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/reports/sales${query ? `?${query}` : ''}`);
    }
};
