import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Package, 
  ShoppingCart, 
  Truck, 
  AlertTriangle, 
  TrendingUp, 
  FileText, 
  RefreshCw, 
  ShieldCheck, 
  Layers, 
  Download,
  AlertCircle,
  Calendar,
  CheckCircle
} from 'lucide-react';
import { api } from '../services/api';

export default function ManagerHome({ currentUser }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'inventory-report', 'low-stock-report', 'sales-report', 'purchase-report'
  const [summary, setSummary] = useState(null);
  const [recentPurchases, setRecentPurchases] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [reportMeta, setReportMeta] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Date filters for Purchase & Sales Reports (Section 11 H)
  const [salesDates, setSalesDates] = useState({ startDate: '', endDate: '' });
  const [purchaseDates, setPurchaseDates] = useState({ startDate: '', endDate: '' });

  // Load Executive Summary
  const loadSummary = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getSummary();
      setSummary(res.summary);
      setRecentPurchases(res.recentPurchases || []);
      setRecentSales(res.recentSales || []);
    } catch (err) {
      setErrorMsg('Failed to load dashboard summary: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load Current Inventory Report (Product List & Stock Status)
  const loadInventoryReport = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getInventoryReport();
      setReportData(res.data || []);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load Low-Stock Report (FR-08 & Section 11 H)
  const loadLowStockReport = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getLowStockReport();
      setReportData(res.data || []);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load Sales History Report with optional date filters
  const loadSalesReport = async (customDates = salesDates) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (customDates.startDate) params.startDate = customDates.startDate;
      if (customDates.endDate) params.endDate = customDates.endDate;
      const res = await api.getSalesReport(params);
      setReportData(res.data || []);
      setReportMeta({ totalRevenue: res.totalRevenue });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load Purchase History Report with optional date filters
  const loadPurchaseReport = async (customDates = purchaseDates) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (customDates.startDate) params.startDate = customDates.startDate;
      if (customDates.endDate) params.endDate = customDates.endDate;
      const res = await api.getPurchasesReport(params);
      setReportData(res.data || []);
      setReportMeta({ totalExpense: res.totalExpense });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  useEffect(() => {
    if (activeTab === 'inventory-report') loadInventoryReport();
    else if (activeTab === 'low-stock-report') loadLowStockReport();
    else if (activeTab === 'sales-report') loadSalesReport();
    else if (activeTab === 'purchase-report') loadPurchaseReport();
  }, [activeTab]);

  const handleRefreshActive = () => {
    loadSummary();
    if (activeTab === 'inventory-report') loadInventoryReport();
    else if (activeTab === 'low-stock-report') loadLowStockReport();
    else if (activeTab === 'sales-report') loadSalesReport();
    else if (activeTab === 'purchase-report') loadPurchaseReport();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Top Banner */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={24} color="#a21caf" />
            <span>Store Manager Executive Dashboard</span>
          </h2>
          <p style={{ fontSize: '0.825rem', color: '#64748b' }}>
            Logged in as <strong>{currentUser.username}</strong> | Overall Supermarket Inventory, Financials & Operations Monitoring.
          </p>
        </div>

        {/* Quick Navigation Links (Section 11 B) */}
        <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={() => setActiveTab('inventory-report')} className="btn btn-outline btn-sm">
            <Package size={14} />
            <span>Product List</span>
          </button>
          <button onClick={() => setActiveTab('low-stock-report')} className="btn btn-outline btn-sm" style={{ borderColor: '#fde68a', color: '#b45309' }}>
            <AlertTriangle size={14} />
            <span>Low-Stock Alerts</span>
          </button>
          <button onClick={() => setActiveTab('purchase-report')} className="btn btn-outline btn-sm">
            <Truck size={14} />
            <span>Purchase Reports</span>
          </button>
          <button onClick={() => setActiveTab('sales-report')} className="btn btn-outline btn-sm">
            <ShoppingCart size={14} />
            <span>Sales Reports</span>
          </button>
          <button onClick={handleRefreshActive} className="btn btn-primary btn-sm">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div style={{
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#dc2626',
          padding: '12px 16px',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <AlertCircle size={20} style={{ flexShrink: 0 }} />
          <div>{errorMsg}</div>
        </div>
      )}

      {/* KPI Cards Grid (Section 11 B) */}
      {summary && (
        <div className="kpi-grid">
          <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('inventory-report')}>
            <div className="kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <Package size={24} />
            </div>
            <div className="kpi-content">
              <h4>Total Products</h4>
              <div className="kpi-value">{summary.totalProducts}</div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Across {summary.totalCategories} categories</span>
            </div>
          </div>

          <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('inventory-report')}>
            <div className="kpi-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
              <Layers size={24} />
            </div>
            <div className="kpi-content">
              <h4>Total Stock Units</h4>
              <div className="kpi-value">{summary.totalStockUnits}</div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Units available in branch</span>
            </div>
          </div>

          <div
            className="kpi-card"
            style={{
              cursor: 'pointer',
              borderColor: summary.lowStockCount > 0 ? '#fde68a' : '#e2e8f0',
              background: summary.lowStockCount > 0 ? '#fffbeb' : '#ffffff'
            }}
            onClick={() => setActiveTab('low-stock-report')}
          >
            <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
              <AlertTriangle size={24} />
            </div>
            <div className="kpi-content">
              <h4>Low-Stock Alerts</h4>
              <div className="kpi-value" style={{ color: summary.lowStockCount > 0 ? '#d97706' : '#0f172a' }}>
                {summary.lowStockCount}
              </div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Click to view low-stock report</span>
            </div>
          </div>

          <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('sales-report')}>
            <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <TrendingUp size={24} />
            </div>
            <div className="kpi-content">
              <h4>Total Sales</h4>
              <div className="kpi-value" style={{ color: '#059669' }}>₹{summary.totalSalesRevenue.toFixed(2)}</div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{summary.totalBillsCount} bills ({summary.totalSalesCount} lines)</span>
            </div>
          </div>

          <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('purchase-report')}>
            <div className="kpi-icon" style={{ background: '#fdf2f8', color: '#db2777' }}>
              <Truck size={24} />
            </div>
            <div className="kpi-content">
              <h4>Total Purchases</h4>
              <div className="kpi-value">₹{summary.totalPurchaseAmount.toFixed(2)}</div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{summary.totalPurchasesCount} inward shipments</span>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="card" style={{ padding: 20 }}>
        <div className="tabs-nav no-print">
          <button
            onClick={() => setActiveTab('overview')}
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          >
            <BarChart3 size={16} />
            <span>Overview & Recent Activity</span>
          </button>

          <button
            onClick={() => setActiveTab('inventory-report')}
            className={`tab-btn ${activeTab === 'inventory-report' ? 'active' : ''}`}
          >
            <FileText size={16} />
            <span>Current Inventory Report</span>
          </button>

          <button
            onClick={() => setActiveTab('low-stock-report')}
            className={`tab-btn ${activeTab === 'low-stock-report' ? 'active' : ''}`}
          >
            <AlertTriangle size={16} />
            <span>Low-Stock Report</span>
          </button>

          <button
            onClick={() => setActiveTab('sales-report')}
            className={`tab-btn ${activeTab === 'sales-report' ? 'active' : ''}`}
          >
            <ShoppingCart size={16} />
            <span>Sales History Report</span>
          </button>

          <button
            onClick={() => setActiveTab('purchase-report')}
            className={`tab-btn ${activeTab === 'purchase-report' ? 'active' : ''}`}
          >
            <Truck size={16} />
            <span>Purchase History Report</span>
          </button>
        </div>

        {/* TAB 1: OVERVIEW & RECENT ACTIVITY */}
        {activeTab === 'overview' && (
          <div className="grid-2">
            {/* Recent Purchases */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Truck size={16} color="#2563eb" />
                  <span>Recent Purchase Records</span>
                </h3>
                <button onClick={() => setActiveTab('purchase-report')} className="btn btn-outline btn-sm">View All</button>
              </div>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Qty</th>
                      <th>Total Cost</th>
                      <th>Supplier</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPurchases.map((p) => (
                      <tr key={p.purchase_id}>
                        <td style={{ fontWeight: 600 }}>{p.product_name}</td>
                        <td style={{ color: '#059669', fontWeight: 600 }}>+{p.quantity_received}</td>
                        <td style={{ fontWeight: 600 }}>₹{Number(p.total_cost).toFixed(2)}</td>
                        <td style={{ fontSize: '0.8rem' }}>{p.supplier_name}</td>
                        <td style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {new Date(p.purchase_date).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Sales */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShoppingCart size={16} color="#059669" />
                  <span>Recent Sales Records</span>
                </h3>
                <button onClick={() => setActiveTab('sales-report')} className="btn btn-outline btn-sm">View All</button>
              </div>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Bill Ref</th>
                      <th>Product</th>
                      <th>Qty</th>
                      <th>Total</th>
                      <th>Cashier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSales.map((s) => (
                      <tr key={s.sale_id}>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', fontWeight: 600 }}>
                          {s.bill_reference.slice(0, 15)}...
                        </td>
                        <td style={{ fontWeight: 600 }}>{s.product_name}</td>
                        <td>{s.quantity_sold}</td>
                        <td style={{ fontWeight: 600, color: '#059669' }}>₹{Number(s.line_total).toFixed(2)}</td>
                        <td>
                          <span className="badge badge-cashier">{s.cashier_name}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CURRENT INVENTORY REPORT */}
        {activeTab === 'inventory-report' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Current Inventory Report (Product List & Stock Status)</h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Real-time product stock and valuation calculated from current selling price.</p>
              </div>
              <button onClick={() => window.print()} className="btn btn-outline btn-sm no-print">
                <Download size={14} />
                <span>Export / Print</span>
              </button>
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
                    <th>Inventory Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.map((item) => (
                    <tr key={item.product_id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{item.product_id}</td>
                      <td style={{ fontWeight: 600 }}>{item.name}</td>
                      <td>{item.category_name}</td>
                      <td>₹{Number(item.selling_price).toFixed(2)}</td>
                      <td style={{ fontWeight: 700 }}>{item.stock_quantity} units</td>
                      <td style={{ fontWeight: 600, color: '#2563eb' }}>
                        ₹{Number(item.inventory_valuation).toFixed(2)}
                      </td>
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
        )}

        {/* TAB 3: LOW-STOCK REPORT */}
        {activeTab === 'low-stock-report' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Low-Stock Replenishment Report</h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Products currently at or below their minimum stock threshold.
                </p>
              </div>
              <button onClick={() => window.print()} className="btn btn-outline btn-sm no-print">
                <Download size={14} />
                <span>Export / Print</span>
              </button>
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
                  {reportData.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#059669' }}>
                        <CheckCircle size={28} style={{ margin: '0 auto 8px', display: 'block' }} />
                        All active products are currently above their reorder levels.
                      </td>
                    </tr>
                  ) : (
                    reportData.map((item) => (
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
        )}

        {/* TAB 4: SALES HISTORY REPORT WITH DATE FILTER */}
        {activeTab === 'sales-report' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Sales History Report</h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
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
                  onChange={(e) => setSalesDates({ ...salesDates, startDate: e.target.value })}
                  title="From Date"
                />
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>to</span>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: 'auto', padding: '5px 10px' }}
                  value={salesDates.endDate}
                  onChange={(e) => setSalesDates({ ...salesDates, endDate: e.target.value })}
                  title="To Date"
                />
                <button onClick={() => loadSalesReport(salesDates)} className="btn btn-primary btn-sm">
                  Filter
                </button>
                {(salesDates.startDate || salesDates.endDate) && (
                  <button
                    onClick={() => {
                      const cleared = { startDate: '', endDate: '' };
                      setSalesDates(cleared);
                      loadSalesReport(cleared);
                    }}
                    className="btn btn-outline btn-sm"
                  >
                    Clear
                  </button>
                )}
                <button onClick={() => window.print()} className="btn btn-outline btn-sm">
                  <Download size={14} />
                  <span>Print</span>
                </button>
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
                        <td style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {new Date(item.sale_date).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: PURCHASE HISTORY REPORT WITH DATE FILTER */}
        {activeTab === 'purchase-report' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Purchase History Report</h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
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
                  onChange={(e) => setPurchaseDates({ ...purchaseDates, startDate: e.target.value })}
                  title="From Date"
                />
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>to</span>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: 'auto', padding: '5px 10px' }}
                  value={purchaseDates.endDate}
                  onChange={(e) => setPurchaseDates({ ...purchaseDates, endDate: e.target.value })}
                  title="To Date"
                />
                <button onClick={() => loadPurchaseReport(purchaseDates)} className="btn btn-primary btn-sm">
                  Filter
                </button>
                {(purchaseDates.startDate || purchaseDates.endDate) && (
                  <button
                    onClick={() => {
                      const cleared = { startDate: '', endDate: '' };
                      setPurchaseDates(cleared);
                      loadPurchaseReport(cleared);
                    }}
                    className="btn btn-outline btn-sm"
                  >
                    Clear
                  </button>
                )}
                <button onClick={() => window.print()} className="btn btn-outline btn-sm">
                  <Download size={14} />
                  <span>Print</span>
                </button>
              </div>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Purchase ID</th>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Qty Received</th>
                    <th>Unit Cost</th>
                    <th>Total Cost</th>
                    <th>Supplier Name</th>
                    <th>Recorded By</th>
                    <th>Date</th>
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
                        <td style={{ fontFamily: 'monospace' }}>#{item.purchase_id}</td>
                        <td style={{ fontWeight: 600 }}>{item.product_name}</td>
                        <td>{item.category_name}</td>
                        <td style={{ fontWeight: 600, color: '#059669' }}>+{item.quantity_received}</td>
                        <td>₹{Number(item.unit_cost).toFixed(2)}</td>
                        <td style={{ fontWeight: 600 }}>₹{Number(item.total_cost).toFixed(2)}</td>
                        <td>{item.supplier_name}</td>
                        <td>{item.recorded_by}</td>
                        <td style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {new Date(item.purchase_date).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
