import React from 'react';
import { Building2, BarChart3, BookmarkCheck, Zap, CheckCircle2, Star } from 'lucide-react';

export function Header({ activeTab, setActiveTab, solvedCount, bookmarkCount, onResetCompany }) {
  return (
    <header style={{
      borderBottom: '1px solid var(--border-color)',
      background: 'rgba(9, 13, 22, 0.85)',
      backdropFilter: 'blur(16px)',
      position: 'sticky',
      top: 0,
      zIndex: 50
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
          onClick={() => {
            setActiveTab('explorer');
            if (onResetCompany) onResetCompany();
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
        >
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)'
          }}>
            <Zap size={24} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#ffffff' }}>
                Algo<span style={{ color: '#818cf8' }}>Vault</span>
              </span>
              <span className="badge badge-accent" style={{ fontSize: '0.65rem' }}>470+ Companies</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Curated Company-Wise LeetCode DSA Hub
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-secondary)', padding: '0.35rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <button
            onClick={() => {
              setActiveTab('explorer');
              if (onResetCompany) onResetCompany();
            }}
            className={`btn ${activeTab === 'explorer' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            <Building2 size={16} />
            Company Explorer
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`btn ${activeTab === 'analytics' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            <BarChart3 size={16} />
            Analytics
          </button>

          <button
            onClick={() => setActiveTab('tracker')}
            className={`btn ${activeTab === 'tracker' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', position: 'relative' }}
          >
            <BookmarkCheck size={16} />
            My Tracker
            {solvedCount > 0 && (
              <span style={{
                background: 'var(--easy-color)',
                color: '#000000',
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '0.1rem 0.4rem',
                borderRadius: '999px',
                marginLeft: '0.25rem'
              }}>
                {solvedCount}
              </span>
            )}
          </button>
        </nav>

        {/* User Quick Stats Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            background: 'rgba(31, 41, 55, 0.6)',
            padding: '0.45rem 0.85rem',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--border-color)',
            fontSize: '0.8rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--easy-color)', fontWeight: 600 }}>
              <CheckCircle2 size={15} />
              <span>{solvedCount} Solved</span>
            </div>
            <div style={{ width: '1px', height: '14px', background: 'var(--border-color)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--medium-color)', fontWeight: 600 }}>
              <Star size={15} />
              <span>{bookmarkCount} Saved</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
