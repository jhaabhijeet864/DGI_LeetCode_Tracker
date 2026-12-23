import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Building2, Users, GraduationCap, ArrowLeft,
  LogOut, Sun, Moon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function InstitutionalPortalLayout({ theme, onToggleTheme, children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, logout } = useAuth();

  const currentPath = location.pathname;
  const isStaff = ['faculty', 'professor', 'hod', 'org_admin', 'superadmin'].includes(role);
  const homePortalRoute = (role === 'faculty' || role === 'professor')
    ? '/portal/faculty'
    : (isStaff ? '/portal/hod' : '/portal/student');

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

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
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          {/* Left: Institute Brand */}
          <div
            onClick={() => navigate(homePortalRoute)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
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
              fontSize: '0.95rem',
              flexShrink: 0
            }}>
              DGI
            </div>
            <div>
              <span style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text-main)', display: 'block' }}>
                Dronacharya Group of Institutions
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                AI & ML Institutional Cohort Portal
              </span>
            </div>
          </div>

          {/* Top Center: Role-Adapted Navigation Tabs */}
          <nav style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            background: 'var(--bg-secondary)',
            padding: '0.3rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            flexWrap: 'wrap'
          }}>
            {isStaff ? (
              <>
                <button
                  onClick={() => navigate('/portal/hod')}
                  className={`btn ${currentPath.includes('/hod') ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
                >
                  <Building2 size={14} />
                  H.O.D. Executive View
                </button>

                <button
                  onClick={() => navigate('/portal/faculty')}
                  className={`btn ${currentPath.includes('/faculty') ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
                >
                  <Users size={14} />
                  Faculty Cohort & Assignments
                </button>
              </>
            ) : (
              <button
                onClick={() => navigate('/portal/student')}
                className={`btn ${currentPath.includes('/student') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
              >
                <GraduationCap size={14} />
                Student Portal & Sync
              </button>
            )}
          </nav>

          {/* Right: User Badge, Theme Switch, Return to Public Hub & Sign Out */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            {user && (
              <span className="badge badge-neutral" style={{ fontSize: '0.725rem', padding: '0.35rem 0.65rem' }}>
                {user.name} ({role?.toUpperCase()})
              </span>
            )}

            <button
              onClick={() => navigate('/')}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.8rem', fontSize: '0.775rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              title="Return to Public Company DSA Hub"
            >
              <ArrowLeft size={14} /> Public DSA Hub
            </button>

            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                className="btn btn-secondary"
                style={{ padding: '0.45rem 0.6rem', fontSize: '0.775rem' }}
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              </button>
            )}

            {user && (
              <button
                onClick={handleLogout}
                className="btn btn-secondary"
                style={{ padding: '0.45rem 0.65rem', fontSize: '0.775rem', color: 'var(--hard-color)' }}
                title="Sign Out"
              >
                <LogOut size={14} />
              </button>
            )}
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
          Cloud-Synchronized Cohort Monitoring & Placement Readiness System
        </p>
      </footer>
    </div>
  );
}
