import React from 'react';
import { FolderTree, Plus, Edit3, Trash2, Package } from 'lucide-react';

export default function CategoryPanel({
  categories,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory
}) {
  const totalLinkedProducts = categories.reduce(
    (sum, c) => sum + Number(c.product_count || 0),
    0
  );

  return (
    <div>
      <div className="panel-header-row">
        <div>
          <h2 className="panel-title">Product Categories</h2>
          <p className="panel-subtitle">
            {categories.length} categories organizing {totalLinkedProducts} active supermarket items.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onAddCategory}>
          <Plus size={16} />
          Add Category
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="empty-state-box">
          <FolderTree size={28} />
          <p>No product categories created yet. Add your first category to organize products.</p>
        </div>
      ) : (
        <div className="category-grid">
          {categories.map((c) => {
            const count = Number(c.product_count || 0);
            return (
              <div key={c.category_id} className="category-card">
                <div className="category-card-top">
                  <div className="category-icon-badge">
                    <FolderTree size={18} />
                  </div>
                  <span className="badge badge-info tabular-nums">
                    <Package size={12} />
                    {count} {count === 1 ? 'product' : 'products'}
                  </span>
                </div>

                <div className="category-card-body">
                  <h3 className="category-card-name">{c.category_name}</h3>
                  <p className="category-card-meta">
                    Category ID: <span className="font-mono">#{c.category_id}</span>
                  </p>
                </div>

                <div className="category-card-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onRenameCategory(c)}
                  >
                    <Edit3 size={13} />
                    Rename
                  </button>
                  <button
                    className="btn btn-secondary btn-sm btn-danger-outline"
                    onClick={() => onDeleteCategory(c)}
                    disabled={count > 0}
                    title={
                      count > 0
                        ? 'Cannot delete a category that still has linked products'
                        : 'Delete empty category'
                    }
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
