import React from 'react';
import { Lock, Sparkles, UserCheck, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LockedFeatureGate({ title, description, children }) {
  const { isAuthenticated, openAuthModal, guestLogin } = useAuth();

  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '500px' }}>
      {/* Blurred & Grayed-Out Background Preview */}
      <div style={{
        filter: 'blur(6px) grayscale(80%)',
        opacity: 0.35,
        pointerEvents: 'none',
        userSelect: 'none',
        overflow: 'hidden'
      }}>
        {children}
      </div>

      {/* Centered Lock Overlay Gate Card */}
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        zIndex: 10
      }}>
        <div className="glass-card animate-fade-in" style={{
          maxWidth: '460px',
          width: '100%',
          padding: '2.25rem 2rem',
          textAlign: 'center',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)'
        }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '12px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '1rem'
          }}>
            <Lock size={24} color="var(--text-main)" />
          </div>

          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em', marginBottom: '0.4rem' }}>
            {title || 'Authentication Required'}
          </h2>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.75rem', lineHeight: 1.5 }}>
            {description || 'Sign in or create a free account to access your personal study tracker and analytics.'}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <button
              onClick={() => openAuthModal('login')}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.65rem', fontSize: '0.875rem' }}
            >
              Sign In to Unlock
            </button>

            <button
              onClick={() => openAuthModal('signup')}
              className="btn btn-secondary"
              style={{ width: '100%', padding: '0.65rem', fontSize: '0.875rem' }}
            >
              Create Free Account
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0', color: 'var(--text-dim)', fontSize: '0.75rem' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
              <span>OR</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
            </div>

            <button
              onClick={guestLogin}
              className="btn btn-secondary"
              style={{ width: '100%', padding: '0.6rem', fontSize: '0.825rem', opacity: 0.9 }}
            >
              <UserCheck size={16} />
              Quick Guest Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
