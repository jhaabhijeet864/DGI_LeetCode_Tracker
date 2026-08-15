import React from 'react';
import { ShieldAlert, ShieldCheck, UserCheck, ArrowRight, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function InstitutionalRouteGate({ allowedRoles = [], children }) {
  const { user, role, isAuthenticated, isInstitutionalUser, switchRole } = useAuth();

  // If user is authenticated and has the required role, grant access
  if (isAuthenticated && isInstitutionalUser && (allowedRoles.length === 0 || allowedRoles.includes(role))) {
    return <>{children}</>;
  }

  return (
    <div style={{
      maxWidth: '850px',
      margin: '2.5rem auto',
      padding: '2rem 1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '2rem'
    }}>
      {/* Enterprise Security Header Banner */}
      <div className="glass-card animate-fade-in" style={{
        padding: '2.5rem 2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        textAlign: 'center',
        background: 'var(--bg-card)',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '12px',
          background: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1.25rem'
        }}>
          <ShieldAlert size={28} color="#ef4444" />
        </div>

        <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
          Restricted Institutional Academic Environment
        </h2>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', maxWidth: '560px', margin: '0 auto 1.75rem auto', lineHeight: 1.55 }}>
          This zone is reserved exclusively for **Department H.O.D.s**, **Faculty Mentors**, and **Enrolled College Candidates**. Access to student records and project metrics requires verified institutional credentials.
        </p>

        {/* Current State Indicator */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.65rem',
          background: 'var(--bg-secondary)',
          padding: '0.5rem 1rem',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-color)',
          fontSize: '0.825rem',
          marginBottom: '2rem'
        }}>
          <Lock size={14} color="var(--text-dim)" />
          <span style={{ color: 'var(--text-dim)' }}>Current Identity:</span>
          <strong style={{ color: 'var(--text-main)', textTransform: 'capitalize' }}>
            {role || 'Guest Candidate'}
          </strong>
        </div>

        <div style={{ height: '1px', background: 'var(--border-color)', margin: '0.5rem 0 1.75rem 0' }} />

        {/* Sandbox Role Switcher for Fast Evaluation */}
        <div>
          <p style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Select Institutional Role to Access Portal
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
            textAlign: 'left'
          }}>
            {/* H.O.D. Option */}
            <div 
              onClick={() => switchRole('org_admin')}
              className="glass-card"
              style={{
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                border: role === 'org_admin' ? '1px solid #f97316' : '1px solid var(--border-color)',
                transition: 'all 0.2s ease',
                background: role === 'org_admin' ? 'rgba(249, 115, 22, 0.08)' : 'var(--bg-secondary)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className="badge badge-warning" style={{ fontSize: '0.7rem' }}>Department Head</span>
                <ArrowRight size={14} color="var(--text-muted)" />
              </div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                H.O.D. Executive Access
              </h4>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                Department health index, macro batch matrices, and CSV report export.
              </p>
            </div>

            {/* Professor Option */}
            <div 
              onClick={() => switchRole('professor')}
              className="glass-card"
              style={{
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                border: role === 'professor' ? '1px solid #3b82f6' : '1px solid var(--border-color)',
                transition: 'all 0.2s ease',
                background: role === 'professor' ? 'rgba(59, 130, 246, 0.08)' : 'var(--bg-secondary)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className="badge badge-neutral" style={{ fontSize: '0.7rem', color: '#3b82f6', borderColor: '#3b82f6' }}>Faculty Mentor</span>
                <ArrowRight size={14} color="var(--text-muted)" />
              </div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                Professor / Mentor View
              </h4>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                Cohort roster, student 365D heatmaps, GitHub metrics, and assignment creation.
              </p>
            </div>

            {/* Student Option */}
            <div 
              onClick={() => switchRole('student')}
              className="glass-card"
              style={{
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                border: role === 'student' ? '1px solid #10b981' : '1px solid var(--border-color)',
                transition: 'all 0.2s ease',
                background: role === 'student' ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-secondary)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>Enrolled Student</span>
                <ArrowRight size={14} color="var(--text-muted)" />
              </div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                Student Academic View
              </h4>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                Link verified LeetCode/GitHub handles, check batch rank, and submit homework.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
