import React from 'react';
import { Truck, Package, AlertCircle, X } from 'lucide-react';

function ModalShell({ isOpen, title, icon, maxWidth, onClose, onSubmit, error, submitLabel, children }) {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay">
      <div className="modal-content" style={maxWidth ? { maxWidth } : undefined}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {icon}
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{title}</h3>
          </div>
          <button type="button" onClick={onClose} className="btn btn-outline btn-sm" aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 12px', borderRadius: 6, fontSize: '0.825rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            {children}
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
            <button type="submit" className="btn btn-primary">{submitLabel}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="form-group">
      <label>{label}</label>
      {children}
    </div>
  );
}

export function PurchaseModal({ isOpen, onClose, onSubmit, purchaseForm, setPurchaseForm, products, modalError, defaultDate }) {
  const setVal = (key) => (e) => setPurchaseForm({ ...purchaseForm, [key]: e.target.value });
  const totalCost = ((Number(purchaseForm.quantity_received) || 0) * (Number(purchaseForm.unit_cost) || 0)).toFixed(2);

  return (
    <ModalShell
      isOpen={isOpen}
      title="Record Incoming Stock Purchase"
      icon={<Truck size={18} color="#2563eb" />}
      onClose={onClose}
      onSubmit={onSubmit}
      error={modalError}
      submitLabel="Confirm Purchase Entry"
    >
      <Field label="Product to Restock">
        <select
          className="form-control"
          value={purchaseForm.product_id}
          onChange={(e) => {
            const sel = products.find((p) => p.product_id === e.target.value);
            setPurchaseForm({ ...purchaseForm, product_id: e.target.value, product_name: sel?.name || '' });
          }}
          required
        >
          {products.filter((p) => p.is_active === 1).map((p) => (
            <option key={p.product_id} value={p.product_id}>
              {p.name} ({p.product_id}) — Stock: {p.stock_quantity}
            </option>
          ))}
        </select>
      </Field>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Quantity Received">
          <input type="number" min="1" className="form-control" value={purchaseForm.quantity_received} onChange={setVal('quantity_received')} required />
        </Field>
        <Field label="Unit Cost (₹)">
          <input type="number" step="0.01" min="0.01" className="form-control" value={purchaseForm.unit_cost} onChange={setVal('unit_cost')} required />
        </Field>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.7fr', gap: 12 }}>
        <Field label="Supplier Name">
          <input type="text" className="form-control" placeholder="Supplier / Distributor" value={purchaseForm.supplier_name} onChange={setVal('supplier_name')} required />
        </Field>
        <Field label="Purchase Date">
          <input type="date" className="form-control" value={purchaseForm.purchase_date || defaultDate} onChange={setVal('purchase_date')} required />
        </Field>
      </div>

      <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: '0.82rem' }}>
        Total Inward Cost: <strong>₹{totalCost}</strong>
      </div>
    </ModalShell>
  );
}

export function ProductModal({ isOpen, onClose, onSubmit, productForm, setProductForm, categories, modalError }) {
  const setVal = (key) => (e) => setProductForm({ ...productForm, [key]: e.target.value });

  return (
    <ModalShell
      isOpen={isOpen}
      title={productForm.isEdit ? `Edit Product: ${productForm.product_id}` : 'Add New Product'}
      icon={<Package size={18} color="#2563eb" />}
      onClose={onClose}
      onSubmit={onSubmit}
      error={modalError}
      submitLabel={productForm.isEdit ? 'Save Changes' : 'Create Product'}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
        <Field label="Product ID">
          <input type="text" className="form-control" placeholder="BB0200" value={productForm.product_id} onChange={setVal('product_id')} disabled={productForm.isEdit} required />
        </Field>
        <Field label="Product Name">
          <input type="text" className="form-control" placeholder="Product name" value={productForm.name} onChange={setVal('name')} required />
        </Field>
      </div>

      <Field label="Category">
        <select className="form-control" value={productForm.category_id} onChange={setVal('category_id')} required>
          {categories.map((c) => (
            <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
          ))}
        </select>
      </Field>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Selling Price (₹)">
          <input type="number" step="0.01" min="0.01" className="form-control" value={productForm.selling_price} onChange={setVal('selling_price')} required />
        </Field>
        <Field label="Reorder Level">
          <input type="number" min="0" className="form-control" value={productForm.reorder_level} onChange={setVal('reorder_level')} required />
        </Field>
      </div>

      {!productForm.isEdit && (
        <Field label="Opening Stock Quantity">
          <input type="number" min="0" className="form-control" value={productForm.stock_quantity} onChange={setVal('stock_quantity')} required />
        </Field>
      )}
    </ModalShell>
  );
}

export function CategoryModal({ isOpen, onClose, onSubmit, editingCategoryId, categoryNameInput, setCategoryNameInput, modalError }) {
  return (
    <ModalShell
      isOpen={isOpen}
      title={editingCategoryId ? 'Rename Category' : 'Add Category'}
      maxWidth={420}
      onClose={onClose}
      onSubmit={onSubmit}
      error={modalError}
      submitLabel={editingCategoryId ? 'Update' : 'Add'}
    >
      <Field label="Category Name">
        <input
          type="text"
          className="form-control"
          placeholder="Category name"
          value={categoryNameInput}
          onChange={(e) => setCategoryNameInput(e.target.value)}
          required
        />
      </Field>
    </ModalShell>
  );
}
