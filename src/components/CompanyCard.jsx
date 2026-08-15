import React from 'react';
import { ChevronRight, Layers, Award } from 'lucide-react';

export function CompanyCard({ company, onSelect, solvedInCompanyCount }) {
  const { name, categories, totalProblems, difficulty, topTopics } = company;
  const totalDiff = (difficulty.EASY || 0) + (difficulty.MEDIUM || 0) + (difficulty.HARD || 0);

  const easyPct = totalDiff > 0 ? ((difficulty.EASY || 0) / totalDiff) * 100 : 0;
  const medPct = totalDiff > 0 ? ((difficulty.MEDIUM || 0) / totalDiff) * 100 : 0;
  const hardPct = totalDiff > 0 ? ((difficulty.HARD || 0) / totalDiff) * 100 : 0;

  // Generate color gradient based on company initial
  const initial = name.charAt(0).toUpperCase();
  const isFAANG = categories.includes('FAANG / MAANG');
  const isQuant = categories.includes('Quant & High-Frequency');

  const solvedPct = totalProblems > 0 && solvedInCompanyCount > 0
    ? Math.round((solvedInCompanyCount / totalProblems) * 100)
    : 0;

  return (
    <div 
      onClick={() => onSelect(company)}
      className="glass-card animate-fade-in"
      style={{
        padding: '1.25rem',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        justify: 'space-between',
        height: '100%',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Top Banner Accent for FAANG/Quant */}
      {isFAANG && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'linear-gradient(90deg, #6366f1, #a855f7, #ec4899)'
        }} />
      )}
      {isQuant && !isFAANG && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'linear-gradient(90deg, #3b82f6, #06b6d4, #10b981)'
        }} />
      )}

      <div>
        {/* Company Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: isFAANG 
                ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(168, 85, 247, 0.3))'
                : 'linear-gradient(135deg, rgba(31, 41, 55, 0.8), rgba(55, 65, 81, 0.8))',
              border: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1.2rem',
              color: isFAANG ? '#a5b4fc' : 'var(--text-main)',
              boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.1)'
            }}>
              {initial}
            </div>

            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
                {name}
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.25rem' }}>
                {categories.slice(0, 1).map((cat, idx) => (
                  <span 
                    key={idx} 
                    className={`badge ${cat.includes('FAANG') ? 'badge-accent' : 'badge-neutral'}`}
                    style={{ fontSize: '0.65rem' }}
                  >
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-color)',
            padding: '0.25rem 0.6rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem'
          }}>
            <Layers size={13} color="var(--accent-primary)" />
            {totalProblems} Qs
          </div>
        </div>

        {/* Progress if solved */}
        {solvedInCompanyCount > 0 && (
          <div style={{
            marginBottom: '0.85rem',
            padding: '0.4rem 0.6rem',
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.75rem'
          }}>
            <span style={{ color: 'var(--easy-color)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Award size={13} />
              {solvedInCompanyCount} / {totalProblems} Solved
            </span>
            <span style={{ color: 'var(--easy-color)', fontWeight: 700 }}>
              {solvedPct}%
            </span>
          </div>
        )}

        {/* Difficulty Distribution Bar */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
            <span>Difficulty Breakdown</span>
            <span>
              <span style={{ color: 'var(--easy-color)' }}>{difficulty.EASY || 0}E</span> • {' '}
              <span style={{ color: 'var(--medium-color)' }}>{difficulty.MEDIUM || 0}M</span> • {' '}
              <span style={{ color: 'var(--hard-color)' }}>{difficulty.HARD || 0}H</span>
            </span>
          </div>

          <div style={{
            display: 'flex',
            height: '6px',
            borderRadius: '3px',
            overflow: 'hidden',
            background: 'var(--bg-elevated)'
          }}>
            <div style={{ width: `${easyPct}%`, background: 'var(--easy-color)' }} title={`Easy: ${difficulty.EASY}`} />
            <div style={{ width: `${medPct}%`, background: 'var(--medium-color)' }} title={`Medium: ${difficulty.MEDIUM}`} />
            <div style={{ width: `${hardPct}%`, background: 'var(--hard-color)' }} title={`Hard: ${difficulty.HARD}`} />
          </div>
        </div>

        {/* Top Topics Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {topTopics.slice(0, 3).map((topic, i) => (
            <span key={i} className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>
              {topic}
            </span>
          ))}
          {topTopics.length > 3 && (
            <span className="badge badge-neutral" style={{ fontSize: '0.65rem', opacity: 0.7 }}>
              +{topTopics.length - 3}
            </span>
          )}
        </div>
      </div>

      {/* Card Action Footer */}
      <div style={{
        marginTop: '1.25rem',
        paddingTop: '0.75rem',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '0.8rem',
        color: 'var(--accent-primary)',
        fontWeight: 600
      }}>
        <span>Explore Questions</span>
        <ChevronRight size={16} />
      </div>
    </div>
  );
}
