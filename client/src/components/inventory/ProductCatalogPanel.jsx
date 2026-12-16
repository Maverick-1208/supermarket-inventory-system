import React from 'react';
import { Search, PlusCircle, Edit3, Power, Package } from 'lucide-react';

export default function ProductCatalogPanel({
  products,
  categories,
  productSearch,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  sortOption,
  onSortChange,
  onAddProduct,
  onEditProduct,
  onToggleDeactivate
}) {
  const activeCount = products.filter((p) => p.is_active === 1).length;
  const lowStockCount = products.filter(
    (p) => p.is_active === 1 && Number(p.stock_quantity) <= Number(p.reorder_level)
  ).length;

  return (
    <div>
      <div className="panel-header-row" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="panel-title">Product Catalog</h2>
          <p className="panel-subtitle tabular-nums">
            Showing {products.length} {products.length === 1 ? 'product' : 'products'} ({activeCount} active,{' '}
            {lowStockCount} low stock)
          </p>
        </div>

        <button onClick={onAddProduct} className="btn btn-primary">
          <PlusCircle size={16} />
          <span>New Product</span>
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <div className="search-input-wrap" style={{ flex: '1 1 240px' }}>
          <Search size={15} className="search-input-icon" />
          <input
            type="text"
            className="form-control search-input-padded"
            placeholder="Search by product name or code..."
            value={productSearch}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <select
          className="form-control"
          style={{ width: 'auto', minWidth: 165 }}
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.category_id} value={c.category_id}>
              {c.category_name}
            </option>
          ))}
        </select>

        <select
          className="form-control"
          style={{ width: 'auto', minWidth: 185 }}
          value={sortOption}
          onChange={(e) => onSortChange(e.target.value)}
          title="Sort product catalog"
        >
          <option value="name:asc">Sort: Name (A–Z)</option>
          <option value="name:desc">Sort: Name (Z–A)</option>
          <option value="stock_quantity:asc">Sort: Stock (Low to High)</option>
          <option value="stock_quantity:desc">Sort: Stock (High to Low)</option>
          <option value="selling_price:asc">Sort: Price (Low to High)</option>
          <option value="selling_price:desc">Sort: Price (High to Low)</option>
        </select>
      </div>

      {products.length === 0 ? (
        <div className="empty-state-box">
          <Package size={28} />
          <p>No products match the current search or category filter.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Selling Price</th>
                <th>Stock Level</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const stock = Number(p.stock_quantity || 0);
                const reorder = Math.max(Number(p.reorder_level || 1), 1);
                const isLow = stock <= Number(p.reorder_level || 0);
                const isActive = p.is_active === 1;
                const fillPct = Math.min(100, Math.round((stock / (reorder * 2)) * 100));
                const meterClass = stock === 0 ? 'critical' : isLow ? 'low' : 'healthy';

                return (
                  <tr key={p.product_id} style={{ opacity: isActive ? 1 : 0.6 }}>
                    <td className="font-mono" style={{ fontWeight: 600 }}>
                      {p.product_id}
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{p.name}</td>
                    <td>{p.category_name || 'Uncategorized'}</td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>
                      ₹{Number(p.selling_price).toFixed(2)}
                    </td>
                    <td style={{ minWidth: 170 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                        <span className="tabular-nums" style={{ fontWeight: 600 }}>
                          {stock} units
                        </span>
                        <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          Min: {p.reorder_level}
                        </span>
                      </div>
                      <div className="stock-meter-track">
                        <div
                          className={`stock-meter-fill ${meterClass}`}
                          style={{ width: `${Math.max(fillPct, stock > 0 ? 8 : 0)}%` }}
                        />
                      </div>
                    </td>
                    <td>
                      {!isActive ? (
                        <span className="badge badge-neutral">INACTIVE</span>
                      ) : isLow ? (
                        <span className="badge badge-warning">LOW STOCK</span>
                      ) : (
                        <span className="badge badge-success">IN STOCK</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          onClick={() => onEditProduct(p)}
                          className="btn btn-secondary btn-sm"
                          title="Edit product details"
                        >
                          <Edit3 size={13} />
                          Edit
                        </button>
                        <button
                          onClick={() => onToggleDeactivate(p)}
                          className={`btn btn-secondary btn-sm ${isActive ? 'btn-danger-outline' : ''}`}
                          title={isActive ? 'Deactivate product' : 'Reactivate product'}
                        >
                          <Power size={13} />
                          {isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
