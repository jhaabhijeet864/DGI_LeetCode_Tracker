import React, { useState, useMemo } from 'react';
import { ArrowRightLeft, Layers, Clock, Award } from 'lucide-react';

export function CompanyComparator({ companies }) {
  const [compAId, setCompAId] = useState('google');
  const [compBId, setCompBId] = useState('meta');

  const compA = useMemo(() => companies.find(c => c.id === compAId) || companies[0], [companies, compAId]);
  const compB = useMemo(() => companies.find(c => c.id === compBId) || companies[1], [companies, compBId]);

  // Overlapping topics calculation
  const commonTopics = useMemo(() => {
    if (!compA || !compB) return [];
    const setB = new Set(compB.topTopics);
    return compA.topTopics.filter(t => setB.has(t));
  }, [compA, compB]);

  const renderCompanyStats = (comp) => {
    if (!comp) return null;
    const totalDiff = (comp.difficulty.EASY || 0) + (comp.difficulty.MEDIUM || 0) + (comp.difficulty.HARD || 0);
    const easyPct = totalDiff > 0 ? Math.round(((comp.difficulty.EASY || 0) / totalDiff) * 100) : 0;
    const medPct = totalDiff > 0 ? Math.round(((comp.difficulty.MEDIUM || 0) / totalDiff) * 100) : 0;
    const hardPct = totalDiff > 0 ? Math.round(((comp.difficulty.HARD || 0) / totalDiff) * 100) : 0;

    return (
      <div style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)',
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        flex: 1
      }}>
        {/* Company Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
            {comp.logoUrl ? (
              <img src={comp.logoUrl} alt={comp.name} style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
            ) : (
              <span style={{ fontWeight: 800, color: '#1c1917' }}>{comp.name.charAt(0)}</span>
            )}
          </div>
          <div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>{comp.name}</h4>
            <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 500 }}>{comp.categories[0]}</span>
          </div>
        </div>

        {/* Stats List */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', fontSize: '0.8rem' }}>
          <div style={{ background: 'var(--bg-card)', padding: '0.6rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Total Questions</span>
            <strong style={{ fontSize: '1.1rem', color: 'var(--text-main)' }}>{comp.totalProblems}</strong>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: '0.6rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Past 30 Days Qs</span>
            <strong style={{ fontSize: '1.1rem', color: 'var(--easy-color)' }}>{comp.periods['30d'] || 0}</strong>
          </div>
        </div>

        {/* Difficulty Ratios */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
            <span>Difficulty Breakdown</span>
            <span>
              <span style={{ color: 'var(--easy-color)' }}>{easyPct}% Easy</span> • {' '}
              <span style={{ color: 'var(--medium-color)' }}>{medPct}% Med</span> • {' '}
              <span style={{ color: 'var(--hard-color)' }}>{hardPct}% Hard</span>
            </span>
          </div>
          <div style={{ display: 'flex', height: '6px', borderRadius: '3px', overflow: 'hidden', background: 'var(--bg-card)' }}>
            <div style={{ width: `${easyPct}%`, background: 'var(--easy-color)' }} />
            <div style={{ width: `${medPct}%`, background: 'var(--medium-color)' }} />
            <div style={{ width: `${hardPct}%`, background: 'var(--hard-color)' }} />
          </div>
        </div>

        {/* Top Topics inline text */}
        <div>
          <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>Top Asked Topics</span>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-main)', lineHeight: 1.5 }}>
            {comp.topTopics.map((t, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span style={{ color: 'var(--text-dim)', margin: '0 0.35rem' }}>•</span>}
                <span style={{ color: commonTopics.includes(t) ? 'var(--easy-color)' : 'var(--text-muted)', fontWeight: commonTopics.includes(t) ? 600 : 400 }}>
                  {t}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="glass-card" style={{ padding: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ArrowRightLeft size={18} color="var(--text-muted)" />
            Company Head-to-Head Comparator
          </h3>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Compare question volume, 30-day velocity, difficulty distribution, and top overlapping topics side-by-side.
          </p>
        </div>

        {/* Select Dropdowns */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select
            value={compAId}
            onChange={(e) => setCompAId(e.target.value)}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              padding: '0.45rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.825rem',
              fontWeight: 600,
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            {companies.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>VS</span>

          <select
            value={compBId}
            onChange={(e) => setCompBId(e.target.value)}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              padding: '0.45rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.825rem',
              fontWeight: 600,
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            {companies.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison Grid */}
      <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
        {renderCompanyStats(compA)}
        {renderCompanyStats(compB)}
      </div>

      {/* Overlapping Insights Pill */}
      {commonTopics.length > 0 && (
        <div style={{
          marginTop: '1rem',
          padding: '0.65rem 1rem',
          background: 'var(--easy-bg)',
          border: '1px solid var(--easy-border)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.8rem',
          color: 'var(--easy-color)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <Award size={15} />
          <span>
            <strong>Common Interview Focus Areas:</strong> {commonTopics.join(', ')} are heavily tested by both {compA.name} and {compB.name}.
          </span>
        </div>
      )}
    </div>
  );
}
