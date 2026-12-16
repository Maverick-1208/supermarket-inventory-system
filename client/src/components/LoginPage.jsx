import React, { useState } from 'react';
import { Store, AlertCircle, Eye, EyeOff } from 'lucide-react';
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
      <div className="login-brand-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#052e16' }}>
            <Store size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>FreshMart</div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Store Operations</div>
          </div>
        </div>

        <div style={{ maxWidth: 400, margin: '40px 0' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2, color: '#f8fafc', marginBottom: 14 }}>
            Supermarket Inventory &amp; Billing Portal
          </h1>
          <p style={{ fontSize: '0.92rem', color: '#94a3b8', lineHeight: 1.6 }}>
            Sign in to manage checkout billing, supplier purchases, stock levels, and branch reports.
          </p>
        </div>

        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
          FreshMart Main Branch
        </div>
      </div>

      <div className="login-form-panel">
        <div style={{ width: '100%', maxWidth: 360 }}>
          <div className="login-mobile-brand">
            <Store size={20} color="#059669" />
            <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>FreshMart</span>
          </div>

          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 6 }}>Staff Sign In</h2>
          <p style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: 22 }}>
            Use your assigned staff account to continue.
          </p>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 12px', borderRadius: 8, fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="staff-username">Username</label>
              <input
                id="staff-username"
                type="text"
                autoComplete="username"
                className="form-control"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 20 }}>
              <label htmlFor="staff-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-control"
                  style={{ paddingRight: 38 }}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{ position: 'absolute', right: 10, top: 9, color: '#64748b' }}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px', background: '#0f172a' }}
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p style={{ marginTop: 22, fontSize: '0.76rem', color: '#94a3b8' }}>
            Authorized FreshMart staff only.
          </p>
        </div>
      </div>
    </div>
  );
}
