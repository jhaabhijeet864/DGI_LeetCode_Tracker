import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Building2, BarChart3, BookmarkCheck, Sun, Moon, CheckCircle2, Star } from 'lucide-react';

export function Header({ solvedCount, bookmarkCount, theme, onToggleTheme }) {
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveTab = () => {
    const path = location.pathname;
    if (path.startsWith('/analytics')) return 'analytics';
    if (path.startsWith('/tracker')) return 'tracker';
    return 'explorer';
  };

  const activeTab = getActiveTab();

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
        padding: '1rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => navigate('/')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
        >
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '8px',
            background: 'var(--accent-btn-bg)',
            color: 'var(--accent-btn-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '1.1rem'
          }}>
            DGI
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text-main)' }}>
                DGI LeetCode Tracker
              </span>
              <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>470+ Companies</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Curated Company DSA Hub
            </p>
          </div>
        </div>

        {/* Navigation Tabs with Real URL Router */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'var(--bg-secondary)', padding: '0.3rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <button
            onClick={() => navigate('/')}
            className={`btn ${activeTab === 'explorer' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.825rem' }}
          >
            <Building2 size={15} />
            Companies
          </button>

          <button
            onClick={() => navigate('/analytics')}
            className={`btn ${activeTab === 'analytics' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.825rem' }}
          >
            <BarChart3 size={15} />
            Analytics
          </button>

          <button
            onClick={() => navigate('/tracker')}
            className={`btn ${activeTab === 'tracker' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.825rem' }}
          >
            <BookmarkCheck size={15} />
            Tracker
            {solvedCount > 0 && (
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
            )}
          </button>
        </nav>

        {/* Right Action Tools: Stats + Theme Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            background: 'var(--bg-secondary)',
            padding: '0.4rem 0.8rem',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--border-color)',
            fontSize: '0.8rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--easy-color)', fontWeight: 600 }}>
              <CheckCircle2 size={14} />
              <span>{solvedCount} Solved</span>
            </div>
            <div style={{ width: '1px', height: '12px', background: 'var(--border-color)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--medium-color)', fontWeight: 600 }}>
              <Star size={14} />
              <span>{bookmarkCount} Saved</span>
            </div>
          </div>

          {/* Serene Theme Toggle Button */}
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
