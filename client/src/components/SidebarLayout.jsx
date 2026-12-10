import React, { useState } from 'react';
import { Store, LogOut, Menu, X, ShieldCheck, Package, ShoppingCart } from 'lucide-react';

export default function SidebarLayout({
  currentUser,
  onLogout,
  navItems,
  activeKey,
  onSelectNav,
  pageTitle,
  pageSubtitle,
  headerActions,
  children
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const getRoleLabel = (role) => {
    switch (role) {
      case 'STORE_MANAGER':
        return { text: 'Store Manager', icon: <ShieldCheck size={12} />, bg: 'rgba(168, 85, 247, 0.18)', color: '#e9d5ff' };
      case 'INVENTORY_STAFF':
        return { text: 'Inventory Officer', icon: <Package size={12} />, bg: 'rgba(59, 130, 246, 0.18)', color: '#bfdbfe' };
      case 'CASHIER':
        return { text: 'Cashier / POS', icon: <ShoppingCart size={12} />, bg: 'rgba(16, 185, 129, 0.18)', color: '#a7f3d0' };
      default:
        return { text: role, icon: null, bg: 'rgba(148, 163, 184, 0.2)', color: '#e2e8f0' };
    }
  };

  const roleMeta = getRoleLabel(currentUser.role);
  const initials = (currentUser.username || 'U').slice(0, 2).toUpperCase();

  const handleNavClick = (key) => {
    onSelectNav(key);
    setMobileOpen(false);
  };

  return (
    <div className="app-shell">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="sidebar-backdrop no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Contrasting Dark Sidebar */}
      <aside className={`sidebar no-print ${mobileOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 9,
              background: '#10b981',
              color: '#052e16',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Store size={20} strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ fontSize: '1.08rem', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                FreshMart
              </div>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                Main Store #01
              </div>
            </div>
          </div>

          <button
            className="sidebar-close-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const isActive = activeKey === item.key;
            return (
              <button
                key={item.key}
                onClick={() => handleNavClick(item.key)}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              >
                <span className="sidebar-nav-icon">{item.icon}</span>
                <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span style={{
                    background: isActive ? '#052e16' : '#f59e0b',
                    color: isActive ? '#34d399' : '#0f172a',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '1px 7px',
                    borderRadius: 999
                  }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom User Profile & Logout */}
        <div className="sidebar-footer">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 12
          }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: '#1e293b',
              border: '1px solid #334155',
              color: '#f8fafc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.82rem',
              fontWeight: 700,
              flexShrink: 0
            }}>
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{
                fontSize: '0.88rem',
                fontWeight: 600,
                color: '#f8fafc',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {currentUser.username}
              </div>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: '0.68rem',
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: 999,
                background: roleMeta.bg,
                color: roleMeta.color,
                marginTop: 2
              }}>
                {roleMeta.icon}
                <span>{roleMeta.text}</span>
              </span>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="sidebar-logout-btn"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="workspace-main">
        {/* Clean Top Header Bar */}
        <header className="workspace-topbar no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.25 }}>
                {pageTitle}
              </h2>
              {pageSubtitle && (
                <p style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  {pageSubtitle}
                </p>
              )}
            </div>
          </div>

          {headerActions && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {headerActions}
            </div>
          )}
        </header>

        {/* Scrollable Workspace Body */}
        <main className="workspace-body">
          {children}
        </main>
      </div>
    </div>
  );
}
