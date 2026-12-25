import React, { useState, useMemo, useEffect } from 'react';
import { Target, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEFAULT_TARGETS = ['google', 'meta', 'amazon', 'citadel'];

const getTargetStorageKey = (u) =>
  u?.id ? `dgi_target_companies_${u.id}` : (u?.email ? `dgi_target_companies_${u.email}` : 'dgi_target_companies_default');

export function CompanyReadinessCards({
  companies = [],
  solvedSet = new Set(),
  problemsMap = {},
  selectedCompanyId = '',
  onSelectCompany
}) {
  const { user } = useAuth();
  const [targetCompanyIds, setTargetCompanyIds] = useState(() => {
    try {
      const saved = localStorage.getItem(getTargetStorageKey(user));
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return DEFAULT_TARGETS;
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(getTargetStorageKey(user));
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setTargetCompanyIds(parsed);
          return;
        }
      }
      setTargetCompanyIds(DEFAULT_TARGETS);
    } catch (e) {
      setTargetCompanyIds(DEFAULT_TARGETS);
    }
  }, [user?.id, user?.email]);

  const persistTargets = (nextIds) => {
    try {
      localStorage.setItem(getTargetStorageKey(user), JSON.stringify(nextIds));
    } catch (e) {}
  };

  const targetStats = useMemo(() => {
    return targetCompanyIds.map(cId => {
      const comp = companies.find(c => c.id === cId);
      if (!comp) return null;

      const compPeriodsObj = problemsMap ? (problemsMap[comp.id] || {}) : {};
      const compProblems = compPeriodsObj.all || compPeriodsObj.more_6m || compPeriodsObj['30d'] || [];
      const totalCompProblems = compProblems.length || comp.totalProblems || 0;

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
      const next = [...targetCompanyIds, val];
      setTargetCompanyIds(next);
      persistTargets(next);
    }
  };

  const handleRemoveTarget = (e, cId) => {
    e.stopPropagation();
    const next = targetCompanyIds.filter(id => id !== cId);
    setTargetCompanyIds(next);
    persistTargets(next);
    if (selectedCompanyId === cId && onSelectCompany) {
      onSelectCompany('');
    }
  };

  const handleCardClick = (cId) => {
    if (!onSelectCompany) return;
    onSelectCompany(selectedCompanyId === cId ? '' : cId);
  };

  return (
    <section className="glass-card" style={{ padding: '1.15rem 1.35rem', borderRadius: 'var(--radius-lg)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.9rem' }}>
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
            <Target size={16} color="var(--easy-color)" />
            Company Progress
          </h2>
          <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', margin: '0.15rem 0 0 0' }}>
            Select a company to filter its questions below.
          </p>
        </div>

        <select
          value=""
          onChange={handleAddTarget}
          aria-label="Add target company"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-main)',
            padding: '0.4rem 0.75rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.775rem',
            fontWeight: 600,
            outline: 'none',
            cursor: 'pointer'
          }}
        >
          <option value="">+ Add Company</option>
          {companies.filter(c => !targetCompanyIds.includes(c.id)).map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {targetStats.length === 0 ? (
        <div style={{ padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-color)', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          No target companies pinned. Use <strong>+ Add Company</strong> to track company completion.
        </div>
      ) : (
        <div className="tracker-company-grid">
          {targetStats.map(({ company, solved, total, pct }) => {
            const isActive = selectedCompanyId === company.id;
            return (
              <div
                key={company.id}
                role="button"
                tabIndex={0}
                onClick={() => handleCardClick(company.id)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardClick(company.id);
                  }
                }}
                className={`tracker-company-card ${isActive ? 'active' : ''}`}
                aria-pressed={isActive}
              >
                <button
                  type="button"
                  onClick={(e) => handleRemoveTarget(e, company.id)}
                  onKeyDown={(e) => e.stopPropagation()}
                  style={{
                    position: 'absolute',
                    top: '0.6rem',
                    right: '0.6rem',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '0.15rem',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}
                  title={`Remove ${company.name}`}
                  aria-label={`Remove ${company.name}`}
                >
                  <X size={13} />
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.65rem', paddingRight: '1.25rem' }}>
                  <div style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '6px',
                    background: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    flexShrink: 0
                  }}>
                    {company.logoUrl ? (
                      <img src={company.logoUrl} alt={company.name} style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
                    ) : (
                      <span style={{ fontWeight: 800, color: '#1c1917', fontSize: '0.8rem' }}>{company.name.charAt(0)}</span>
                    )}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {company.name}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {solved} / {total} solved
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{ flex: 1, height: '5px', borderRadius: '3px', background: 'var(--bg-card)', overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.max(pct, solved > 0 ? 3 : 0)}%`,
                      height: '100%',
                      borderRadius: '3px',
                      background: pct >= 50 ? 'var(--easy-color)' : (isActive ? '#f97316' : 'rgba(255, 255, 255, 0.35)'),
                      transition: 'width 0.25s ease'
                    }} />
                  </div>
                  <span style={{ fontSize: '0.775rem', fontWeight: 800, color: isActive ? '#f97316' : 'var(--text-main)', minWidth: '30px', textAlign: 'right' }}>
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
