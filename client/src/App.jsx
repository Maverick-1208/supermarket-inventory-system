import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LoginPage from './components/LoginPage';
import CashierHome from './components/CashierHome';
import InventoryHome from './components/InventoryHome';
import ManagerHome from './components/ManagerHome';
import { api } from './services/api';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const [loadingUser, setLoadingUser] = useState(true);

  // Validate session on mount
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoadingUser(false);
        return;
      }

      try {
        const res = await api.getMe();
        if (res.success && res.user) {
          setCurrentUser(res.user);
          localStorage.setItem('user', JSON.stringify(res.user));
        } else {
          handleLogout();
        }
      } catch (err) {
        handleLogout();
      } finally {
        setLoadingUser(false);
      }
    };

    verifySession();
  }, []);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentUser(null);
  };

  if (loadingUser) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f8fafc',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div style={{ textAlign: 'center', color: '#64748b' }}>
          <div style={{ fontSize: '1.2rem', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
            SmartMarket
          </div>
          <div>Verifying staff session...</div>
        </div>
      </div>
    );
  }

  // Not logged in -> Show Login Page
  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // Logged in -> Route strictly to the authenticated user's role Home Page
  return (
    <div className="app-container">
      <Navbar
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {currentUser.role === 'CASHIER' && (
          <CashierHome currentUser={currentUser} />
        )}

        {currentUser.role === 'INVENTORY_STAFF' && (
          <InventoryHome currentUser={currentUser} />
        )}

        {currentUser.role === 'STORE_MANAGER' && (
          <ManagerHome currentUser={currentUser} />
        )}
      </main>

      <footer style={{
        background: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        padding: '14px 24px',
        textAlign: 'center',
        fontSize: '0.78rem',
        color: '#64748b'
      }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <strong>SmartMarket</strong> — Supermarket Inventory &amp; Replenishment Management System
          </div>
          <div>
            Single-Branch Operations Portal
          </div>
        </div>
      </footer>
    </div>
  );
}
