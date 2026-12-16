import React, { useState, useEffect } from 'react';
import { 
  Search, 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  CheckCircle, 
  AlertCircle, 
  Receipt, 
  Printer, 
  RefreshCw,
  Clock,
  X,
  LayoutGrid,
  List
} from 'lucide-react';
import SidebarLayout from './SidebarLayout';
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

  // Fetch product catalog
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

  // Fetch recent sales for this cashier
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

  // Add product to cart
  const addToCart = (product) => {
    setErrorMsg('');
    setSuccessMsg('');

    if (product.stock_quantity <= 0) {
      setErrorMsg(`"${product.name}" is out of stock!`);
      return;
    }

    const existingIndex = cart.findIndex(item => item.productId === product.product_id);
    if (existingIndex > -1) {
      const existing = cart[existingIndex];
      if (existing.quantitySold + 1 > product.stock_quantity) {
        setErrorMsg(`Cannot add more. Available stock for "${product.name}" is only ${product.stock_quantity}.`);
        return;
      }
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantitySold += 1;
      setCart(updatedCart);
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

  // Update item quantity in cart
  const updateQuantity = (productId, newQty) => {
    setErrorMsg('');
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    const item = cart.find(i => i.productId === productId);
    if (item && newQty > item.availableStock) {
      setErrorMsg(`Cannot set quantity to ${newQty}. Available stock for "${item.name}" is ${item.availableStock}.`);
      return;
    }

    setCart(cart.map(i => i.productId === productId ? { ...i, quantitySold: newQty } : i));
  };

  // Remove item from cart
  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  // Clear bill
  const clearCart = () => {
    setCart([]);
    setErrorMsg('');
  };

  // Total bill amount calculation
  const totalBillAmount = cart.reduce((sum, item) => sum + (item.sellingPrice * item.quantitySold), 0);

  // Complete Sale (Checkout)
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
        items: cart.map(item => ({
          productId: item.productId,
          quantitySold: item.quantitySold,
          sellingPrice: item.sellingPrice
        }))
      };

      const result = await api.recordSale(payload);
      
      setSuccessMsg(`Sale completed successfully! Bill: ${result.data.billReference}`);
      setLastBill(result.data);
      setCart([]);
      
      // Reload updated catalog and sales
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>

      {/* Alerts */}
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
          <div>
            <strong>Checkout Notice:</strong> {errorMsg}
          </div>
        </div>
      )}

      {successMsg && (
        <div style={{
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          color: '#065f46',
          padding: '12px 16px',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <CheckCircle size={20} style={{ flexShrink: 0 }} />
          <div>{successMsg}</div>
        </div>
      )}

      {/* Main Grid: Left = Product Search & Catalog, Right = Active Bill Cart */}
      {activeTab === 'pos' && (
      <div className="pos-grid">
        {/* Left Column: Product Search & Catalog Grid */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Search size={18} color="#2563eb" />
              <span>Product Lookup</span>
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="tabular-nums" style={{ fontSize: '0.8rem', color: '#64748b' }}>
                {products.length} items
              </span>
              <div className="view-toggle-group" role="group" aria-label="Product view mode">
                <button
                  type="button"
                  className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  title="Tile Grid View"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                  title="Compact Table View"
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
              <span style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }}>
                <Search size={18} />
              </span>
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: 40 }}
                placeholder="Search by Product ID (e.g. BB0001) or Product Name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 165 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
              ))}
            </select>
          </div>

          {viewMode === 'grid' ? (
            <div style={{ maxHeight: '560px', overflowY: 'auto', paddingRight: 2 }}>
              {products.length === 0 ? (
                <div className="empty-state-box">
                  <Search size={26} />
                  <p>
                    {searchQuery.trim()
                      ? 'Product not found. Please check the product ID or name.'
                      : 'No active products available.'}
                  </p>
                </div>
              ) : (
                <div className="pos-tile-grid">
                  {products.map((p) => {
                    const isLow = Number(p.stock_quantity) <= Number(p.reorder_level) && Number(p.stock_quantity) > 0;
                    const isOut = Number(p.stock_quantity) === 0;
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
                          {inCart && (
                            <span className="pos-tile-qty-pill tabular-nums">{inCart.quantitySold} in bill</span>
                          )}
                        </div>
                        <div className="pos-tile-name">{p.name}</div>
                        <div className="pos-tile-code font-mono">{p.product_id}</div>
                        <div className="pos-tile-bottom">
                          <span className="pos-tile-price tabular-nums">
                            ₹{Number(p.selling_price).toFixed(2)}
                          </span>
                          {isOut ? (
                            <span className="badge badge-out-of-stock">Out</span>
                          ) : isLow ? (
                            <span className="badge badge-low-stock tabular-nums">{p.stock_quantity} left</span>
                          ) : (
                            <span className="badge badge-sufficient tabular-nums">{p.stock_quantity} left</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="table-container" style={{ maxHeight: '550px', overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock Available</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                        {searchQuery.trim()
                          ? 'Product not found. Please check the product ID or name.'
                          : 'No active products available.'}
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => {
                      const isLow = Number(p.stock_quantity) <= Number(p.reorder_level) && Number(p.stock_quantity) > 0;
                      const isOut = Number(p.stock_quantity) === 0;

                      return (
                        <tr key={p.product_id}>
                          <td>
                            <div style={{ fontWeight: 600, color: '#0f172a' }}>{p.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>ID: {p.product_id}</div>
                          </td>
                          <td>{p.category_name}</td>
                          <td className="tabular-nums" style={{ fontWeight: 600 }}>₹{Number(p.selling_price).toFixed(2)}</td>
                          <td>
                            {isOut ? (
                              <span className="badge badge-out-of-stock">0 (Out of stock)</span>
                            ) : isLow ? (
                              <span className="badge badge-low-stock">{p.stock_quantity} (Low)</span>
                            ) : (
                              <span className="badge badge-sufficient">{p.stock_quantity} in stock</span>
                            )}
                          </td>
                          <td>
                            <button
                              onClick={() => addToCart(p)}
                              disabled={isOut}
                              className={`btn btn-sm ${isOut ? 'btn-outline' : 'btn-primary'}`}
                              style={{ opacity: isOut ? 0.5 : 1 }}
                            >
                              <Plus size={14} />
                              <span>Add</span>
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

        {/* Right Column: Active Bill & Checkout Cart */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'sticky', top: 88 }}>
          <div style={{
            background: '#0f172a',
            color: '#ffffff',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShoppingCart size={19} color="#34d399" />
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>
                  Current Bill Summary
                </h3>
                <span className="tabular-nums" style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  {cart.reduce((s, i) => s + i.quantitySold, 0)} units across {cart.length} {cart.length === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="btn btn-sm"
                style={{ background: 'rgba(239, 68, 68, 0.16)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.35)' }}
              >
                Clear Bill
              </button>
            )}
          </div>
          <div style={{ padding: 20 }}>

          {/* Cart Items List */}
          {cart.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 16px',
              color: '#94a3b8',
              border: '2px dashed #e2e8f0',
              borderRadius: 8
            }}>
              <ShoppingCart size={40} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
              <p style={{ fontWeight: 500 }}>No items in current bill</p>
              <p style={{ fontSize: '0.8rem', marginTop: 4 }}>
                Search for products on the left and click "Add" to start billing.
              </p>
            </div>
          ) : (
            <div>
              <div style={{ maxHeight: '320px', overflowY: 'auto', marginBottom: 16 }}>
                {cart.map((item) => (
                  <div
                    key={item.productId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 0',
                      borderBottom: '1px solid #f1f5f9'
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        ₹{item.sellingPrice.toFixed(2)} each | Max: {item.availableStock}
                      </div>
                    </div>

                    {/* Quantity Controls */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        border: '1px solid #cbd5e1',
                        borderRadius: 6,
                        overflow: 'hidden'
                      }}>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantitySold - 1)}
                          style={{ padding: '4px 8px', background: '#f8fafc' }}
                          title="Decrease quantity"
                        >
                          <Minus size={12} />
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={item.availableStock}
                          value={item.quantitySold}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (!isNaN(val)) updateQuantity(item.productId, val);
                          }}
                          style={{
                            width: 44,
                            textAlign: 'center',
                            border: 'none',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            outline: 'none'
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantitySold + 1)}
                          style={{ padding: '4px 8px', background: '#f8fafc' }}
                          title="Increase quantity"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      {/* Line Total */}
                      <div style={{ minWidth: 70, textAlign: 'right', fontWeight: 600 }}>
                        ₹{(item.sellingPrice * item.quantitySold).toFixed(2)}
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => removeFromCart(item.productId)}
                        style={{ color: '#ef4444', padding: 4 }}
                        title="Remove product"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bill Totals Summary */}
              <div style={{
                background: '#f8fafc',
                borderRadius: 8,
                padding: '14px 16px',
                border: '1px solid #e2e8f0',
                marginBottom: 16
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.85rem' }}>
                  <span style={{ color: '#64748b' }}>Total Items:</span>
                  <span style={{ fontWeight: 600 }}>{cart.reduce((s, i) => s + i.quantitySold, 0)} units ({cart.length} lines)</span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  paddingTop: 8,
                  borderTop: '1px solid #e2e8f0'
                }}>
                  <span>Grand Total:</span>
                  <span style={{ color: '#059669' }}>₹{totalBillAmount.toFixed(2)}</span>
                </div>
              </div>

              {/* Complete Sale Button */}
              <button
                onClick={handleCompleteSale}
                disabled={completingSale}
                className="btn btn-success"
                style={{ width: '100%', padding: '14px', fontSize: '1rem', fontWeight: 600 }}
              >
                {completingSale ? 'Processing Sale...' : (
                  <>
                    <CheckCircle size={20} />
                    <span>Complete Sale (₹{totalBillAmount.toFixed(2)})</span>
                  </>
                )}
              </button>
              <p style={{ fontSize: '0.72rem', color: '#64748b', textAlign: 'center', marginTop: 8 }}>
                Stock availability is verified automatically before billing.
              </p>
            </div>
          )}
          </div>
        </div>
      </div>
      )}

      {/* Bill Receipt Modal (When sale is completed) */}
      {lastBill && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Receipt size={22} color="#059669" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Supermarket Cash Receipt</h3>
              </div>
              <button onClick={() => setLastBill(null)} className="btn btn-outline btn-sm" aria-label="Close"><X size={15} /></button>
            </div>
            <div className="modal-body" style={{ fontFamily: 'monospace' }}>
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>FRESHMART SUPERMARKET</h4>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Main Store #01</p>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>Date: {new Date().toLocaleString()}</p>
                <div style={{
                  background: '#ecfdf5',
                  padding: '6px 12px',
                  borderRadius: 6,
                  fontWeight: 700,
                  margin: '8px 0',
                  color: '#065f46'
                }}>
                  Reference: {lastBill.billReference}
                </div>
                <p style={{ fontSize: '0.75rem', color: '#64748b' }}>Cashier: {currentUser.username}</p>
              </div>

              <div style={{ borderTop: '1px dashed #cbd5e1', borderBottom: '1px dashed #cbd5e1', padding: '12px 0' }}>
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
                    {lastBill.items.map((i, idx) => (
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
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
                  NET TOTAL: ₹{lastBill.totalBillAmount.toFixed(2)}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#059669', marginTop: 4 }}>
                  Payment &amp; inventory updated
                </div>
              </div>

              <div style={{ textAlign: 'center', marginTop: 12, fontSize: '0.75rem', color: '#64748b' }}>
                Thank you for shopping with us!
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => window.print()} className="btn btn-outline btn-sm">
                <Printer size={15} />
                <span>Print Bill</span>
              </button>
              <button onClick={() => setLastBill(null)} className="btn btn-primary btn-sm">
                Close & Next Customer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recent Completed Bills by Cashier */}
      {activeTab === 'history' && (
      <div className="card" style={{ padding: 20 }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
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
              {recentSales.map((s) => (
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
      )}
    </div>
    </SidebarLayout>
  );
}
