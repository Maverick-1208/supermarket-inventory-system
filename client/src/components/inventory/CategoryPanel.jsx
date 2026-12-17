import React from 'react';
import { FolderTree, Plus, Edit3, Trash2 } from 'lucide-react';

export default function CategoryPanel({ categories, onAddCategory, onRenameCategory, onDeleteCategory }) {
  const totalProducts = categories.reduce((sum, c) => sum + Number(c.product_count || 0), 0);

  return (
    <div>
      <div className="panel-header-row">
        <div>
          <h2 className="panel-title">Product Categories</h2>
          <p className="panel-subtitle">{categories.length} categories, {totalProducts} products</p>
        </div>
        <button className="btn btn-primary" onClick={onAddCategory}>
          <Plus size={16} /> Add Category
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="empty-state-box">
          <FolderTree size={26} />
          <p>No categories found.</p>
        </div>
      ) : (
        <div className="category-grid">
          {categories.map((c) => {
            const count = Number(c.product_count || 0);
            return (
              <div key={c.category_id} className="category-card">
                <div className="category-card-top">
                  <div className="category-icon-badge"><FolderTree size={17} /></div>
                  <span className="badge badge-info tabular-nums">{count} items</span>
                </div>
                <div>
                  <h3 className="category-card-name">{c.category_name}</h3>
                  <p className="category-card-meta">ID #{c.category_id}</p>
                </div>
                <div className="category-card-actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => onRenameCategory(c)}>
                    <Edit3 size={13} /> Rename
                  </button>
                  <button
                    className="btn btn-secondary btn-sm btn-danger-outline"
                    onClick={() => onDeleteCategory(c)}
                    disabled={count > 0}
                    title={count > 0 ? 'Remove linked products first' : 'Delete category'}
                  >
                    <Trash2 size={13} /> Delete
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
