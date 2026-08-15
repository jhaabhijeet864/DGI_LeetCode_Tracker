import React, { useState } from 'react';
import { ChevronRight, Layers, Award } from 'lucide-react';

export function CompanyCard({ company, onSelect, solvedInCompanyCount }) {
  const { name, logoUrl, categories, totalProblems, difficulty, topTopics } = company;
  const [imgError, setImgError] = useState(false);

  const totalDiff = (difficulty.EASY || 0) + (difficulty.MEDIUM || 0) + (difficulty.HARD || 0);

  const easyPct = totalDiff > 0 ? ((difficulty.EASY || 0) / totalDiff) * 100 : 0;
  const medPct = totalDiff > 0 ? ((difficulty.MEDIUM || 0) / totalDiff) * 100 : 0;
  const hardPct = totalDiff > 0 ? ((difficulty.HARD || 0) / totalDiff) * 100 : 0;

  const initial = name.charAt(0).toUpperCase();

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
        position: 'relative'
      }}
    >
      <div>
        {/* Company Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            {/* Real Logo or Fallback Avatar */}
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '8px',
              background: '#ffffff',
              border: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              flexShrink: 0
            }}>
              {!imgError && logoUrl ? (
                <img
                  src={logoUrl}
                  alt={name}
                  onError={() => setImgError(true)}
                  style={{ width: '28px', height: '28px', objectFit: 'contain' }}
                />
              ) : (
                <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#1c1917' }}>
                  {initial}
                </span>
              )}
            </div>

            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.2 }}>
                {name}
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.25rem' }}>
                {categories.slice(0, 1).map((cat, idx) => (
                  <span 
                    key={idx} 
                    className="badge badge-neutral"
                    style={{ fontSize: '0.65rem' }}
                  >
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            padding: '0.25rem 0.55rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: 'var(--text-main)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem'
          }}>
            <Layers size={13} color="var(--text-muted)" />
            {totalProblems} Qs
          </div>
        </div>

        {/* Progress if solved */}
        {solvedInCompanyCount > 0 && (
          <div style={{
            marginBottom: '0.85rem',
            padding: '0.4rem 0.6rem',
            background: 'var(--easy-bg)',
            border: '1px solid var(--easy-border)',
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
            height: '5px',
            borderRadius: '3px',
            overflow: 'hidden',
            background: 'var(--bg-secondary)'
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
            <span className="badge badge-neutral" style={{ fontSize: '0.65rem', opacity: 0.6 }}>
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
        color: 'var(--text-main)',
        fontWeight: 600
      }}>
        <span>Explore Questions</span>
        <ChevronRight size={16} />
      </div>
    </div>
  );
}
