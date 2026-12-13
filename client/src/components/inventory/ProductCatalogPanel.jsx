import React from 'react';
import { Search, PlusCircle, Edit3, Power } from 'lucide-react';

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
  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
          <span style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }}>
            <Search size={16} />
          </span>
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: 38 }}
            placeholder="Filter by product name or code..."
            value={productSearch}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <select
          className="form-control"
          style={{ width: 'auto', minWidth: 160 }}
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
          ))}
        </select>

        <select
          className="form-control"
          style={{ width: 'auto', minWidth: 175 }}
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

        <button onClick={onAddProduct} className="btn btn-primary">
          <PlusCircle size={16} />
          <span>New Product</span>
        </button>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Product Name</th>
              <th>Category</th>
              <th>Selling Price</th>
              <th>Current Stock</th>
              <th>Reorder Level</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const isLow = Number(p.stock_quantity) <= Number(p.reorder_level);
              const isActive = p.is_active === 1;

              return (
                <tr key={p.product_id} style={{ opacity: isActive ? 1 : 0.6 }}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{p.product_id}</td>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td>{p.category_name}</td>
                  <td>₹{Number(p.selling_price).toFixed(2)}</td>
                  <td style={{ fontWeight: 600 }}>{p.stock_quantity}</td>
                  <td>{p.reorder_level}</td>
                  <td>
                    {!isActive ? (
                      <span className="badge" style={{ background: '#f1f5f9', color: '#64748b' }}>Deactivated</span>
                    ) : isLow ? (
                      <span className="badge badge-low-stock">Low Stock</span>
                    ) : (
                      <span className="badge badge-sufficient">In Stock</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => onEditProduct(p)}
                        className="btn btn-outline btn-sm"
                        title="Edit product details"
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => onToggleDeactivate(p.product_id)}
                        className="btn btn-outline btn-sm"
                        style={{ color: isActive ? '#dc2626' : '#059669' }}
                        title={isActive ? 'Deactivate product' : 'Reactivate product'}
                      >
                        <Power size={13} />
                        <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
