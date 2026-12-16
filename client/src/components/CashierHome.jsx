import React, { useState, useEffect } from 'react';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Clock,
  LayoutGrid,
  List
} from 'lucide-react';
import SidebarLayout from './SidebarLayout';
import { ReceiptModal, RecentShiftSales } from './CashierReceiptAndHistory';
import { api } from '../services/api';

export default function CashierHome({ currentUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('pos');
  const [viewMode, setViewMode] = useState('grid');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [completingSale, setCompletingSale] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [lastBill, setLastBill] = useState(null);
  const [recentSales, setRecentSales] = useState([]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await api.getProducts({ search: searchQuery, categoryId: categoryFilter });
      setProducts(res.data || []);
    } catch (err) {
      setErrorMsg('Failed to load products: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await api.getCategories();
      setCategories(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadRecentSales = async () => {
    try {
      const res = await api.getSales({ limit: 20 });
      setRecentSales(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadCategories();
    loadRecentSales();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [searchQuery, categoryFilter]);

  const addToCart = (product) => {
    setErrorMsg('');
    setSuccessMsg('');

    if (product.stock_quantity <= 0) {
      setErrorMsg(`"${product.name}" is out of stock!`);
      return;
    }

    const idx = cart.findIndex((item) => item.productId === product.product_id);
    if (idx > -1) {
      if (cart[idx].quantitySold + 1 > product.stock_quantity) {
        setErrorMsg(`Cannot add more. Available stock for "${product.name}" is only ${product.stock_quantity}.`);
        return;
      }
      const next = [...cart];
      next[idx].quantitySold += 1;
      setCart(next);
    } else {
      setCart([
        ...cart,
        {
          productId: product.product_id,
          name: product.name,
          categoryName: product.category_name,
          sellingPrice: Number(product.selling_price),
          availableStock: Number(product.stock_quantity),
          quantitySold: 1
        }
      ]);
    }
  };

  const updateQuantity = (productId, newQty) => {
    setErrorMsg('');
    if (newQty <= 0) {
      setCart(cart.filter((item) => item.productId !== productId));
      return;
    }
    const item = cart.find((i) => i.productId === productId);
    if (item && newQty > item.availableStock) {
      setErrorMsg(`Cannot set quantity to ${newQty}. Available stock for "${item.name}" is ${item.availableStock}.`);
      return;
    }
    setCart(cart.map((i) => (i.productId === productId ? { ...i, quantitySold: newQty } : i)));
  };

  const totalBillAmount = cart.reduce((sum, item) => sum + item.sellingPrice * item.quantitySold, 0);

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      setErrorMsg('Cannot checkout with an empty bill.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setCompletingSale(true);

    try {
      const payload = {
        items: cart.map((item) => ({
          productId: item.productId,
          quantitySold: item.quantitySold,
          sellingPrice: item.sellingPrice
        }))
      };
      const result = await api.recordSale(payload);
      setSuccessMsg(`Sale completed successfully! Bill: ${result.data.billReference}`);
      setLastBill(result.data);
      setCart([]);
      await loadProducts();
      await loadRecentSales();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to complete sale. Stock remains unchanged.');
    } finally {
      setCompletingSale(false);
    }
  };

  const navItems = [
    { key: 'pos', label: 'POS Billing Counter', icon: <ShoppingCart size={18} />, badge: cart.length },
    { key: 'history', label: 'Recent Shift Sales', icon: <Clock size={18} /> }
  ];

  const pageTitles = {
    pos: { title: 'POS Billing Counter', sub: 'Search products, build customer bills, and print receipts' },
    history: { title: 'Recent Shift Sales', sub: 'Completed checkout bills and line items' }
  };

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
        <button onClick={() => { loadProducts(); loadRecentSales(); }} className="btn btn-outline btn-sm">
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          <span>Refresh Inventory</span>
        </button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {errorMsg && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '12px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={18} />
            <div><strong>Checkout Notice:</strong> {errorMsg}</div>
          </div>
        )}

        {successMsg && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', padding: '12px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle size={18} />
            <div>{successMsg}</div>
          </div>
        )}

        {activeTab === 'pos' && (
          <div className="pos-grid">
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Search size={17} color="#2563eb" />
                  <span>Product Lookup</span>
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="tabular-nums" style={{ fontSize: '0.8rem', color: '#64748b' }}>{products.length} items</span>
                  <div className="view-toggle-group">
                    <button type="button" className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')} title="Grid View">
                      <LayoutGrid size={15} />
                    </button>
                    <button type="button" className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')} title="List View">
                      <List size={15} />
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
                <div className="search-input-wrap" style={{ flex: 1, minWidth: 220 }}>
                  <Search size={16} className="search-input-icon" />
                  <input
                    type="text"
                    className="form-control search-input-padded"
                    placeholder="Search by Product ID or Name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="form-control"
                  style={{ width: 'auto', minWidth: 165 }}
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
                  ))}
                </select>
              </div>

              {viewMode === 'grid' ? (
                <div style={{ maxHeight: 550, overflowY: 'auto' }}>
                  {products.length === 0 ? (
                    <div className="empty-state-box">
                      <Search size={24} />
                      <p>{searchQuery.trim() ? 'Product not found. Please check the product ID or name.' : 'No active products available.'}</p>
                    </div>
                  ) : (
                    <div className="pos-tile-grid">
                      {products.map((p) => {
                        const isOut = Number(p.stock_quantity) === 0;
                        const isLow = !isOut && Number(p.stock_quantity) <= Number(p.reorder_level);
                        const inCart = cart.find((c) => c.productId === p.product_id);

                        return (
                          <button
                            key={p.product_id}
                            type="button"
                            onClick={() => !isOut && addToCart(p)}
                            disabled={isOut}
                            className={`pos-product-tile ${isOut ? 'out-of-stock' : ''} ${inCart ? 'in-cart' : ''}`}
                          >
                            <div className="pos-tile-top">
                              <span className="pos-tile-category">{p.category_name || 'General'}</span>
                              {inCart && <span className="pos-tile-qty-pill tabular-nums">{inCart.quantitySold} in bill</span>}
                            </div>
                            <div className="pos-tile-name">{p.name}</div>
                            <div className="pos-tile-code font-mono">{p.product_id}</div>
                            <div className="pos-tile-bottom">
                              <span className="pos-tile-price tabular-nums">₹{Number(p.selling_price).toFixed(2)}</span>
                              <span className={`badge ${isOut ? 'badge-out-of-stock' : isLow ? 'badge-low-stock' : 'badge-sufficient'}`}>
                                {isOut ? 'Out' : `${p.stock_quantity} left`}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="table-container" style={{ maxHeight: 550, overflowY: 'auto' }}>
                  <table>
                    <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
                    <tbody>
                      {products.length === 0 ? (
                        <tr><td colSpan={5} style={{ textAlign: 'center', padding: 28, color: '#94a3b8' }}>No matching products found.</td></tr>
                      ) : (
                        products.map((p) => {
                          const isOut = Number(p.stock_quantity) === 0;
                          const isLow = !isOut && Number(p.stock_quantity) <= Number(p.reorder_level);
                          return (
                            <tr key={p.product_id}>
                              <td>
                                <div style={{ fontWeight: 600 }}>{p.name}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>ID: {p.product_id}</div>
                              </td>
                              <td>{p.category_name}</td>
                              <td className="tabular-nums" style={{ fontWeight: 600 }}>₹{Number(p.selling_price).toFixed(2)}</td>
                              <td>
                                <span className={`badge ${isOut ? 'badge-out-of-stock' : isLow ? 'badge-low-stock' : 'badge-sufficient'}`}>
                                  {isOut ? '0 (Out)' : `${p.stock_quantity} in stock`}
                                </span>
                              </td>
                              <td>
                                <button onClick={() => addToCart(p)} disabled={isOut} className={`btn btn-sm ${isOut ? 'btn-outline' : 'btn-primary'}`}>
                                  <Plus size={14} /><span>Add</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'sticky', top: 88 }}>
              <div style={{ background: '#0f172a', color: '#fff', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ShoppingCart size={18} color="#34d399" />
                  <div>
                    <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#fff', margin: 0 }}>Current Bill Summary</h3>
                    <span className="tabular-nums" style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                      {cart.reduce((s, i) => s + i.quantitySold, 0)} units across {cart.length} {cart.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                </div>
                {cart.length > 0 && (
                  <button onClick={() => { setCart([]); setErrorMsg(''); }} className="btn btn-sm" style={{ background: 'rgba(239,68,68,0.16)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.35)' }}>
                    Clear Bill
                  </button>
                )}
              </div>

              <div style={{ padding: 18 }}>
                {cart.length === 0 ? (
                  <div className="empty-state-box">
                    <ShoppingCart size={32} style={{ opacity: 0.45 }} />
                    <p>No items in current bill. Select products on the left to begin.</p>
                  </div>
                ) : (
                  <>
                    <div style={{ maxHeight: 320, overflowY: 'auto', marginBottom: 14 }}>
                      {cart.map((item) => (
                        <div key={item.productId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #f1f5f9' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{item.name}</div>
                            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>₹{item.sellingPrice.toFixed(2)} each | Max: {item.availableStock}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #cbd5e1', borderRadius: 6, overflow: 'hidden' }}>
                              <button type="button" onClick={() => updateQuantity(item.productId, item.quantitySold - 1)} style={{ padding: '4px 8px', background: '#f8fafc' }}><Minus size={12} /></button>
                              <input
                                type="number"
                                min="1"
                                max={item.availableStock}
                                value={item.quantitySold}
                                onChange={(e) => { const v = parseInt(e.target.value, 10); if (!isNaN(v)) updateQuantity(item.productId, v); }}
                                style={{ width: 40, textAlign: 'center', border: 'none', fontSize: '0.84rem', fontWeight: 600, outline: 'none' }}
                              />
                              <button type="button" onClick={() => updateQuantity(item.productId, item.quantitySold + 1)} style={{ padding: '4px 8px', background: '#f8fafc' }}><Plus size={12} /></button>
                            </div>
                            <div style={{ minWidth: 64, textAlign: 'right', fontWeight: 600 }}>₹{(item.sellingPrice * item.quantitySold).toFixed(2)}</div>
                            <button onClick={() => setCart(cart.filter((i) => i.productId !== item.productId))} style={{ color: '#ef4444', padding: 4 }}><Trash2 size={15} /></button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div style={{ background: '#f8fafc', borderRadius: 8, padding: '12px 14px', border: '1px solid #e2e8f0', marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: 700 }}>
                        <span>Grand Total:</span>
                        <span style={{ color: '#059669' }}>₹{totalBillAmount.toFixed(2)}</span>
                      </div>
                    </div>

                    <button onClick={handleCompleteSale} disabled={completingSale} className="btn btn-success" style={{ width: '100%', padding: 12, fontSize: '0.96rem', fontWeight: 600 }}>
                      <CheckCircle size={18} />
                      <span>{completingSale ? 'Processing Sale...' : `Complete Sale (₹${totalBillAmount.toFixed(2)})`}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <ReceiptModal bill={lastBill} cashierUsername={currentUser.username} onClose={() => setLastBill(null)} />
        {activeTab === 'history' && <RecentShiftSales sales={recentSales} />}
      </div>
    </SidebarLayout>
  );
}
