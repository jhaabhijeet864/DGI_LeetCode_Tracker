import React from 'react';
import { Lock, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LockedFeatureGate({ title, description, children }) {
  const { isAuthenticated, openAuthModal, guestLogin } = useAuth();

  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      maxHeight: '520px',
      overflow: 'hidden',
      borderRadius: 'var(--radius-lg)',
      border: '1px solid var(--border-color)',
      background: 'var(--bg-card)'
    }}>
      {/* Blurred & Scaled Top Snippet Background */}
      <div style={{
        filter: 'blur(8px) grayscale(75%)',
        opacity: 0.3,
        pointerEvents: 'none',
        userSelect: 'none',
        maxHeight: '520px',
        overflow: 'hidden'
      }}>
        {children}
      </div>

      {/* Prominently Centered Lock Card Overlay */}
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
          maxWidth: '440px',
          width: '100%',
          padding: '2rem 1.75rem',
          textAlign: 'center',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '10px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '0.85rem'
          }}>
            <Lock size={22} color="var(--text-main)" />
          </div>

          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em', marginBottom: '0.35rem' }}>
            {title || 'Authentication Required'}
          </h2>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.5rem', lineHeight: 1.45 }}>
            {description || 'Sign in or create an account to access your personal study tracker and analytics.'}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => openAuthModal('login')}
                className="btn btn-primary"
                style={{ flex: 1, padding: '0.6rem', fontSize: '0.875rem' }}
              >
                Log In
              </button>

              <button
                onClick={() => openAuthModal('signup')}
                className="btn btn-secondary"
                style={{ flex: 1, padding: '0.6rem', fontSize: '0.875rem' }}
              >
                Sign Up
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0.35rem 0', color: 'var(--text-dim)', fontSize: '0.725rem' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
              <span>OR</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
            </div>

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
      </div>
    </div>
  );
}
