import React from 'react';
import { Receipt, Printer, Clock, X } from 'lucide-react';

export function ReceiptModal({ bill, cashierUsername, onClose }) {
  if (!bill) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: 460 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Receipt size={20} color="#059669" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Supermarket Cash Receipt</h3>
          </div>
          <button onClick={onClose} className="btn btn-outline btn-sm" aria-label="Close"><X size={15} /></button>
        </div>

        <div className="modal-body">
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>FreshMart</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Store Checkout Receipt</div>
            <div style={{ display: 'inline-block', background: '#f1f5f9', padding: '5px 12px', borderRadius: 6, fontWeight: 700, margin: '8px 0', color: '#065f46' }}>
              Reference: {bill.billReference}
            </div>
            <p style={{ fontSize: '0.75rem', color: '#64748b' }}>Cashier: {cashierUsername}</p>
          </div>

          <div style={{ borderTop: '1px dashed #cbd5e1', borderBottom: '1px dashed #cbd5e1', padding: '10px 0' }}>
            <table style={{ width: '100%', fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '4px 0' }}>Item</th>
                  <th style={{ textAlign: 'center', padding: '4px 0' }}>Qty</th>
                  <th style={{ textAlign: 'right', padding: '4px 0' }}>Rate</th>
                  <th style={{ textAlign: 'right', padding: '4px 0' }}>Amt</th>
                </tr>
              </thead>
              <tbody>
                {bill.items.map((i, idx) => (
                  <tr key={idx}>
                    <td style={{ padding: '4px 0' }}>{i.productName}</td>
                    <td style={{ textAlign: 'center', padding: '4px 0' }}>{i.quantitySold}</td>
                    <td style={{ textAlign: 'right', padding: '4px 0' }}>₹{i.sellingPrice.toFixed(2)}</td>
                    <td style={{ textAlign: 'right', padding: '4px 0' }}>₹{i.lineTotal.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ padding: '12px 0', textAlign: 'right' }}>
            <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>NET TOTAL: ₹{bill.totalBillAmount.toFixed(2)}</div>
            <div style={{ fontSize: '0.75rem', color: '#059669', marginTop: 4 }}>Payment &amp; inventory updated</div>
          </div>

          <div style={{ textAlign: 'center', marginTop: 10, fontSize: '0.75rem', color: '#64748b' }}>
            Thank you for shopping with us!
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={() => window.print()} className="btn btn-outline btn-sm">
            <Printer size={15} />
            <span>Print Bill</span>
          </button>
          <button onClick={onClose} className="btn btn-primary btn-sm">
            Close &amp; Next Customer
          </button>
        </div>
      </div>
    </div>
  );
}

export function RecentShiftSales({ sales }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Clock size={18} color="#64748b" />
        <span>Recent Sales Log (Shift Activity)</span>
      </h3>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Bill Reference</th>
              <th>Product</th>
              <th>Qty Sold</th>
              <th>Unit Price</th>
              <th>Total</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.sale_id}>
                <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>{s.bill_reference}</td>
                <td>{s.product_name}</td>
                <td>{s.quantity_sold}</td>
                <td>₹{Number(s.selling_price).toFixed(2)}</td>
                <td style={{ fontWeight: 600 }}>₹{Number(s.line_total).toFixed(2)}</td>
                <td style={{ fontSize: '0.75rem', color: '#64748b' }}>{new Date(s.sale_date).toLocaleTimeString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
