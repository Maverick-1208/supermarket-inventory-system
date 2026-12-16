import React, { useState } from 'react';
import { Store, AlertCircle, Eye, EyeOff, ArrowRight, ShoppingBag, PackageCheck, BarChart2 } from 'lucide-react';
import { api } from '../services/api';

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await api.login(username.trim(), password);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-split">
      {/* Left Brand / Store Operations Panel */}
      <div className="login-brand-panel">
        {/* Top Wordmark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: '#10b981',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#052e16'
          }}>
            <Store size={22} strokeWidth={2.2} />
          </div>
          <div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, letterSpacing: '-0.02em', color: '#ffffff' }}>
              FreshMart
            </div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Retail Operations Suite
            </div>
          </div>
        </div>

        {/* Middle Operational Summary */}
        <div style={{ maxWidth: 440, margin: '48px 0' }}>
          <h1 style={{
            fontSize: '2.15rem',
            fontWeight: 700,
            lineHeight: 1.2,
            letterSpacing: '-0.03em',
            color: '#f8fafc',
            marginBottom: 16
          }}>
            Point of Sale, Stock &amp; Replenishment in One Place.
          </h1>
          <p style={{ fontSize: '0.95rem', color: '#94a3b8', lineHeight: 1.65, marginBottom: 32 }}>
            Manage daily counter billing, track supplier deliveries, and keep shelves stocked across every department.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '12px 14px',
              borderRadius: 10,
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <ShoppingBag size={18} color="#34d399" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#e2e8f0' }}>Checkout &amp; Billing</div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Live stock validation, multi-item bills &amp; instant receipts</div>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '12px 14px',
              borderRadius: 10,
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <PackageCheck size={18} color="#34d399" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#e2e8f0' }}>Inventory &amp; Replenishment</div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Reorder alerts, supplier purchase entries &amp; catalog control</div>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '12px 14px',
              borderRadius: 10,
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <BarChart2 size={18} color="#34d399" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#e2e8f0' }}>Branch Reporting</div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Stock valuation, sales revenue &amp; purchase history</div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Store Meta */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 20,
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          fontSize: '0.78rem',
          color: '#64748b'
        }}>
          <span>FreshMart Main Branch</span>
          <span>Staff Terminal</span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="login-form-panel">
        <div style={{ width: '100%', maxWidth: 380 }}>
          {/* Mobile-only compact brand header */}
          <div className="login-mobile-brand">
            <Store size={22} color="#059669" />
            <span style={{ fontWeight: 700, fontSize: '1.15rem', color: '#0f172a' }}>FreshMart</span>
          </div>

          <div style={{ marginBottom: 28 }}>
            <h2 style={{
              fontSize: '1.6rem',
              fontWeight: 700,
              letterSpacing: '-0.025em',
              color: '#0f172a',
              marginBottom: 6
            }}>
              Staff Sign In
            </h2>
            <p style={{ fontSize: '0.88rem', color: '#64748b' }}>
              Enter your store credentials to open your workstation.
            </p>
          </div>

          {error && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '11px 14px',
              borderRadius: 8,
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 20
            }}>
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group" style={{ marginBottom: 18 }}>
              <label htmlFor="staff-username" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1e293b' }}>
                Username
              </label>
              <input
                id="staff-username"
                type="text"
                autoComplete="username"
                className="form-control"
                style={{ padding: '11px 14px', fontSize: '0.94rem', borderRadius: 8 }}
                placeholder="e.g. cashier"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 24 }}>
              <label htmlFor="staff-password" style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1e293b' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-control"
                  style={{ padding: '11px 42px 11px 14px', fontSize: '0.94rem', borderRadius: 8 }}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: 11,
                    color: '#64748b',
                    padding: 2
                  }}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '12px 16px',
                fontSize: '0.95rem',
                fontWeight: 600,
                borderRadius: 8,
                background: '#0f172a',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                opacity: loading ? 0.7 : 1
              }}
            >
              <span>{loading ? 'Signing in...' : 'Sign in'}</span>
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <p style={{
            marginTop: 28,
            paddingTop: 20,
            borderTop: '1px solid #f1f5f9',
            fontSize: '0.78rem',
            color: '#94a3b8'
          }}>
            Access is restricted to authorized FreshMart staff. Contact your Store Manager if you need account access.
          </p>
        </div>
      </div>
    </div>
  );
}
