import React from 'react';
import { PlusCircle, Edit3, Trash2 } from 'lucide-react';

export default function CategoryPanel({ categories, onAddCategory, onRenameCategory, onDeleteCategory }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>
            Supermarket Product Categories
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
            Organize supermarket inventory into standardized classification groups.
          </p>
        </div>

        <button onClick={onAddCategory} className="btn btn-primary btn-sm">
          <PlusCircle size={15} />
          <span>Add Category</span>
        </button>
      </div>

      <div className="table-container" style={{ maxWidth: 850 }}>
        <table>
          <thead>
            <tr>
              <th>Category ID</th>
              <th>Category Name</th>
              <th>Active Products Count</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.category_id}>
                <td style={{ fontFamily: 'monospace' }}>#{c.category_id}</td>
                <td style={{ fontWeight: 600 }}>{c.category_name}</td>
                <td>
                  <span className="badge badge-inventory">{c.product_count || 0} products</span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => onRenameCategory(c)} className="btn btn-outline btn-sm">
                      <Edit3 size={13} />
                      <span>Rename</span>
                    </button>

                    <button
                      onClick={() => onDeleteCategory(c)}
                      className="btn btn-outline btn-sm"
                      style={{ color: '#dc2626', borderColor: '#fecaca' }}
                      title="Delete category (blocked if linked to products)"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
