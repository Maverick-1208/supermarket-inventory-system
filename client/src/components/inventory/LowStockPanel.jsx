import React, { useState, useMemo } from 'react';
import { AlertTriangle, Search, Truck, CheckCircle2 } from 'lucide-react';

export default function LowStockPanel({ lowStockList, onRestock }) {
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lowStockList;
    return lowStockList.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.product_id.toLowerCase().includes(q) ||
        (item.category_name && item.category_name.toLowerCase().includes(q))
    );
  }, [lowStockList, query]);

  return (
    <div>
      <div className="panel-header-row">
        <div>
          <h2 className="panel-title">Low-Stock Replenishment Alerts</h2>
          <p className="panel-subtitle">
            Products at or below their minimum reorder level. Click Restock to record an incoming supplier delivery.
          </p>
        </div>

        <div className="search-input-wrap" style={{ minWidth: '260px' }}>
          <Search size={15} className="search-input-icon" />
          <input
            type="text"
            className="form-input search-input-padded"
            placeholder="Filter alerts by name, ID, or category..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="empty-state-box">
          <CheckCircle2 size={28} style={{ color: 'var(--success-text)' }} />
          <p>
            {lowStockList.length === 0
              ? 'All active products are currently above their reorder levels.'
              : 'No low-stock items match your search filter.'}
          </p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Stock vs. Reorder Level</th>
                <th>Deficit</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const stock = Number(item.current_stock ?? item.stock_quantity ?? 0);
                const reorder = Math.max(Number(item.reorder_level || 1), 1);
                const ratio = Math.min(100, Math.round((stock / reorder) * 100));
                const isCritical = stock === 0 || stock <= Math.floor(reorder * 0.4);

                return (
                  <tr key={item.product_id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.name}</div>
                      <div className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {item.product_id}
                      </div>
                    </td>
                    <td>{item.category_name || 'Uncategorized'}</td>
                    <td style={{ minWidth: '180px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                        <span className="tabular-nums" style={{ fontWeight: 600 }}>
                          {stock} units
                        </span>
                        <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          Min: {reorder}
                        </span>
                      </div>
                      <div className="stock-meter-track">
                        <div
                          className={`stock-meter-fill ${isCritical ? 'critical' : 'low'}`}
                          style={{ width: `${Math.max(ratio, stock > 0 ? 8 : 0)}%` }}
                        />
                      </div>
                    </td>
                    <td className="tabular-nums" style={{ color: 'var(--danger-text)', fontWeight: 600 }}>
                      -{item.stock_deficit} units
                    </td>
                    <td>
                      <span className={`badge ${isCritical ? 'badge-danger' : 'badge-warning'}`}>
                        <AlertTriangle size={12} />
                        {stock === 0 ? 'OUT OF STOCK' : 'LOW STOCK'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => onRestock(item)}
                      >
                        <Truck size={14} />
                        Restock
                      </button>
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
