import React, { useState, useMemo } from 'react';
import { Target, Award, Plus, X } from 'lucide-react';

export function CompanyReadinessCards({ companies, solvedSet, problemsMap }) {
  const [targetCompanyIds, setTargetCompanyIds] = useState(['google', 'meta', 'amazon', 'citadel']);
  const [selectedToAdd, setSelectedToAdd] = useState('');

  const targetStats = useMemo(() => {
    return targetCompanyIds.map(cId => {
      const comp = companies.find(c => c.id === cId);
      if (!comp) return null;

      // Extract problems for this target company from problemsMap
      const compPeriodsObj = problemsMap ? (problemsMap[comp.id] || {}) : {};
      const compProblems = compPeriodsObj.all || compPeriodsObj.more_6m || compPeriodsObj['30d'] || [];
      const totalCompProblems = compProblems.length || comp.totalProblems;

      let solvedCompCount = 0;
      if (Array.isArray(compProblems) && compProblems.length > 0) {
        compProblems.forEach(p => {
          if (p && p.id && solvedSet.has(p.id)) solvedCompCount++;
        });
      }

      const pct = totalCompProblems > 0 ? Math.round((solvedCompCount / totalCompProblems) * 100) : 0;

      return {
        company: comp,
        solved: solvedCompCount,
        total: totalCompProblems,
        pct
      };
    }).filter(Boolean);
  }, [targetCompanyIds, companies, solvedSet, problemsMap]);

  const handleAddTarget = (e) => {
    const val = e.target.value;
    if (val && !targetCompanyIds.includes(val)) {
      setTargetCompanyIds(prev => [...prev, val]);
    }
    setSelectedToAdd('');
  };

  const handleRemoveTarget = (cId) => {
    setTargetCompanyIds(prev => prev.filter(id => id !== cId));
  };

  return (
    <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Target size={18} color="var(--easy-color)" />
            Target Company Readiness Gauges
          </h3>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Track your completion percentage against your dream target tech companies.
          </p>
        </div>

        {/* Add Target Company Dropdown */}
        <select
          value={selectedToAdd}
          onChange={handleAddTarget}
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
          <option value="">+ Add Target Company</option>
          {companies.filter(c => !targetCompanyIds.includes(c.id)).slice(0, 30).map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Target Companies Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
        {targetStats.map(({ company, solved, total, pct }) => (
          <div key={company.id} style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '1.1rem',
            position: 'relative'
          }}>
            {/* Remove Button */}
            <button
              onClick={() => handleRemoveTarget(company.id)}
              style={{
                position: 'absolute',
                top: '0.75rem',
                right: '0.75rem',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
              title="Remove target"
            >
              <X size={14} />
            </button>

            {/* Company Info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.85rem' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '6px',
                background: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0
              }}>
                {company.logoUrl ? (
                  <img src={company.logoUrl} alt={company.name} style={{ width: '20px', height: '20px', objectFit: 'contain' }} />
                ) : (
                  <span style={{ fontWeight: 800, color: '#1c1917', fontSize: '0.85rem' }}>{company.name.charAt(0)}</span>
                )}
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>{company.name}</h4>
                <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>{solved} / {total} Solved</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ flex: 1, height: '8px', borderRadius: '4px', background: 'var(--bg-card)', overflow: 'hidden' }}>
                <div style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: pct >= 50 ? 'var(--easy-color)' : (pct >= 20 ? 'var(--medium-color)' : 'var(--accent-btn-bg)'),
                  transition: 'width 0.3s ease'
                }} />
              </div>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-main)', width: '38px', textAlign: 'right' }}>
                {pct}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
