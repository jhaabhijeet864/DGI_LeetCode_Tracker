import React, { useMemo } from 'react';
import { Layers, PieChart } from 'lucide-react';

export function SectorDifficultyMatrix({ companies }) {
  const sectorData = useMemo(() => {
    const sectors = [
      'FAANG / MAANG',
      'Quant & High-Frequency',
      'Fintech & Payments',
      'Big Tech',
      'Indian Tech & Global Services',
      'AI & Gaming'
    ];

    return sectors.map(secName => {
      const secCompanies = companies.filter(c => c.categories.includes(secName));
      let easy = 0, medium = 0, hard = 0;
      secCompanies.forEach(c => {
        easy += c.difficulty.EASY || 0;
        medium += c.difficulty.MEDIUM || 0;
        hard += c.difficulty.HARD || 0;
      });
      const total = easy + medium + hard;
      return {
        name: secName,
        count: secCompanies.length,
        totalProblems: total,
        easyPct: total > 0 ? Math.round((easy / total) * 100) : 0,
        medPct: total > 0 ? Math.round((medium / total) * 100) : 0,
        hardPct: total > 0 ? Math.round((hard / total) * 100) : 0
      };
    });
  }, [companies]);

  return (
    <div className="glass-card" style={{ padding: '1.5rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Layers size={18} color="var(--text-muted)" />
          Industry Sector Difficulty Ratios
        </h3>
        <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          Understand the difficulty expectations when targeting specific industry sectors.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        {sectorData.map(sec => (
          <div key={sec.name} style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '1.1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>{sec.name}</span>
              <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 600 }}>{sec.count} Companies</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span>Difficulty Ratio</span>
              <span>
                <span style={{ color: 'var(--easy-color)' }}>{sec.easyPct}% E</span> • {' '}
                <span style={{ color: 'var(--medium-color)' }}>{sec.medPct}% M</span> • {' '}
                <span style={{ color: 'var(--hard-color)' }}>{sec.hardPct}% H</span>
              </span>
            </div>

            <div style={{ display: 'flex', height: '6px', borderRadius: '3px', overflow: 'hidden', background: 'var(--bg-card)' }}>
              <div style={{ width: `${sec.easyPct}%`, background: 'var(--easy-color)' }} />
              <div style={{ width: `${sec.medPct}%`, background: 'var(--medium-color)' }} />
              <div style={{ width: `${sec.hardPct}%`, background: 'var(--hard-color)' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
