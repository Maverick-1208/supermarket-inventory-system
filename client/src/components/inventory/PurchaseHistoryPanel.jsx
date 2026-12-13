import React from 'react';
import { Truck } from 'lucide-react';

export default function PurchaseHistoryPanel({ purchases, onRecordNew }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>
            Received Shipments Log (Stock-In Transactions)
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
            All recorded supplier deliveries. Stock quantities are updated automatically upon entry.
          </p>
        </div>

        <button onClick={onRecordNew} className="btn btn-primary btn-sm">
          <Truck size={15} />
          <span>Record New Purchase</span>
        </button>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Purchase ID</th>
              <th>Product</th>
              <th>Qty Received</th>
              <th>Unit Cost</th>
              <th>Total Cost</th>
              <th>Supplier</th>
              <th>Date Received</th>
              <th>Recorded By</th>
            </tr>
          </thead>
          <tbody>
            {purchases.map((p) => (
              <tr key={p.purchase_id}>
                <td style={{ fontFamily: 'monospace' }}>#{p.purchase_id}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{p.product_name}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{p.product_id}</div>
                </td>
                <td style={{ fontWeight: 600, color: '#059669' }}>+{p.quantity_received} units</td>
                <td>₹{Number(p.unit_cost).toFixed(2)}</td>
                <td style={{ fontWeight: 600 }}>₹{Number(p.total_cost).toFixed(2)}</td>
                <td>{p.supplier_name}</td>
                <td style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  {new Date(p.purchase_date).toLocaleDateString()}
                </td>
                <td>
                  <span className="badge badge-inventory">{p.recorded_by_user}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
