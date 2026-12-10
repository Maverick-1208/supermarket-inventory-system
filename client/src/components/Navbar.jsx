import React from 'react';
import { 
  ShoppingCart, 
  Package, 
  LogOut, 
  Store, 
  ShieldCheck
} from 'lucide-react';

export default function Navbar({ currentUser, onLogout }) {
  if (!currentUser) return null;

  const getRoleBadge = (role) => {
    switch (role) {
      case 'STORE_MANAGER':
        return <span className="badge badge-manager"><ShieldCheck size={13} /> Store Manager</span>;
      case 'INVENTORY_STAFF':
        return <span className="badge badge-inventory"><Package size={13} /> Inventory Staff</span>;
      case 'CASHIER':
        return <span className="badge badge-cashier"><ShoppingCart size={13} /> Cashier / Sales</span>;
      default:
        return <span className="badge">{role}</span>;
    }
  };

  return (
    <header style={{
      background: '#ffffff',
      borderBottom: '1px solid #e2e8f0',
      padding: '0 24px',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{
        maxWidth: 1400,
        margin: '0 auto',
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Brand & System Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff'
          }}>
            <Store size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
              SmartMarket
            </h1>
            <p style={{ fontSize: '0.75rem', color: '#64748b' }}>
              Inventory & Replenishment Management System
            </p>
          </div>
        </div>

        {/* Active Staff Session & Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
              {currentUser.username}
            </div>
            <div>{getRoleBadge(currentUser.role)}</div>
          </div>

          <button
            onClick={onLogout}
            className="btn btn-outline btn-sm"
            style={{ color: '#dc2626', borderColor: '#fecaca', padding: '7px 12px' }}
            title="Log out of your session"
          >
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
