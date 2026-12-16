import React from 'react';
import { Download, Search, Calendar, CheckCircle } from 'lucide-react';

export default function ManagerReports({
  activeTab,
  reportData,
  filteredRows,
  reportMeta,
  reportSearch,
  onSearchChange,
  salesDates,
  onSalesDatesChange,
  onFilterSales,
  purchaseDates,
  onPurchaseDatesChange,
  onFilterPurchases
}) {
  if (activeTab === 'inventory-report') {
    return (
      <div className="card">
        <div className="panel-header-row">
          <div>
            <h3 className="panel-title">All Active Products ({filteredRows.length})</h3>
            <p className="panel-subtitle">Real-time stock quantities and valuation across all categories.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="search-input-wrap no-print" style={{ minWidth: 220 }}>
              <Search size={15} className="search-input-icon" />
              <input
                type="text"
                className="form-control search-input-padded"
                placeholder="Filter by product or category..."
                value={reportSearch}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
            <button onClick={() => window.print()} className="btn btn-outline btn-sm no-print">
              <Download size={14} />
              <span>Export / Print</span>
            </button>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Product Code</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Unit Price</th>
                <th>Stock Quantity</th>
                <th>Stock Valuation</th>
                <th>Reorder Level</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((item) => (
                <tr key={item.product_id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{item.product_id}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td>{item.category_name}</td>
                  <td>₹{Number(item.selling_price).toFixed(2)}</td>
                  <td style={{ fontWeight: 700 }}>{item.stock_quantity} units</td>
                  <td style={{ fontWeight: 600, color: '#2563eb' }}>₹{Number(item.inventory_valuation).toFixed(2)}</td>
                  <td>{item.reorder_level}</td>
                  <td>
                    {item.stock_status === 'OUT_OF_STOCK' ? (
                      <span className="badge badge-out-of-stock">Out of Stock</span>
                    ) : item.stock_status === 'LOW_STOCK' ? (
                      <span className="badge badge-low-stock">Low Stock</span>
                    ) : (
                      <span className="badge badge-sufficient">Sufficient</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (activeTab === 'low-stock-report') {
    return (
      <div className="card">
        <div className="panel-header-row">
          <div>
            <h3 className="panel-title">Items Needing Replenishment ({filteredRows.length})</h3>
            <p className="panel-subtitle">Products currently at or below their minimum stock threshold.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="search-input-wrap no-print" style={{ minWidth: 220 }}>
              <Search size={15} className="search-input-icon" />
              <input
                type="text"
                className="form-control search-input-padded"
                placeholder="Filter alerts by product or category..."
                value={reportSearch}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
            <button onClick={() => window.print()} className="btn btn-outline btn-sm no-print">
              <Download size={14} />
              <span>Export / Print</span>
            </button>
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
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#059669' }}>
                    <CheckCircle size={28} style={{ margin: '0 auto 8px', display: 'block' }} />
                    {reportData.length === 0
                      ? 'All active products are currently above their reorder levels.'
                      : 'No low-stock items match your search filter.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map((item) => (
                  <tr key={item.product_id} style={{ background: item.current_stock === 0 ? '#fff5f5' : '#fffbeb' }}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{item.product_id}</td>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td>{item.category_name}</td>
                    <td style={{ fontWeight: 700, color: item.current_stock === 0 ? '#dc2626' : '#d97706' }}>
                      {item.current_stock} units
                    </td>
                    <td>{item.reorder_level} units</td>
                    <td style={{ color: '#dc2626', fontWeight: 600 }}>-{item.stock_deficit} units</td>
                    <td>
                      {item.current_stock === 0 ? (
                        <span className="badge badge-out-of-stock">Out of Stock</span>
                      ) : (
                        <span className="badge badge-low-stock">Low Stock</span>
                      )}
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

  if (activeTab === 'sales-report') {
    return (
      <div className="card">
        <div className="panel-header-row">
          <div>
            <h3 className="panel-title">Sales History</h3>
            <p className="panel-subtitle">
              Total Recorded Revenue: <strong style={{ color: '#059669' }}>₹{(reportMeta.totalRevenue || 0).toFixed(2)}</strong> ({reportData.length} lines)
            </p>
          </div>
          <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Calendar size={15} color="#64748b" />
            <input
              type="date"
              className="form-control"
              style={{ width: 'auto', padding: '5px 10px' }}
              value={salesDates.startDate}
              onChange={(e) => onSalesDatesChange({ ...salesDates, startDate: e.target.value })}
            />
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>to</span>
            <input
              type="date"
              className="form-control"
              style={{ width: 'auto', padding: '5px 10px' }}
              value={salesDates.endDate}
              onChange={(e) => onSalesDatesChange({ ...salesDates, endDate: e.target.value })}
            />
            <button onClick={() => onFilterSales(salesDates)} className="btn btn-primary btn-sm">Filter</button>
            {(salesDates.startDate || salesDates.endDate) && (
              <button
                onClick={() => {
                  const cleared = { startDate: '', endDate: '' };
                  onSalesDatesChange(cleared);
                  onFilterSales(cleared);
                }}
                className="btn btn-outline btn-sm"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Bill Reference</th>
                <th>Product</th>
                <th>Category</th>
                <th>Qty Sold</th>
                <th>Selling Price</th>
                <th>Line Total</th>
                <th>Cashier</th>
                <th>Date / Time</th>
              </tr>
            </thead>
            <tbody>
              {reportData.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                    No sales records found for the selected filter.
                  </td>
                </tr>
              ) : (
                reportData.map((item) => (
                  <tr key={item.sale_id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{item.bill_reference}</td>
                    <td style={{ fontWeight: 600 }}>{item.product_name}</td>
                    <td>{item.category_name}</td>
                    <td>{item.quantity_sold}</td>
                    <td>₹{Number(item.selling_price).toFixed(2)}</td>
                    <td style={{ fontWeight: 600, color: '#059669' }}>₹{Number(item.line_total).toFixed(2)}</td>
                    <td>{item.cashier_name}</td>
                    <td style={{ fontSize: '0.78rem', color: '#64748b' }}>{new Date(item.sale_date).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="panel-header-row">
        <div>
          <h3 className="panel-title">Purchase History</h3>
          <p className="panel-subtitle">
            Total Inward Outlay: <strong style={{ color: '#2563eb' }}>₹{(reportMeta.totalExpense || 0).toFixed(2)}</strong> ({reportData.length} records)
          </p>
        </div>
        <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Calendar size={15} color="#64748b" />
          <input
            type="date"
            className="form-control"
            style={{ width: 'auto', padding: '5px 10px' }}
            value={purchaseDates.startDate}
            onChange={(e) => onPurchaseDatesChange({ ...purchaseDates, startDate: e.target.value })}
          />
          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>to</span>
          <input
            type="date"
            className="form-control"
            style={{ width: 'auto', padding: '5px 10px' }}
            value={purchaseDates.endDate}
            onChange={(e) => onPurchaseDatesChange({ ...purchaseDates, endDate: e.target.value })}
          />
          <button onClick={() => onFilterPurchases(purchaseDates)} className="btn btn-primary btn-sm">Filter</button>
          {(purchaseDates.startDate || purchaseDates.endDate) && (
            <button
              onClick={() => {
                const cleared = { startDate: '', endDate: '' };
                onPurchaseDatesChange(cleared);
                onFilterPurchases(cleared);
              }}
              className="btn btn-outline btn-sm"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Product</th>
              <th>Category</th>
              <th>Supplier Name</th>
              <th>Qty Received</th>
              <th>Unit Cost</th>
              <th>Total Cost</th>
              <th>Recorded By</th>
              <th>Purchase Date</th>
            </tr>
          </thead>
          <tbody>
            {reportData.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                  No purchase records found for the selected filter.
                </td>
              </tr>
            ) : (
              reportData.map((item) => (
                <tr key={item.purchase_id}>
                  <td>#{item.purchase_id}</td>
                  <td style={{ fontWeight: 600 }}>{item.product_name}</td>
                  <td>{item.category_name}</td>
                  <td>{item.supplier_name}</td>
                  <td>+{item.quantity_received}</td>
                  <td>₹{Number(item.unit_cost).toFixed(2)}</td>
                  <td style={{ fontWeight: 600 }}>₹{Number(item.total_cost).toFixed(2)}</td>
                  <td>{item.recorded_by}</td>
                  <td style={{ fontSize: '0.78rem', color: '#64748b' }}>{new Date(item.purchase_date).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
