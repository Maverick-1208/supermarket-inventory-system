import React from 'react';
import { Download, Search, Calendar, CheckCircle } from 'lucide-react';

function DateFilterBar({ dates, onChange, onApply }) {
  return (
    <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <Calendar size={15} color="#64748b" />
      <input type="date" className="form-control" style={{ width: 'auto', padding: '5px 10px' }} value={dates.startDate} onChange={(e) => onChange({ ...dates, startDate: e.target.value })} />
      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>to</span>
      <input type="date" className="form-control" style={{ width: 'auto', padding: '5px 10px' }} value={dates.endDate} onChange={(e) => onChange({ ...dates, endDate: e.target.value })} />
      <button onClick={() => onApply(dates)} className="btn btn-primary btn-sm">Filter</button>
      {(dates.startDate || dates.endDate) && (
        <button onClick={() => { const empty = { startDate: '', endDate: '' }; onChange(empty); onApply(empty); }} className="btn btn-outline btn-sm">
          Clear
        </button>
      )}
    </div>
  );
}

export default function ManagerReports({
  activeTab, reportData, filteredRows, reportMeta, reportSearch, onSearchChange,
  salesDates, onSalesDatesChange, onFilterSales, purchaseDates, onPurchaseDatesChange, onFilterPurchases
}) {
  if (activeTab === 'inventory-report' || activeTab === 'low-stock-report') {
    const isLowTab = activeTab === 'low-stock-report';
    return (
      <div className="card">
        <div className="panel-header-row">
          <div>
            <h3 className="panel-title">{isLowTab ? `Items Needing Replenishment (${filteredRows.length})` : `All Active Products (${filteredRows.length})`}</h3>
            <p className="panel-subtitle">{isLowTab ? 'Products currently at or below their minimum stock threshold.' : 'Real-time stock quantities and valuation across all categories.'}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="search-input-wrap no-print" style={{ minWidth: 210 }}>
              <Search size={15} className="search-input-icon" />
              <input type="text" className="form-control search-input-padded" placeholder="Filter by product or category..." value={reportSearch} onChange={(e) => onSearchChange(e.target.value)} />
            </div>
            <button onClick={() => window.print()} className="btn btn-outline btn-sm no-print"><Download size={14} /><span>Print</span></button>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              {isLowTab ? (
                <tr><th>Product ID</th><th>Product Name</th><th>Category</th><th>Current Stock</th><th>Reorder Level</th><th>Deficit</th><th>Status</th></tr>
              ) : (
                <tr><th>Code</th><th>Product Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Valuation</th><th>Reorder</th><th>Status</th></tr>
              )}
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={isLowTab ? 7 : 8} style={{ textAlign: 'center', padding: 28, color: '#059669' }}>
                    <CheckCircle size={24} style={{ margin: '0 auto 6px', display: 'block' }} />
                    {reportData.length === 0 ? 'No records found.' : 'No items match your search filter.'}
                  </td>
                </tr>
              ) : isLowTab ? (
                filteredRows.map((item) => (
                  <tr key={item.product_id} style={{ background: item.current_stock === 0 ? '#fff5f5' : '#fffbeb' }}>
                    <td className="font-mono" style={{ fontWeight: 600 }}>{item.product_id}</td>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td>{item.category_name}</td>
                    <td style={{ fontWeight: 700, color: item.current_stock === 0 ? '#dc2626' : '#d97706' }}>{item.current_stock} units</td>
                    <td>{item.reorder_level} units</td>
                    <td style={{ color: '#dc2626', fontWeight: 600 }}>-{item.stock_deficit} units</td>
                    <td><span className={`badge ${item.current_stock === 0 ? 'badge-out-of-stock' : 'badge-low-stock'}`}>{item.current_stock === 0 ? 'Out of Stock' : 'Low Stock'}</span></td>
                  </tr>
                ))
              ) : (
                filteredRows.map((item) => (
                  <tr key={item.product_id}>
                    <td className="font-mono" style={{ fontWeight: 600 }}>{item.product_id}</td>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td>{item.category_name}</td>
                    <td>₹{Number(item.selling_price).toFixed(2)}</td>
                    <td style={{ fontWeight: 700 }}>{item.stock_quantity} units</td>
                    <td style={{ fontWeight: 600, color: '#2563eb' }}>₹{Number(item.inventory_valuation).toFixed(2)}</td>
                    <td>{item.reorder_level}</td>
                    <td>
                      <span className={`badge ${item.stock_status === 'OUT_OF_STOCK' ? 'badge-out-of-stock' : item.stock_status === 'LOW_STOCK' ? 'badge-low-stock' : 'badge-sufficient'}`}>
                        {item.stock_status === 'OUT_OF_STOCK' ? 'Out of Stock' : item.stock_status === 'LOW_STOCK' ? 'Low Stock' : 'Sufficient'}
                      </span>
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

  const isSales = activeTab === 'sales-report';
  return (
    <div className="card">
      <div className="panel-header-row">
        <div>
          <h3 className="panel-title">{isSales ? 'Sales History' : 'Purchase History'}</h3>
          <p className="panel-subtitle">
            {isSales
              ? <>Total Revenue: <strong style={{ color: '#059669' }}>₹{(reportMeta.totalRevenue || 0).toFixed(2)}</strong> ({reportData.length} lines)</>
              : <>Total Outlay: <strong style={{ color: '#2563eb' }}>₹{(reportMeta.totalExpense || 0).toFixed(2)}</strong> ({reportData.length} records)</>}
          </p>
        </div>
        <DateFilterBar
          dates={isSales ? salesDates : purchaseDates}
          onChange={isSales ? onSalesDatesChange : onPurchaseDatesChange}
          onApply={isSales ? onFilterSales : onFilterPurchases}
        />
      </div>

      <div className="table-container">
        <table>
          <thead>
            {isSales ? (
              <tr><th>Bill Reference</th><th>Product</th><th>Category</th><th>Qty</th><th>Price</th><th>Total</th><th>Cashier</th><th>Date</th></tr>
            ) : (
              <tr><th>ID</th><th>Product</th><th>Category</th><th>Supplier</th><th>Qty</th><th>Unit Cost</th><th>Total</th><th>Recorded By</th><th>Date</th></tr>
            )}
          </thead>
          <tbody>
            {reportData.length === 0 ? (
              <tr><td colSpan={isSales ? 8 : 9} style={{ textAlign: 'center', padding: 24, color: '#94a3b8' }}>No records found for the selected filter.</td></tr>
            ) : isSales ? (
              reportData.map((item) => (
                <tr key={item.sale_id}>
                  <td className="font-mono" style={{ fontWeight: 600 }}>{item.bill_reference}</td>
                  <td style={{ fontWeight: 600 }}>{item.product_name}</td>
                  <td>{item.category_name}</td>
                  <td>{item.quantity_sold}</td>
                  <td>₹{Number(item.selling_price).toFixed(2)}</td>
                  <td style={{ fontWeight: 600, color: '#059669' }}>₹{Number(item.line_total).toFixed(2)}</td>
                  <td>{item.cashier_name}</td>
                  <td style={{ fontSize: '0.78rem', color: '#64748b' }}>{new Date(item.sale_date).toLocaleString()}</td>
                </tr>
              ))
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
