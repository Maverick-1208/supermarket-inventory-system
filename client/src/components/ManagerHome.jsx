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
  Download,
  AlertCircle,
  CheckCircle,
  ArrowRight
} from 'lucide-react';
import SidebarLayout from './SidebarLayout';
import ManagerReports from './ManagerReports';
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
    } catch (err) {
      setErrorMsg('Failed to load dashboard summary: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadReport = async (tab, dates = null) => {
    setLoading(true);
    setErrorMsg('');
    try {
      if (tab === 'inventory-report') {
        const res = await api.getInventoryReport();
        setReportData(res.data || []);
      } else if (tab === 'low-stock-report') {
        const res = await api.getLowStockReport();
        setReportData(res.data || []);
      } else if (tab === 'sales-report') {
        const d = dates || salesDates;
        const params = {};
        if (d.startDate) params.startDate = d.startDate;
        if (d.endDate) params.endDate = d.endDate;
        const res = await api.getSalesReport(params);
        setReportData(res.data || []);
        setReportMeta({ totalRevenue: res.totalRevenue });
      } else if (tab === 'purchase-report') {
        const d = dates || purchaseDates;
        const params = {};
        if (d.startDate) params.startDate = d.startDate;
        if (d.endDate) params.endDate = d.endDate;
        const res = await api.getPurchasesReport(params);
        setReportData(res.data || []);
        setReportMeta({ totalExpense: res.totalExpense });
      }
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
    if (activeTab !== 'overview') loadReport(activeTab);
  }, [activeTab]);

  const handleRefreshActive = () => {
    loadSummary();
    if (activeTab !== 'overview') loadReport(activeTab);
  };

  const exportCurrentReportCsv = () => {
    if (!reportData || reportData.length === 0) return;
    const keys = Object.keys(reportData[0]);
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvLines = [keys.join(','), ...reportData.map((row) => keys.map((k) => escapeCell(row[k])).join(','))];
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
    { key: 'low-stock-report', label: 'Low-Stock Alerts', icon: <AlertTriangle size={18} />, badge: summary?.lowStockCount || 0 },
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
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '12px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <div>{errorMsg}</div>
          </div>
        )}

        {summary && (
          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('inventory-report')}>
              <div className="kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}><Package size={24} /></div>
              <div className="kpi-content">
                <h4>Total Products</h4>
                <div className="kpi-value">{summary.totalProducts}</div>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Across {summary.totalCategories} categories</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}><Package size={24} /></div>
              <div className="kpi-content">
                <h4>Stock Units</h4>
                <div className="kpi-value">{summary.totalStockUnits.toLocaleString()}</div>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Units on floor</span>
              </div>
            </div>

            <div
              className="kpi-card"
              style={{ cursor: 'pointer', borderColor: summary.lowStockCount > 0 ? '#fde68a' : '#e2e8f0', background: summary.lowStockCount > 0 ? '#fffbeb' : '#ffffff' }}
              onClick={() => setActiveTab('low-stock-report')}
            >
              <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}><AlertTriangle size={24} /></div>
              <div className="kpi-content">
                <h4>Low-Stock Alerts</h4>
                <div className="kpi-value" style={{ color: summary.lowStockCount > 0 ? '#d97706' : '#0f172a' }}>{summary.lowStockCount}</div>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Requires replenishment</span>
              </div>
            </div>

            <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('sales-report')}>
              <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}><TrendingUp size={24} /></div>
              <div className="kpi-content">
                <h4>Total Sales</h4>
                <div className="kpi-value" style={{ color: '#059669' }}>₹{summary.totalSalesRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{summary.totalBillsCount} bills ({summary.totalSalesCount} items)</span>
              </div>
            </div>

            <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('purchase-report')}>
              <div className="kpi-icon" style={{ background: '#fdf2f8', color: '#db2777' }}><Truck size={24} /></div>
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
                  {summary.lowStockCount > 0
                    ? <AlertTriangle size={20} style={{ color: '#d97706', flexShrink: 0 }} />
                    : <CheckCircle size={20} style={{ color: '#059669', flexShrink: 0 }} />}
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
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveTab('low-stock-report')}>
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
              <HorizontalBarChart
                title="Revenue vs. Purchase Outlay"
                subtitle="Cumulative counter sales compared against supplier purchase cost"
                data={cashFlowData}
                valuePrefix="₹"
              />
            </div>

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
                    <thead><tr><th>Product</th><th>Supplier</th><th>Qty</th><th>Cost</th></tr></thead>
                    <tbody>
                      {recentPurchases.map((p) => (
                        <tr key={p.purchase_id}>
                          <td style={{ fontWeight: 600 }}>{p.product_name}</td>
                          <td style={{ fontSize: '0.8rem', color: '#475569' }}>{p.supplier_name}</td>
                          <td>+{p.quantity_received}</td>
                          <td style={{ fontWeight: 600 }}>₹{Number(p.total_cost).toFixed(2)}</td>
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
                    <thead><tr><th>Bill Ref</th><th>Product</th><th>Qty</th><th>Total</th><th>Cashier</th></tr></thead>
                    <tbody>
                      {recentSales.map((s) => (
                        <tr key={s.sale_id}>
                          <td style={{ fontFamily: 'monospace', fontSize: '0.75rem', fontWeight: 600 }}>{s.bill_reference.slice(0, 15)}...</td>
                          <td style={{ fontWeight: 600 }}>{s.product_name}</td>
                          <td>{s.quantity_sold}</td>
                          <td style={{ fontWeight: 600, color: '#059669' }}>₹{Number(s.line_total).toFixed(2)}</td>
                          <td><span className="badge badge-cashier">{s.cashier_name}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab !== 'overview' && (
          <ManagerReports
            activeTab={activeTab}
            reportData={reportData}
            filteredRows={filteredReportRows}
            reportMeta={reportMeta}
            reportSearch={reportSearch}
            onSearchChange={setReportSearch}
            salesDates={salesDates}
            onSalesDatesChange={setSalesDates}
            onFilterSales={(d) => loadReport('sales-report', d)}
            purchaseDates={purchaseDates}
            onPurchaseDatesChange={setPurchaseDates}
            onFilterPurchases={(d) => loadReport('purchase-report', d)}
          />
        )}
      </div>
    </SidebarLayout>
  );
}
