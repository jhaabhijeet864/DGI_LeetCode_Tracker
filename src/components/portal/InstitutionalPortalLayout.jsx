import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Building2, Users, GraduationCap, ArrowLeft, ShieldAlert,
  LogOut, User, CheckCircle2, Award
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function InstitutionalPortalLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, logout } = useAuth();

  const isHOD = role === 'hod' || role === 'org_admin';
  const isFaculty = role === 'faculty' || role === 'professor' || isHOD;
  const isStudent = role === 'student' || isFaculty;

  const currentPath = location.pathname;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      {/* Top Academic Header */}
      <header style={{
        borderBottom: '1px solid var(--border-color)',
        background: 'var(--bg-primary)',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{
          maxWidth: '1400px',
          margin: '0 auto',
          padding: '0.85rem 1.5rem',
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          gap: '1rem'
        }}>
          {/* Left: Institute Brand */}
          <div
            onClick={() => navigate('/portal')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', justifySelf: 'start' }}
          >
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'var(--accent-btn-bg)',
              color: 'var(--accent-btn-text)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1rem',
              flexShrink: 0
            }}>
              DGI
            </div>
            <div>
              <span style={{ fontSize: '1.05rem', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text-main)' }}>
                Dronacharya Group of Institutions
              </span>
            </div>
          </div>

          {/* Top Center: Role Navigation Tabs */}
          <nav style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            background: 'var(--bg-secondary)',
            padding: '0.3rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            justifySelf: 'center'
          }}>
            {isHOD && (
              <button
                onClick={() => navigate('/portal/hod')}
                className={`btn ${currentPath.includes('/hod') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.45rem 1rem', fontSize: '0.825rem' }}
              >
                <Building2 size={15} />
                Executive HOD View
              </button>
            )}

            {isFaculty && (
              <button
                onClick={() => navigate('/portal/faculty')}
                className={`btn ${currentPath.includes('/faculty') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.45rem 1rem', fontSize: '0.825rem' }}
              >
                <Users size={15} />
                Faculty Cohort View
              </button>
            )}

          </nav>

          {/* Right: Return to Public Hub */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifySelf: 'end' }}>
            <button
              onClick={() => navigate('/portal/student')}
              className={`btn ${currentPath.includes('/student') ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 1rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <GraduationCap size={15} /> Student View
            </button>
            <button
              onClick={() => navigate('/')}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              title="Return to Public Company DSA Hub"
            >
              <ArrowLeft size={14} /> Public DSA Hub
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="app-container" style={{ flex: 1, paddingTop: '1.75rem', paddingBottom: '3rem' }}>
        {children}
      </main>

      {/* Sleek Global Footer */}
      <footer style={{
        borderTop: '1px solid var(--border-color)',
        padding: '1.5rem',
        background: 'var(--bg-primary)',
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: '0.8rem'
      }}>
        <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>
          Dronacharya Group of Institutions — Official Department of Artificial Intelligence & Machine Learning (AI & ML)
        </p>
        <p style={{ fontSize: '0.725rem', marginTop: '0.2rem' }}>
          Secured Fixed-Credential Role System • AI & ML Department
        </p>
      </footer>
    </div>
  );
}
