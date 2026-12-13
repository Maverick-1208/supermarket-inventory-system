import React from 'react';
import { Truck, Package, CheckCircle, AlertCircle, X } from 'lucide-react';

function ModalErrorBanner({ message }) {
  if (!message) return null;
  return (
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
      <span>{message}</span>
    </div>
  );
}

export function PurchaseModal({
  isOpen,
  onClose,
  onSubmit,
  purchaseForm,
  setPurchaseForm,
  products,
  modalError,
  defaultDate
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Truck size={20} color="#2563eb" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
              Record Incoming Stock Purchase
            </h3>
          </div>
          <button onClick={onClose} className="btn btn-outline btn-sm" aria-label="Close"><X size={15} /></button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            <ModalErrorBanner message={modalError} />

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
                  placeholder="e.g. Metro Cash & Carry India"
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
                  value={purchaseForm.purchase_date || defaultDate}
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
                Stock quantity will increase automatically upon saving.
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
            <button type="submit" className="btn btn-primary">
              <CheckCircle size={16} />
              <span>Confirm Purchase Entry</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProductModal({
  isOpen,
  onClose,
  onSubmit,
  productForm,
  setProductForm,
  categories,
  modalError
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Package size={20} color="#2563eb" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
              {productForm.isEdit ? `Edit Product: ${productForm.product_id}` : 'Create New Supermarket Product'}
            </h3>
          </div>
          <button onClick={onClose} className="btn btn-outline btn-sm" aria-label="Close"><X size={15} /></button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            <ModalErrorBanner message={modalError} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
              <div className="form-group">
                <label>Product ID</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. BB0200"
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
                  placeholder="e.g. Tata Tea Gold 500g"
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
                  <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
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
            <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
            <button type="submit" className="btn btn-primary">
              {productForm.isEdit ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CategoryModal({
  isOpen,
  onClose,
  onSubmit,
  editingCategoryId,
  categoryNameInput,
  setCategoryNameInput,
  modalError
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
            {editingCategoryId ? 'Rename Category' : 'Create New Category'}
          </h3>
          <button onClick={onClose} className="btn btn-outline btn-sm" aria-label="Close"><X size={15} /></button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            <ModalErrorBanner message={modalError} />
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
            <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
            <button type="submit" className="btn btn-primary">
              {editingCategoryId ? 'Update Category' : 'Add Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
