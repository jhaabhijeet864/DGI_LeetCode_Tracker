import React, { useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Building2, BarChart3, BookmarkCheck, Sun, Moon, 
  Layers, Lock, LogOut, User, GraduationCap, ShieldCheck 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Header({ solvedCount, theme, onToggleTheme }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isInstitutionalUser, role, openAuthModal, logout } = useAuth();

  const userAvatar = useMemo(() => {
    if (!user) return null;
    if (user.avatarUrl) return user.avatarUrl;
    if (user.avatar) return user.avatar;
    try {
      const key = user.id ? `dgi_user_profile_${user.id}` : (user.email ? `dgi_user_profile_${user.email}` : null);
      if (key) {
        const saved = localStorage.getItem(key);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.avatar) return parsed.avatar;
        }
      }
    } catch (e) {}
    return null;
  }, [user]);

  const userInitial = useMemo(() => {
    if (user?.name) return user.name.trim()[0].toUpperCase();
    if (user?.email) return user.email.trim()[0].toUpperCase();
    return 'U';
  }, [user]);

  const getActiveTab = () => {
    const path = location.pathname;
    if (path.startsWith('/analytics')) return 'analytics';
    if (path.startsWith('/tracker')) return 'tracker';
    if (path.startsWith('/profile')) return 'profile';
    return 'explorer';
  };

  const activeTab = getActiveTab();

  const handleTabClick = (tabName, route) => {
    if ((tabName === 'analytics' || tabName === 'tracker' || tabName === 'profile') && !isAuthenticated) {
      openAuthModal('login');
    } else {
      navigate(route);
    }
  };

  return (
    <header style={{
      borderBottom: '1px solid var(--border-color)',
      background: 'var(--bg-primary)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      transition: 'background-color 0.25s ease'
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
        {/* Left: Brand Logo & Title */}
        <div 
          onClick={() => navigate('/')}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                DGI LeetCode Tracker
              </span>
            </div>
            <p style={{ fontSize: '0.725rem', color: 'var(--text-muted)', margin: 0 }}>
              Company-Wise DSA Questions
            </p>
          </div>
        </div>

        {/* Top Center: Centered Navigation Tabs */}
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
            onClick={() => handleTabClick('explorer', '/')}
            className={`btn ${activeTab === 'explorer' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.45rem 1.1rem', fontSize: '0.825rem' }}
          >
            <Building2 size={15} />
            Companies
          </button>

          <button
            onClick={() => handleTabClick('analytics', '/analytics')}
            className={`btn ${activeTab === 'analytics' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.45rem 1.1rem', fontSize: '0.825rem' }}
          >
            <BarChart3 size={15} />
            Analytics
            {!isAuthenticated && (
              <Lock size={12} color="var(--text-muted)" style={{ marginLeft: '0.2rem' }} />
            )}
          </button>

          <button
            onClick={() => handleTabClick('tracker', '/tracker')}
            className={`btn ${activeTab === 'tracker' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.45rem 1.1rem', fontSize: '0.825rem' }}
          >
            <BookmarkCheck size={15} />
            Tracker
            {!isAuthenticated ? (
              <Lock size={12} color="var(--text-muted)" style={{ marginLeft: '0.2rem' }} />
            ) : (
              solvedCount > 0 && (
                <span style={{
                  background: 'var(--easy-color)',
                  color: '#000000',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.4rem',
                  borderRadius: '999px',
                  marginLeft: '0.2rem'
                }}>
                  {solvedCount}
                </span>
              )
            )}
          </button>
        </nav>

        {/* Right: Academic Portal Gateway + User Profile / Log In Button + Theme Switch */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', justifySelf: 'end' }}>
          {/* Institutional Academic Portal Button */}
          <button
            onClick={() => navigate(isInstitutionalUser ? '/portal/hod' : (isAuthenticated ? '/portal/student' : '/portal/hod'))}
            className="btn btn-secondary"
            style={{
              padding: '0.4rem 0.8rem',
              fontSize: '0.775rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: 'rgba(249, 115, 22, 0.08)',
              border: '1px solid rgba(249, 115, 22, 0.3)',
              color: '#f97316',
              fontWeight: 700
            }}
            title="Open H.O.D. & Faculty Progress Monitoring Portal"
          >
            <GraduationCap size={15} color="#f97316" />
            <span>Academic Portal</span>
          </button>

          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div 
                onClick={() => navigate('/profile')}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  border: activeTab === 'profile' ? '2px solid #f97316' : '1.5px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--bg-secondary)',
                  transition: 'border-color 0.2s ease, transform 0.15s ease',
                  flexShrink: 0,
                  boxShadow: activeTab === 'profile' ? '0 0 8px rgba(249, 115, 22, 0.4)' : 'none'
                }}
                title={`Logged in as ${user.name || user.email} (View Profile)`}
              >
                {userAvatar ? (
                  <img 
                    src={userAvatar} 
                    alt={user.name || 'User Avatar'} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  />
                ) : (
                  <div style={{
                    width: '100%',
                    height: '100%',
                    background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    letterSpacing: '-0.02em'
                  }}>
                    {userInitial}
                  </div>
                )}
              </div>

              <button
                onClick={logout}
                className="btn btn-secondary"
                style={{ padding: '0.4rem 0.6rem', fontSize: '0.75rem' }}
                title="Log Out"
              >
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => openAuthModal('login')}
              className="btn btn-primary"
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
            >
              Log In
            </button>
          )}

          {/* Light / Dark Mode Toggle */}
          <button
            onClick={onToggleTheme}
            className="btn btn-secondary"
            style={{ padding: '0.45rem 0.65rem', fontSize: '0.8rem' }}
            title={theme === 'dark' ? 'Switch to Cream Theme' : 'Switch to Pitch Black Theme'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
}
