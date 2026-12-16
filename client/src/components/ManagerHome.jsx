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
  Layers,
  Download,
  AlertCircle,
  Calendar,
  CheckCircle,
  Search,
  ArrowRight
} from 'lucide-react';
import SidebarLayout from './SidebarLayout';
import { DonutChart, HorizontalBarChart } from './Charts';
import { api } from '../services/api';

const CATEGORY_COLORS = [
  '#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899',
  '#06b6d4', '#f97316', '#6366f1', '#14b8a6', '#84cc16', '#ef4444'
];

export default function ManagerHome({ currentUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [summary, setSummary] = useState(null);
  const [categoryInventory, setCategoryInventory] = useState([]);
  const [salesByCategory, setSalesByCategory] = useState([]);
  const [recentPurchases, setRecentPurchases] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [cashierPerformance, setCashierPerformance] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [reportMeta, setReportMeta] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [salesDates, setSalesDates] = useState({ startDate: '', endDate: '' });
  const [purchaseDates, setPurchaseDates] = useState({ startDate: '', endDate: '' });
  const [reportSearch, setReportSearch] = useState('');

  const filteredReportRows = reportData.filter((item) => {
    const q = reportSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.name && item.name.toLowerCase().includes(q)) ||
      (item.product_id && item.product_id.toLowerCase().includes(q)) ||
      (item.category_name && item.category_name.toLowerCase().includes(q))
    );
  });

  const loadSummary = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getSummary();
      setSummary(res.summary);
      setCategoryInventory(res.categoryInventory || []);
      setSalesByCategory(res.salesByCategory || []);
      setRecentPurchases(res.recentPurchases || []);
      setRecentSales(res.recentSales || []);
      setCashierPerformance(res.cashierPerformance || []);
    } catch (err) {
      setErrorMsg('Failed to load dashboard summary: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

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

  const exportCurrentReportCsv = () => {
    if (!reportData || reportData.length === 0) return;
    const keys = Object.keys(reportData[0]);
    const escapeCell = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const csvLines = [
      keys.join(','),
      ...reportData.map((row) => keys.map((k) => escapeCell(row[k])).join(','))
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const navItems = [
    { key: 'overview', label: 'Dashboard & Analytics', icon: <BarChart3 size={18} /> },
    { key: 'inventory-report', label: 'Current Inventory', icon: <FileText size={18} /> },
    {
      key: 'low-stock-report',
      label: 'Low-Stock Alerts',
      icon: <AlertTriangle size={18} />,
      badge: summary?.lowStockCount || 0
    },
    { key: 'sales-report', label: 'Sales History', icon: <ShoppingCart size={18} /> },
    { key: 'purchase-report', label: 'Purchase History', icon: <Truck size={18} /> }
  ];

  const pageTitles = {
    'overview': { title: 'Store Manager Dashboard & Analytics', sub: 'Visual stock health, category valuation, sales & purchase insights' },
    'inventory-report': { title: 'Current Inventory Report', sub: 'Complete product list with stock quantities and retail valuation' },
    'low-stock-report': { title: 'Low-Stock Replenishment Report', sub: 'Products currently at or below their minimum stock threshold' },
    'sales-report': { title: 'Sales History Report', sub: 'Counter sales transactions with date-range filtering' },
    'purchase-report': { title: 'Purchase History Report', sub: 'Supplier deliveries and inward purchase outlay' }
  };

  const stockHealthData = summary?.stockHealth ? [
    { label: 'Sufficient Stock', value: summary.stockHealth.sufficient, color: '#10b981' },
    { label: 'Low Stock', value: summary.stockHealth.lowStock, color: '#f59e0b' },
    { label: 'Out of Stock', value: summary.stockHealth.outOfStock, color: '#ef4444' }
  ] : [];

  const categoryValuationData = categoryInventory.map((c, idx) => ({
    label: c.category_name,
    value: Number(c.total_valuation || 0),
    subLabel: `${c.total_units} units`,
    color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
  }));

  const salesByCategoryData = salesByCategory.map((s, idx) => ({
    label: s.category_name,
    value: Number(s.revenue || 0),
    formattedValue: `₹${Number(s.revenue || 0).toFixed(0)}`,
    color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
  }));

  const cashFlowData = summary ? [
    { label: 'Total Sales Revenue', value: summary.totalSalesRevenue, subLabel: `${summary.totalBillsCount} bills`, color: '#10b981' },
    { label: 'Total Purchase Outlay', value: summary.totalPurchaseAmount, subLabel: `${summary.totalPurchasesCount} orders`, color: '#2563eb' }
  ] : [];

  return (
    <SidebarLayout
      currentUser={currentUser}
      onLogout={onLogout}
      navItems={navItems}
      activeKey={activeTab}
      onSelectNav={setActiveTab}
      pageTitle={pageTitles[activeTab]?.title}
      pageSubtitle={pageTitles[activeTab]?.sub}
      headerActions={
        <>
          {activeTab !== 'overview' && reportData.length > 0 && (
            <button onClick={exportCurrentReportCsv} className="btn btn-outline btn-sm">
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          )}
          <button onClick={() => window.print()} className="btn btn-outline btn-sm">
            <Download size={14} />
            <span>Print Report</span>
          </button>
          <button onClick={handleRefreshActive} className="btn btn-primary btn-sm">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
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

        {summary && (
          <div className="kpi-grid" style={{ marginBottom: 0 }}>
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
                <div className="kpi-value">{summary.totalStockUnits.toLocaleString('en-IN')}</div>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Units in branch</span>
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
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Requires replenishment</span>
              </div>
            </div>

            <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('sales-report')}>
              <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                <TrendingUp size={24} />
              </div>
              <div className="kpi-content">
                <h4>Total Sales</h4>
                <div className="kpi-value" style={{ color: '#059669' }}>₹{summary.totalSalesRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{summary.totalBillsCount} bills ({summary.totalSalesCount} items)</span>
              </div>
            </div>

            <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('purchase-report')}>
              <div className="kpi-icon" style={{ background: '#fdf2f8', color: '#db2777' }}>
                <Truck size={24} />
              </div>
              <div className="kpi-content">
                <h4>Total Purchases</h4>
                <div className="kpi-value">₹{summary.totalPurchaseAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{summary.totalPurchasesCount} deliveries</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'overview' && (
          <>
            {summary && (
              <div className={`health-banner ${summary.lowStockCount > 0 ? 'attention' : 'healthy'}`}>
                <div className="health-banner-text">
                  {summary.lowStockCount > 0 ? (
                    <AlertTriangle size={20} style={{ color: '#d97706', flexShrink: 0 }} />
                  ) : (
                    <CheckCircle size={20} style={{ color: '#059669', flexShrink: 0 }} />
                  )}
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
                      {summary.lowStockCount > 0
                        ? `Store Health: ${summary.lowStockCount} ${summary.lowStockCount === 1 ? 'product needs' : 'products need'} replenishment`
                        : 'Store Health: All active products are sufficiently stocked'}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {summary.lowStockCount > 0
                        ? `${summary.totalProducts - summary.lowStockCount} of ${summary.totalProducts} active products are above reorder levels.`
                        : `All ${summary.totalProducts} active products are currently above their minimum reorder thresholds.`}
                    </div>
                  </div>
                </div>
                {summary.lowStockCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setActiveTab('low-stock-report')}
                  >
                    <span>View Low-Stock Alerts</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            )}

            <div className="analytics-grid">
              <DonutChart
                title="Stock Health Breakdown"
                subtitle="Active products grouped by reorder threshold status"
                data={stockHealthData}
                centerValue={summary?.totalProducts || 0}
                centerLabel="Active SKUs"
              />

              <HorizontalBarChart
                title="Inventory Valuation by Category"
                subtitle="Retail value (Stock × Selling Price) across all 11 categories"
                data={categoryValuationData}
                valuePrefix="₹"
              />
            </div>

            <div className="analytics-grid">
              <DonutChart
                title="Sales Revenue by Category"
                subtitle="Share of counter sales revenue across categories"
                data={salesByCategoryData}
                centerValue={`₹${(summary?.totalSalesRevenue || 0).toFixed(0)}`}
                centerLabel="Total Sales"
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <HorizontalBarChart
                  title="Revenue vs. Purchase Outlay"
                  subtitle="Cumulative counter sales compared against supplier purchase cost"
                  data={cashFlowData}
                  valuePrefix="₹"
                />

                <div className="card" style={{ background: '#ffffff' }}>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', marginBottom: 10 }}>
                    Branch Snapshot
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: '0.84rem' }}>
                    <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                      <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Total Retail Stock Value</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#2563eb', marginTop: 2 }}>
                        ₹{categoryInventory.reduce((s, c) => s + Number(c.total_valuation || 0), 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                      <div style={{ color: '#64748b', fontSize: '0.75rem' }}>Low-Stock Ratio</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#d97706', marginTop: 2 }}>
                        {summary && summary.totalProducts > 0
                          ? `${((summary.lowStockCount / summary.totalProducts) * 100).toFixed(1)}%`
                          : '0%'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {cashierPerformance.length > 0 && (
              <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h3 style={{ fontSize: '0.96rem', fontWeight: 700, color: '#0f172a' }}>
                      Cashier Counters Overview
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      Live billing totals across all active supermarket cashier accounts.
                    </p>
                  </div>
                  <span className="badge badge-info tabular-nums">{cashierPerformance.length} counters</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
                  {cashierPerformance.map((c) => (
                    <div
                      key={c.user_id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        background: '#f8fafc',
                        border: '1px solid #e7ebef',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>{c.cashier_name}</span>
                        <span className="badge badge-cashier tabular-nums">{c.bills_count} bills</span>
                      </div>
                      <div className="tabular-nums" style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f766e', marginTop: 2 }}>
                        ₹{Number(c.total_revenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                      <div className="tabular-nums" style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        {c.units_sold} units sold
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid-2">
              <div className="card">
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

              <div className="card">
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
          </>
        )}

        {activeTab === 'inventory-report' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>All Active Products ({filteredReportRows.length})</h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Real-time stock quantities and valuation across all categories.</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="search-input-wrap no-print" style={{ minWidth: 230 }}>
                  <Search size={15} className="search-input-icon" />
                  <input
                    type="text"
                    className="form-control search-input-padded"
                    placeholder="Filter by product or category..."
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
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
                  {filteredReportRows.map((item) => (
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

        {activeTab === 'low-stock-report' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Items Needing Replenishment ({filteredReportRows.length})</h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Products currently at or below their minimum stock threshold.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="search-input-wrap no-print" style={{ minWidth: 230 }}>
                  <Search size={15} className="search-input-icon" />
                  <input
                    type="text"
                    className="form-control search-input-padded"
                    placeholder="Filter alerts by product or category..."
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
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
                  {filteredReportRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#059669' }}>
                        <CheckCircle size={28} style={{ margin: '0 auto 8px', display: 'block' }} />
                        {reportData.length === 0
                          ? 'All active products are currently above their reorder levels.'
                          : 'No low-stock items match your search filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredReportRows.map((item) => (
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

        {activeTab === 'sales-report' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Sales History</h3>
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
                />
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>to</span>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: 'auto', padding: '5px 10px' }}
                  value={salesDates.endDate}
                  onChange={(e) => setSalesDates({ ...salesDates, endDate: e.target.value })}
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

        {activeTab === 'purchase-report' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Purchase History</h3>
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
                />
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>to</span>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: 'auto', padding: '5px 10px' }}
                  value={purchaseDates.endDate}
                  onChange={(e) => setPurchaseDates({ ...purchaseDates, endDate: e.target.value })}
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
    </SidebarLayout>
  );
}
