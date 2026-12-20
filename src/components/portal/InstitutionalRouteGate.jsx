import React from 'react';
import { Shield, Lock, LogIn, GraduationCap, BarChart3, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function InstitutionalRouteGate({ allowedRoles = [], children }) {
  const { role, isAuthenticated, openAuthModal } = useAuth();

  const isAuthorized = isAuthenticated && (allowedRoles.length === 0 || allowedRoles.includes(role));

  if (isAuthorized) {
    return <>{children}</>;
  }

  return (
    <div style={{
      width: '100%',
      minHeight: 'calc(80vh - 120px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem'
    }}>
      <div className="glass-card animate-fade-in" style={{
        maxWidth: '540px',
        width: '100%',
        padding: '2.25rem 2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        textAlign: 'center',
        background: 'var(--bg-card)',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)'
      }}>
        {/* Security Badge Icon */}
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
          <Shield size={24} color="#f97316" />
        </div>

        {/* Title */}
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.015em', marginBottom: '0.35rem' }}>
          DGI AI & ML Institutional Academic Portal
        </h2>

        {/* Concise Subtitle */}
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.45, marginBottom: '1.25rem' }}>
          Official cohort portal for students, faculty mentors, and the Head of Department in the <strong>Department of Artificial Intelligence & Machine Learning (AI & ML)</strong>.
        </p>

        {/* Feature Badges Grid */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          justifyContent: 'center',
          marginBottom: '1.5rem'
        }}>
          <span className="badge badge-neutral" style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}>
            <GraduationCap size={13} /> AI & ML Cohort Leaderboard
          </span>
          <span className="badge badge-neutral" style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}>
            <Users size={13} /> Student Roll No. & Handle Sync
          </span>
          <span className="badge badge-neutral" style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}>
            <BarChart3 size={13} /> H.O.D. & Faculty Analytics
          </span>
        </div>

        {/* Action Buttons */}
        {isAuthenticated ? (
          <div style={{
            padding: '0.75rem 1rem',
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
            <span>Your role (<strong>{role}</strong>) does not have permission to view this section.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button
              onClick={() => openAuthModal('signup')}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '0.7rem',
                fontSize: '0.875rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <UserPlus size={16} />
              AIML Student Cohort Sign-Up (Enroll with Roll No.)
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <button
                onClick={() => openAuthModal('login')}
                className="btn btn-secondary"
                style={{
                  padding: '0.65rem',
                  fontSize: '0.825rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem'
                }}
              >
                <LogIn size={15} />
                Student Email Log In
              </button>

              <button
                onClick={() => openAuthModal('academic_login')}
                className="btn btn-secondary"
                style={{
                  padding: '0.65rem',
                  fontSize: '0.825rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  borderColor: 'rgba(249, 115, 22, 0.35)',
                  color: '#f97316'
                }}
              >
                <GraduationCap size={15} />
                H.O.D. / Faculty Login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
