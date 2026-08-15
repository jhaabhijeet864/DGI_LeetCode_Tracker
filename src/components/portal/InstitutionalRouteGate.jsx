import React from 'react';
import { Shield, Lock, LogIn, GraduationCap, BarChart3, CheckCircle2, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function InstitutionalRouteGate({ allowedRoles = [], children }) {
  const { role, isAuthenticated, openAuthModal, guestLogin } = useAuth();

  const isAuthorized = isAuthenticated && (allowedRoles.length === 0 || allowedRoles.includes(role));

  if (isAuthorized) {
    return <>{children}</>;
  }

  return (
    <div style={{
      maxWidth: '540px',
      margin: '3rem auto',
      padding: '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center'
    }}>
      <div className="glass-card animate-fade-in" style={{
        width: '100%',
        padding: '2.5rem 2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        textAlign: 'center',
        background: 'var(--bg-card)',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)'
      }}>
        {/* Security Shield Icon Badge */}
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '12px',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1.25rem'
        }}>
          <Shield size={26} color="var(--text-main)" />
        </div>

        {/* Title & Concise Subtitle */}
        <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', marginBottom: '0.4rem' }}>
          Institutional Access Required
        </h2>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.5, marginBottom: '1.5rem' }}>
          Sign in with your verified student, faculty, or department credentials to access academic cohort metrics and progress reports.
        </p>

        {/* Feature Highlights Grid */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '1rem 1.1rem',
          textAlign: 'left',
          marginBottom: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem', color: 'var(--text-main)' }}>
            <GraduationCap size={15} color="var(--text-muted)" />
            <span><strong>Student Roster & Progress:</strong> Track DSA completions across batches</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem', color: 'var(--text-main)' }}>
            <BarChart3 size={15} color="var(--text-muted)" />
            <span><strong>Department Analytics:</strong> HOD & Faculty performance insights</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem', color: 'var(--text-main)' }}>
            <CheckCircle2 size={15} color="var(--easy-color)" />
            <span><strong>Role Authorization:</strong> Secured access for Student, Faculty & Admin</span>
          </div>
        </div>

        {/* Actions */}
        {isAuthenticated ? (
          <div style={{
            padding: '0.85rem 1.1rem',
            background: 'var(--hard-bg)',
            border: '1px solid var(--hard-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--hard-color)',
            fontSize: '0.825rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}>
            <Lock size={15} />
            <span>Your current role (<strong>{role}</strong>) does not have permission to view this view.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <button 
              onClick={() => openAuthModal('login')}
              className="btn btn-primary" 
              style={{ 
                width: '100%',
                padding: '0.65rem', 
                fontSize: '0.875rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <LogIn size={16} />
              Sign in with Institutional Account
            </button>

            <button
              onClick={guestLogin}
              className="btn btn-secondary"
              style={{ width: '100%', padding: '0.6rem', fontSize: '0.825rem' }}
            >
              <UserCheck size={16} />
              Quick Guest Preview
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
