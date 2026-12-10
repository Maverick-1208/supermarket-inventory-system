import React, { useState, useEffect } from 'react';
import { 
  Package, 
  AlertTriangle, 
  PlusCircle, 
  Layers, 
  Truck, 
  RefreshCw, 
  Search, 
  Edit3, 
  Power, 
  CheckCircle, 
  AlertCircle,
  Tag,
  Trash2
} from 'lucide-react';
import { api } from '../services/api';

const getTodayDate = () => new Date().toISOString().slice(0, 10);

export default function InventoryHome({ currentUser }) {
  const [activeTab, setActiveTab] = useState('low-stock'); // 'low-stock', 'products', 'categories', 'purchases'
  
  // Data states
  const [products, setProducts] = useState([]);
  const [lowStockList, setLowStockList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [modalError, setModalError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Search, Filter & Sort
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortOption, setSortOption] = useState('name:asc');

  // Modal States
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  // Forms
  const [purchaseForm, setPurchaseForm] = useState({
    product_id: '',
    product_name: '',
    quantity_received: '',
    unit_cost: '',
    supplier_name: '',
    purchase_date: getTodayDate()
  });

  const [productForm, setProductForm] = useState({
    isEdit: false,
    product_id: '',
    name: '',
    category_id: '',
    selling_price: '',
    stock_quantity: 0,
    reorder_level: 10
  });

  const [categoryNameInput, setCategoryNameInput] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  // Load all initial data
  const loadData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [sortKey, sortDir] = sortOption.split(':');
      const [prodRes, lowRes, catRes, purRes] = await Promise.all([
        api.getProducts({ includeInactive: 'true', sortKey, sortDir }),
        api.getLowStock(),
        api.getCategories(),
        api.getPurchases({ limit: 25 })
      ]);

      setProducts(prodRes.data || []);
      setLowStockList(lowRes.data || []);
      setCategories(catRes.data || []);
      setPurchases(purRes.data || []);
    } catch (err) {
      setErrorMsg('Failed to load inventory data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [sortOption]);

  // Quick Open Purchase Modal for a specific Low-Stock Product
  const openRestockModal = (product) => {
    setErrorMsg('');
    setModalError('');
    setSuccessMsg('');
    setPurchaseForm({
      product_id: product.product_id,
      product_name: product.name,
      quantity_received: Math.max(10, (product.reorder_level * 2) - product.stock_quantity),
      unit_cost: (Number(product.selling_price) * 0.75).toFixed(2),
      supplier_name: '',
      purchase_date: getTodayDate()
    });
    setShowPurchaseModal(true);
  };

  // Submit Purchase
  const handlePurchaseSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setModalError('');
    setSuccessMsg('');

    try {
      const res = await api.recordPurchase({
        product_id: purchaseForm.product_id,
        quantity_received: purchaseForm.quantity_received,
        unit_cost: purchaseForm.unit_cost,
        supplier_name: purchaseForm.supplier_name,
        purchase_date: purchaseForm.purchase_date
      });

      setSuccessMsg(`${res.message} Updated stock: ${res.data.updatedStock} units.`);
      setShowPurchaseModal(false);
      await loadData();
    } catch (err) {
      setModalError(err.message || 'Failed to record purchase.');
    }
  };

  // Submit Add or Edit Product
  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setModalError('');
    setSuccessMsg('');

    try {
      if (productForm.isEdit) {
        await api.updateProduct(productForm.product_id, {
          name: productForm.name,
          category_id: productForm.category_id,
          selling_price: productForm.selling_price,
          reorder_level: productForm.reorder_level
        });
        setSuccessMsg(`Product "${productForm.name}" updated successfully.`);
      } else {
        await api.createProduct({
          product_id: productForm.product_id,
          name: productForm.name,
          category_id: productForm.category_id,
          selling_price: productForm.selling_price,
          stock_quantity: productForm.stock_quantity,
          reorder_level: productForm.reorder_level
        });
        setSuccessMsg(`New product "${productForm.name}" added to supermarket catalogue.`);
      }

      setShowProductModal(false);
      await loadData();
    } catch (err) {
      setModalError(err.message || 'Failed to save product.');
    }
  };

  // Toggle Deactivate Product (FR-02)
  const handleToggleDeactivate = async (productId) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.toggleDeactivateProduct(productId);
      setSuccessMsg(res.message);
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update product state.');
    }
  };

  // Submit Category
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    setErrorMsg('');
    if (!categoryNameInput.trim()) {
      setModalError('Category name cannot be empty.');
      return;
    }

    try {
      if (editingCategoryId) {
        await api.updateCategory(editingCategoryId, categoryNameInput.trim());
        setSuccessMsg('Category updated successfully.');
      } else {
        await api.createCategory(categoryNameInput.trim());
        setSuccessMsg('Category created successfully.');
      }
      setCategoryNameInput('');
      setEditingCategoryId(null);
      setShowCategoryModal(false);
      await loadData();
    } catch (err) {
      setModalError(err.message || 'Failed to save category.');
    }
  };

  // Delete Category (FR-03: prevents deletion when linked to existing products)
  const handleDeleteCategory = async (category) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.deleteCategory(category.category_id);
      setSuccessMsg(res.message);
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Cannot delete category.');
    }
  };

  // Filtered Products for Tab 2
  const filteredProducts = products.filter(p => {
    const matchesSearch = !productSearch || 
      p.name.toLowerCase().includes(productSearch.toLowerCase()) || 
      p.product_id.toLowerCase().includes(productSearch.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || p.category_id === parseInt(categoryFilter);
    return matchesSearch && matchesCategory;
  });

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
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
            Inventory & Replenishment Desk
          </h2>
          <p style={{ fontSize: '0.825rem', color: '#64748b' }}>
            Logged in as <strong>{currentUser.username}</strong> | Manage catalog, monitor reorder levels, and record supplier purchases.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => {
              setModalError('');
              setPurchaseForm({
                product_id: products[0]?.product_id || '',
                product_name: products[0]?.name || '',
                quantity_received: 20,
                unit_cost: 30,
                supplier_name: '',
                purchase_date: getTodayDate()
              });
              setShowPurchaseModal(true);
            }}
            className="btn btn-primary btn-sm"
          >
            <Truck size={15} />
            <span>Record Received Purchase</span>
          </button>

          <button
            onClick={() => {
              setModalError('');
              setProductForm({
                isEdit: false,
                product_id: '',
                name: '',
                category_id: categories[0]?.category_id || '',
                selling_price: '',
                stock_quantity: 0,
                reorder_level: 10
              });
              setShowProductModal(true);
            }}
            className="btn btn-outline btn-sm"
          >
            <PlusCircle size={15} />
            <span>Add Product</span>
          </button>

          <button onClick={loadData} className="btn btn-outline btn-sm">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
            <Package size={24} />
          </div>
          <div className="kpi-content">
            <h4>Total Products</h4>
            <div className="kpi-value">{products.length}</div>
          </div>
        </div>

        <div className="kpi-card" style={{ borderColor: lowStockList.length > 0 ? '#fde68a' : '#e2e8f0', background: lowStockList.length > 0 ? '#fffbeb' : '#ffffff' }}>
          <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-content">
            <h4>Low-Stock Alerts</h4>
            <div className="kpi-value" style={{ color: lowStockList.length > 0 ? '#d97706' : '#0f172a' }}>
              {lowStockList.length} Items
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
            <Layers size={24} />
          </div>
          <div className="kpi-content">
            <h4>Categories</h4>
            <div className="kpi-value">{categories.length}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <Truck size={24} />
          </div>
          <div className="kpi-content">
            <h4>Inward Purchases</h4>
            <div className="kpi-value">{purchases.length} Records</div>
          </div>
        </div>
      </div>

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
          <div>{errorMsg}</div>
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

      {/* Interactive Tabs */}
      <div className="card" style={{ padding: 20 }}>
        <div className="tabs-nav">
          <button
            onClick={() => setActiveTab('low-stock')}
            className={`tab-btn ${activeTab === 'low-stock' ? 'active' : ''}`}
          >
            <AlertTriangle size={16} />
            <span>Low-Stock Alerts</span>
            {lowStockList.length > 0 && (
              <span className="badge badge-low-stock" style={{ padding: '1px 6px', fontSize: '0.7rem' }}>
                {lowStockList.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
          >
            <Package size={16} />
            <span>Product Catalog</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
          >
            <Tag size={16} />
            <span>Category Management</span>
          </button>

          <button
            onClick={() => setActiveTab('purchases')}
            className={`tab-btn ${activeTab === 'purchases' ? 'active' : ''}`}
          >
            <Truck size={16} />
            <span>Purchase History</span>
          </button>
        </div>

        {/* TAB 1: LOW-STOCK ALERTS */}
        {activeTab === 'low-stock' && (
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
                            onClick={() => openRestockModal(item)}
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
        )}

        {/* TAB 2: PRODUCT MANAGEMENT */}
        {activeTab === 'products' && (
          <div>
            {/* Search and Filters */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }}>
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: 38 }}
                  placeholder="Filter by product name or code..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                />
              </div>

              <select
                className="form-control"
                style={{ width: 'auto', minWidth: 160 }}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
                ))}
              </select>

              <select
                className="form-control"
                style={{ width: 'auto', minWidth: 175 }}
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
                title="Sort product catalog"
              >
                <option value="name:asc">Sort: Name (A–Z)</option>
                <option value="name:desc">Sort: Name (Z–A)</option>
                <option value="stock_quantity:asc">Sort: Stock (Low to High)</option>
                <option value="stock_quantity:desc">Sort: Stock (High to Low)</option>
                <option value="selling_price:asc">Sort: Price (Low to High)</option>
                <option value="selling_price:desc">Sort: Price (High to Low)</option>
              </select>

              <button
                onClick={() => {
                  setModalError('');
                  setProductForm({
                    isEdit: false,
                    product_id: '',
                    name: '',
                    category_id: categories[0]?.category_id || '',
                    selling_price: '',
                    stock_quantity: 0,
                    reorder_level: 10
                  });
                  setShowProductModal(true);
                }}
                className="btn btn-primary"
              >
                <PlusCircle size={16} />
                <span>New Product</span>
              </button>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Selling Price</th>
                    <th>Current Stock</th>
                    <th>Reorder Level</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const isLow = Number(p.stock_quantity) <= Number(p.reorder_level);
                    const isActive = p.is_active === 1;

                    return (
                      <tr key={p.product_id} style={{ opacity: isActive ? 1 : 0.6 }}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{p.product_id}</td>
                        <td style={{ fontWeight: 600 }}>{p.name}</td>
                        <td>{p.category_name}</td>
                        <td>₹{Number(p.selling_price).toFixed(2)}</td>
                        <td style={{ fontWeight: 600 }}>{p.stock_quantity}</td>
                        <td>{p.reorder_level}</td>
                        <td>
                          {!isActive ? (
                            <span className="badge" style={{ background: '#f1f5f9', color: '#64748b' }}>Deactivated</span>
                          ) : isLow ? (
                            <span className="badge badge-low-stock">Low Stock</span>
                          ) : (
                            <span className="badge badge-sufficient">In Stock</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              onClick={() => {
                                setModalError('');
                                setProductForm({
                                  isEdit: true,
                                  product_id: p.product_id,
                                  name: p.name,
                                  category_id: p.category_id,
                                  selling_price: p.selling_price,
                                  stock_quantity: p.stock_quantity,
                                  reorder_level: p.reorder_level
                                });
                                setShowProductModal(true);
                              }}
                              className="btn btn-outline btn-sm"
                              title="Edit product details"
                            >
                              <Edit3 size={13} />
                              <span>Edit</span>
                            </button>

                            <button
                              onClick={() => handleToggleDeactivate(p.product_id)}
                              className="btn btn-outline btn-sm"
                              style={{ color: isActive ? '#dc2626' : '#059669' }}
                              title={isActive ? 'Deactivate product' : 'Reactivate product'}
                            >
                              <Power size={13} />
                              <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: CATEGORY MANAGEMENT */}
        {activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>
                  Supermarket Product Categories
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Organize supermarket inventory into standardized classification groups.
                </p>
              </div>

              <button
                onClick={() => {
                  setModalError('');
                  setCategoryNameInput('');
                  setEditingCategoryId(null);
                  setShowCategoryModal(true);
                }}
                className="btn btn-primary btn-sm"
              >
                <PlusCircle size={15} />
                <span>Add Category</span>
              </button>
            </div>

            <div className="table-container" style={{ maxWidth: 850 }}>
              <table>
                <thead>
                  <tr>
                    <th>Category ID</th>
                    <th>Category Name</th>
                    <th>Active Products Count</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.category_id}>
                      <td style={{ fontFamily: 'monospace' }}>#{c.category_id}</td>
                      <td style={{ fontWeight: 600 }}>{c.category_name}</td>
                      <td>
                        <span className="badge badge-inventory">{c.product_count || 0} products</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            onClick={() => {
                              setModalError('');
                              setEditingCategoryId(c.category_id);
                              setCategoryNameInput(c.category_name);
                              setShowCategoryModal(true);
                            }}
                            className="btn btn-outline btn-sm"
                          >
                            <Edit3 size={13} />
                            <span>Rename</span>
                          </button>

                          <button
                            onClick={() => handleDeleteCategory(c)}
                            className="btn btn-outline btn-sm"
                            style={{ color: '#dc2626', borderColor: '#fecaca' }}
                            title="Delete category (blocked if linked to products)"
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: PURCHASES HISTORY */}
        {activeTab === 'purchases' && (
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

              <button
                onClick={() => {
                  setModalError('');
                  setPurchaseForm({
                    product_id: products[0]?.product_id || '',
                    product_name: products[0]?.name || '',
                    quantity_received: 20,
                    unit_cost: 30,
                    supplier_name: '',
                    purchase_date: getTodayDate()
                  });
                  setShowPurchaseModal(true);
                }}
                className="btn btn-primary btn-sm"
              >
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
                    <th>Supplier (Text)</th>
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
        )}
      </div>

      {/* MODAL: Record Received Purchase */}
      {showPurchaseModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Truck size={20} color="#2563eb" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                  Record Incoming Stock Purchase
                </h3>
              </div>
              <button onClick={() => setShowPurchaseModal(false)} className="btn btn-outline btn-sm">✕</button>
            </div>

            <form onSubmit={handlePurchaseSubmit}>
              <div className="modal-body">
                {modalError && (
                  <div style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#dc2626',
                    padding: '10px 12px',
                    borderRadius: 6,
                    fontSize: '0.825rem',
                    marginBottom: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}>
                    <AlertCircle size={16} style={{ flexShrink: 0 }} />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label>Select Product to Restock</label>
                  <select
                    className="form-control"
                    value={purchaseForm.product_id}
                    onChange={(e) => {
                      const sel = products.find(p => p.product_id === e.target.value);
                      setPurchaseForm({
                        ...purchaseForm,
                        product_id: e.target.value,
                        product_name: sel?.name || ''
                      });
                    }}
                    required
                  >
                    {products.filter(p => p.is_active === 1).map((p) => (
                      <option key={p.product_id} value={p.product_id}>
                        {p.name} ({p.product_id}) — Current Stock: {p.stock_quantity}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label>Quantity Received (Units)</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control"
                      value={purchaseForm.quantity_received}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity_received: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Unit Cost (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      className="form-control"
                      value={purchaseForm.unit_cost}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, unit_cost: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.7fr', gap: 12 }}>
                  <div className="form-group">
                    <label>Supplier / Distributor Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Modern Bakery Supplies Ltd."
                      value={purchaseForm.supplier_name}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier_name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Purchase Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={purchaseForm.purchase_date || getTodayDate()}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, purchase_date: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <small style={{ fontSize: '0.75rem', color: '#64748b', marginTop: -8, marginBottom: 12, display: 'block' }}>
                  Enter the supplier or distributor name for this delivery.
                </small>

                <div style={{
                  background: '#f8fafc',
                  padding: '10px 14px',
                  borderRadius: 6,
                  border: '1px solid #e2e8f0',
                  fontSize: '0.8rem'
                }}>
                  <div>Total Inward Cost: <strong>₹{((Number(purchaseForm.quantity_received) || 0) * (Number(purchaseForm.unit_cost) || 0)).toFixed(2)}</strong></div>
                  <div style={{ color: '#059669', marginTop: 2 }}>
                    ✓ Stock quantity will increase automatically upon saving.
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowPurchaseModal(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <CheckCircle size={16} />
                  <span>Confirm Purchase Entry</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add / Edit Product */}
      {showProductModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Package size={20} color="#2563eb" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                  {productForm.isEdit ? `Edit Product: ${productForm.product_id}` : 'Create New Supermarket Product'}
                </h3>
              </div>
              <button onClick={() => setShowProductModal(false)} className="btn btn-outline btn-sm">✕</button>
            </div>

            <form onSubmit={handleProductSubmit}>
              <div className="modal-body">
                {modalError && (
                  <div style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#dc2626',
                    padding: '10px 12px',
                    borderRadius: 6,
                    fontSize: '0.825rem',
                    marginBottom: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}>
                    <AlertCircle size={16} style={{ flexShrink: 0 }} />
                    <span>{modalError}</span>
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                  <div className="form-group">
                    <label>Product ID</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. P013"
                      value={productForm.product_id}
                      onChange={(e) => setProductForm({ ...productForm, product_id: e.target.value })}
                      disabled={productForm.isEdit}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Product Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Green Tea 25 Bags"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select
                    className="form-control"
                    value={productForm.category_id}
                    onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })}
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.category_id} value={c.category_id}>
                        {c.category_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label>Selling Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      className="form-control"
                      value={productForm.selling_price}
                      onChange={(e) => setProductForm({ ...productForm, selling_price: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Reorder Threshold Level</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      value={productForm.reorder_level}
                      onChange={(e) => setProductForm({ ...productForm, reorder_level: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {!productForm.isEdit && (
                  <div className="form-group">
                    <label>Initial Opening Stock Quantity</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      value={productForm.stock_quantity}
                      onChange={(e) => setProductForm({ ...productForm, stock_quantity: e.target.value })}
                      required
                    />
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowProductModal(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {productForm.isEdit ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Category Add / Edit */}
      {showCategoryModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                {editingCategoryId ? 'Rename Category' : 'Create New Category'}
              </h3>
              <button onClick={() => setShowCategoryModal(false)} className="btn btn-outline btn-sm">✕</button>
            </div>

            <form onSubmit={handleCategorySubmit}>
              <div className="modal-body">
                {modalError && (
                  <div style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#dc2626',
                    padding: '10px 12px',
                    borderRadius: 6,
                    fontSize: '0.825rem',
                    marginBottom: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}>
                    <AlertCircle size={16} style={{ flexShrink: 0 }} />
                    <span>{modalError}</span>
                  </div>
                )}
                <div className="form-group">
                  <label>Category Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Bakery & Snacks"
                    value={categoryNameInput}
                    onChange={(e) => setCategoryNameInput(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowCategoryModal(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCategoryId ? 'Update Category' : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
