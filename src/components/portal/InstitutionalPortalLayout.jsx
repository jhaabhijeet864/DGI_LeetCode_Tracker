import React from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  Building2, Users, GraduationCap, ShieldCheck, 
  ArrowLeft, LogOut, Sun, Moon, Sparkles, UserCheck 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function InstitutionalPortalLayout({ theme, onToggleTheme, children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, logout } = useAuth();

  const isFaculty = location.pathname.includes('/portal/faculty');
  const isStudent = location.pathname.includes('/portal/student');
  const isProfile = location.pathname.includes('/portal/profile');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      {/* Enterprise Top Banner */}
      <header style={{
        borderBottom: '1px solid var(--border-color)',
        background: 'var(--bg-primary)',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        {/* Main Portal Navigation Bar */}
        <div style={{
          maxWidth: '1400px',
          margin: '0 auto',
          padding: '0.85rem 1.5rem',
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          gap: '1rem'
        }}>
          {/* Left: Brand Identity */}
          <div 
            onClick={() => navigate('/portal/faculty')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', justifySelf: 'start' }}
          >
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: '#f97316',
              color: '#ffffff',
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                  Academic Progress Portal
                </span>
              </div>
              <p style={{ fontSize: '0.725rem', color: 'var(--text-muted)', margin: 0 }}>
                Faculty & Student Progress Engine
              </p>
            </div>
          </div>

          {/* Center: Module Navigation Tabs */}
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
            <button
              onClick={() => navigate('/portal/faculty')}
              className={`btn ${isFaculty ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 1rem', fontSize: '0.825rem' }}
            >
              <Users size={15} />
              Faculty Dashboard
            </button>

            <button
              onClick={() => navigate('/portal/student')}
              className={`btn ${isStudent ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 1rem', fontSize: '0.825rem' }}
            >
              <GraduationCap size={15} />
              Student View
            </button>
          </nav>

          {/* Right: Exit to Public Hub & Theme Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifySelf: 'end' }}>
            <button
              onClick={() => navigate('/portal/profile')}
              className={`btn ${isProfile ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              title="My Profile"
            >
              <UserCheck size={14} /> Profile
            </button>

            <button
              onClick={onToggleTheme}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.65rem', fontSize: '0.8rem' }}
              title="Toggle Theme"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="app-container" style={{ flex: 1, paddingTop: '1.75rem', paddingBottom: '3rem' }}>
        {children}
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--border-color)',
        padding: '1.5rem',
        background: 'var(--bg-primary)',
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: '0.8rem'
      }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span>© 2026 Dronacharya Group of Institutions (DGI) — Confidential Academic Intelligence</span>
          <span>Created & Maintained by Abhijeet Jha • Proprietary System</span>
        </div>
      </footer>
    </div>
  );
}
