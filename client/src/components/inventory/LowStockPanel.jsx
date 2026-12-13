import React from 'react';
import { CheckCircle, Truck } from 'lucide-react';

export default function LowStockPanel({ lowStockList, onRestock }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>
            Reorder Threshold Alerts
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
            Products at or below their minimum stock level. Click "Restock / Purchase" to record a new delivery.
          </p>
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Product ID</th>
              <th>Product Name</th>
              <th>Category</th>
              <th>Current Stock</th>
              <th>Reorder Level</th>
              <th>Deficit</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {lowStockList.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px', color: '#059669' }}>
                  <CheckCircle size={32} style={{ margin: '0 auto 8px', display: 'block' }} />
                  All products are currently above their reorder thresholds!
                </td>
              </tr>
            ) : (
              lowStockList.map((item) => (
                <tr key={item.product_id} style={{ background: item.current_stock === 0 ? '#fff5f5' : '#fffbeb' }}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{item.product_id}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td>{item.category_name}</td>
                  <td style={{ fontWeight: 700, color: item.current_stock === 0 ? '#dc2626' : '#d97706' }}>
                    {item.current_stock} units
                  </td>
                  <td>{item.reorder_level} units</td>
                  <td style={{ color: '#dc2626', fontWeight: 600 }}>
                    -{item.stock_deficit} units
                  </td>
                  <td>
                    {item.current_stock === 0 ? (
                      <span className="badge badge-out-of-stock">Out of Stock</span>
                    ) : (
                      <span className="badge badge-low-stock">Low Stock</span>
                    )}
                  </td>
                  <td>
                    <button
                      onClick={() => onRestock(item)}
                      className="btn btn-sm btn-primary"
                    >
                      <Truck size={13} />
                      <span>Restock / Purchase</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
