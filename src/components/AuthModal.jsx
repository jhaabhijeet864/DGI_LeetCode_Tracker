import React, { useState } from 'react';
import { X, Lock, Mail, User, Key, UserCheck, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthModal() {
  const { 
    isAuthModalOpen, closeAuthModal, authMode, setAuthMode, 
    login, signup, guestLogin, authError, isAuthLoading, isSupabaseConfigured 
  } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (!email || !password) {
      setLocalError('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }

    if (authMode === 'signup') {
      if (!name) {
        setLocalError('Please enter your full name.');
        return;
      }
      await signup(name, email, password);
    } else {
      await login(email, password);
    }
  };

  const displayError = localError || authError;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(12px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem'
    }}>
      <div className="glass-card animate-fade-in" style={{
        width: '100%',
        maxWidth: '420px',
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        position: 'relative',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.6)',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)'
      }}>
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          style={{
            position: 'absolute',
            top: '1.1rem',
            right: '1.1rem',
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '0.25rem'
          }}
        >
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '10px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '0.65rem'
          }}>
            <Lock size={20} color="var(--text-main)" />
          </div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
            {authMode === 'login' ? 'Log In to Account' : 'Create Free Account'}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', marginTop: '0.25rem' }}>
            {isSupabaseConfigured ? (
              <span className="badge badge-easy" style={{ fontSize: '0.65rem' }}>
                <ShieldCheck size={12} /> Supabase Auth Connected
              </span>
            ) : (
              <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>
                Local Mode Active
              </span>
            )}
          </div>
        </div>

        {/* Mode Tabs */}
        <div style={{
          display: 'flex',
          gap: '0.35rem',
          background: 'var(--bg-secondary)',
          padding: '0.25rem',
          borderRadius: 'var(--radius-sm)',
          marginBottom: '1.1rem'
        }}>
          <button
            onClick={() => { setAuthMode('login'); setLocalError(''); }}
            className={`btn ${authMode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1, padding: '0.45rem', fontSize: '0.825rem' }}
          >
            Log In
          </button>
          <button
            onClick={() => { setAuthMode('signup'); setLocalError(''); }}
            className={`btn ${authMode === 'signup' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1, padding: '0.45rem', fontSize: '0.825rem' }}
          >
            Sign Up
          </button>
        </div>

        {displayError && (
          <div style={{
            padding: '0.55rem 0.75rem',
            background: 'var(--hard-bg)',
            border: '1px solid var(--hard-border)',
            color: 'var(--hard-color)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.8rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}>
            <AlertCircle size={15} />
            <span>{displayError}</span>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {authMode === 'signup' && (
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Full Name
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>
          )}

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-search"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Password
              </label>
              <span style={{ fontSize: '0.675rem', color: password.length > 0 && password.length < 6 ? 'var(--hard-color)' : 'var(--text-dim)' }}>
                Must be 6+ characters
              </span>
            </div>
            <div style={{ position: 'relative' }}>
              <Key size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-search"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isAuthLoading}
            className="btn btn-primary" 
            style={{ padding: '0.65rem', marginTop: '0.3rem', fontSize: '0.875rem' }}
          >
            {isAuthLoading ? 'Authenticating...' : (authMode === 'login' ? 'Log In' : 'Sign Up')}
          </button>
        </form>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          margin: '1.1rem 0',
          color: 'var(--text-dim)',
          fontSize: '0.725rem'
        }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
          <span>OR</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
        </div>

        {/* Quick Guest Access */}
        <button
          onClick={guestLogin}
          className="btn btn-secondary"
          style={{ width: '100%', padding: '0.55rem', fontSize: '0.825rem' }}
        >
          <UserCheck size={15} />
          Quick Guest Access
        </button>
      </div>
    </div>
  );
}
