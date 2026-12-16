import React, { useState, useEffect } from 'react';
import {
  Package,
  AlertTriangle,
  PlusCircle,
  Layers,
  Truck,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Tag
} from 'lucide-react';
import SidebarLayout from './SidebarLayout';
import LowStockPanel from './inventory/LowStockPanel';
import ProductCatalogPanel from './inventory/ProductCatalogPanel';
import CategoryPanel from './inventory/CategoryPanel';
import PurchaseHistoryPanel from './inventory/PurchaseHistoryPanel';
import { PurchaseModal, ProductModal, CategoryModal } from './inventory/InventoryModals';
import { api } from '../services/api';

const getTodayDate = () => new Date().toISOString().slice(0, 10);

export default function InventoryHome({ currentUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('low-stock');

  const [products, setProducts] = useState([]);
  const [lowStockList, setLowStockList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [modalError, setModalError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortOption, setSortOption] = useState('name:asc');

  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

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

  const openPurchaseModal = (product = null) => {
    setErrorMsg('');
    setModalError('');
    setSuccessMsg('');
    if (product) {
      setPurchaseForm({
        product_id: product.product_id,
        product_name: product.name,
        quantity_received: Math.max(10, (product.reorder_level * 2) - product.stock_quantity),
        unit_cost: (Number(product.selling_price) * 0.75).toFixed(2),
        supplier_name: '',
        purchase_date: getTodayDate()
      });
    } else {
      setPurchaseForm({
        product_id: products[0]?.product_id || '',
        product_name: products[0]?.name || '',
        quantity_received: 20,
        unit_cost: 30,
        supplier_name: '',
        purchase_date: getTodayDate()
      });
    }
    setShowPurchaseModal(true);
  };

  const openCreateProductModal = () => {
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
  };

  const openEditProductModal = (p) => {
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
  };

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

  // Toggle product active/inactive status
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

  // Delete category (blocked if linked to any products)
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

  const filteredProducts = products.filter((p) => {
    const matchesSearch = !productSearch ||
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.product_id.toLowerCase().includes(productSearch.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || p.category_id === parseInt(categoryFilter, 10);
    return matchesSearch && matchesCategory;
  });

  const navItems = [
    { key: 'low-stock', label: 'Low-Stock Alerts', icon: <AlertTriangle size={18} />, badge: lowStockList.length },
    { key: 'products', label: 'Product Catalog', icon: <Package size={18} /> },
    { key: 'categories', label: 'Category Management', icon: <Tag size={18} /> },
    { key: 'purchases', label: 'Purchase History', icon: <Truck size={18} /> }
  ];

  const pageTitles = {
    'low-stock': { title: 'Low-Stock & Reorder Alerts', sub: 'Products at or below their minimum stock threshold' },
    'products': { title: 'Product Catalog', sub: 'Search, filter, add, edit, or deactivate store products' },
    'categories': { title: 'Category Management', sub: 'Organize supermarket inventory into product categories' },
    'purchases': { title: 'Purchase History', sub: 'All recorded supplier deliveries and stock-in entries' }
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
        <>
          <button onClick={() => openPurchaseModal(null)} className="btn btn-primary btn-sm">
            <Truck size={15} />
            <span>Record Purchase</span>
          </button>

          <button onClick={openCreateProductModal} className="btn btn-outline btn-sm">
            <PlusCircle size={15} />
            <span>Add Product</span>
          </button>

          <button onClick={loadData} className="btn btn-outline btn-sm">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* KPI Overview Grid */}
        <div className="kpi-grid" style={{ marginBottom: 0 }}>
          <div className="kpi-card">
            <div className="kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <Package size={24} />
            </div>
            <div className="kpi-content">
              <h4>Total Products</h4>
              <div className="kpi-value">{products.length}</div>
            </div>
          </div>

          <div
            className="kpi-card"
            style={{
              borderColor: lowStockList.length > 0 ? '#fde68a' : '#e2e8f0',
              background: lowStockList.length > 0 ? '#fffbeb' : '#ffffff'
            }}
          >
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

        {/* Quick 3-Step Replenishment Guide */}
        <div className="guide-strip">
          <button
            type="button"
            className={`guide-step ${activeTab === 'low-stock' ? 'active' : ''}`}
            onClick={() => setActiveTab('low-stock')}
          >
            <span className="guide-step-num">1</span>
            <div>
              <div className="guide-step-title">Check Low-Stock Items</div>
              <div className="guide-step-desc">Review products at or below reorder level</div>
            </div>
          </button>

          <button
            type="button"
            className="guide-step"
            onClick={() => openPurchaseModal(null)}
          >
            <span className="guide-step-num">2</span>
            <div>
              <div className="guide-step-title">Record Supplier Delivery</div>
              <div className="guide-step-desc">Enter received quantity to increase stock</div>
            </div>
          </button>

          <button
            type="button"
            className={`guide-step ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <span className="guide-step-num">3</span>
            <div>
              <div className="guide-step-title">Keep Catalog Updated</div>
              <div className="guide-step-desc">Adjust prices, reorder levels, or categories</div>
            </div>
          </button>
        </div>

        {/* Active Panel */}
        <div className="card" style={{ padding: 20 }}>
          {activeTab === 'low-stock' && (
            <LowStockPanel lowStockList={lowStockList} onRestock={openPurchaseModal} />
          )}

          {activeTab === 'products' && (
            <ProductCatalogPanel
              products={filteredProducts}
              categories={categories}
              productSearch={productSearch}
              onSearchChange={setProductSearch}
              categoryFilter={categoryFilter}
              onCategoryChange={setCategoryFilter}
              sortOption={sortOption}
              onSortChange={setSortOption}
              onAddProduct={openCreateProductModal}
              onEditProduct={openEditProductModal}
              onToggleDeactivate={handleToggleDeactivate}
            />
          )}

          {activeTab === 'categories' && (
            <CategoryPanel
              categories={categories}
              onAddCategory={() => {
                setModalError('');
                setCategoryNameInput('');
                setEditingCategoryId(null);
                setShowCategoryModal(true);
              }}
              onRenameCategory={(c) => {
                setModalError('');
                setEditingCategoryId(c.category_id);
                setCategoryNameInput(c.category_name);
                setShowCategoryModal(true);
              }}
              onDeleteCategory={handleDeleteCategory}
            />
          )}

          {activeTab === 'purchases' && (
            <PurchaseHistoryPanel
              purchases={purchases}
              onRecordNew={() => openPurchaseModal(null)}
            />
          )}
        </div>

        <PurchaseModal
          isOpen={showPurchaseModal}
          onClose={() => setShowPurchaseModal(false)}
          onSubmit={handlePurchaseSubmit}
          purchaseForm={purchaseForm}
          setPurchaseForm={setPurchaseForm}
          products={products}
          modalError={modalError}
          defaultDate={getTodayDate()}
        />

        <ProductModal
          isOpen={showProductModal}
          onClose={() => setShowProductModal(false)}
          onSubmit={handleProductSubmit}
          productForm={productForm}
          setProductForm={setProductForm}
          categories={categories}
          modalError={modalError}
        />

        <CategoryModal
          isOpen={showCategoryModal}
          onClose={() => setShowCategoryModal(false)}
          onSubmit={handleCategorySubmit}
          editingCategoryId={editingCategoryId}
          categoryNameInput={categoryNameInput}
          setCategoryNameInput={setCategoryNameInput}
          modalError={modalError}
        />
      </div>
    </SidebarLayout>
  );
}
