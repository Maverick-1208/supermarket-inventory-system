import React, { useState, useEffect } from 'react';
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
        background: '#0f172a',
        color: '#f8fafc',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 6 }}>
            FreshMart
          </div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Verifying staff session...</div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  if (currentUser.role === 'CASHIER') {
    return <CashierHome currentUser={currentUser} onLogout={handleLogout} />;
  }

  if (currentUser.role === 'INVENTORY_STAFF') {
    return <InventoryHome currentUser={currentUser} onLogout={handleLogout} />;
  }

  if (currentUser.role === 'STORE_MANAGER') {
    return <ManagerHome currentUser={currentUser} onLogout={handleLogout} />;
  }

  return null;
}
