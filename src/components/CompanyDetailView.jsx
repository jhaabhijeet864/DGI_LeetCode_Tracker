import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock } from 'lucide-react';
import { ProblemTable } from './ProblemTable';

const PERIOD_TABS = [
  { id: '30d', label: 'Past 30 Days' },
  { id: '3m', label: 'Past 3 Months' },
  { id: '6m', label: 'Past 6 Months' },
  { id: 'more_6m', label: 'More Than 6 Months' },
  { id: 'all', label: 'All Time' }
];

export function CompanyDetailView({ 
  companies, 
  problemsMap, 
  isLoadingProblems = false,
  solvedSet, 
  bookmarkSet, 
  onToggleSolved, 
  onToggleBookmark 
}) {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const [activePeriod, setActivePeriod] = useState('all');
  const [imgError, setImgError] = useState(false);

  const company = useMemo(() => {
    return companies.find(c => c.id === companyId) || null;
  }, [companies, companyId]);

  const companyProblemsObj = useMemo(() => {
    return (problemsMap && companyId && problemsMap[companyId]) ? problemsMap[companyId] : {};
  }, [problemsMap, companyId]);

  const currentProblems = companyProblemsObj[activePeriod] || [];

  // Topics for filter
  const topicsList = useMemo(() => {
    const set = new Set();
    currentProblems.forEach(p => {
      if (p.topics) p.topics.forEach(t => set.add(t));
    });
    return Array.from(set).sort();
  }, [currentProblems]);

  // Solved count in current company
  const companySolvedCount = useMemo(() => {
    let count = 0;
    currentProblems.forEach(p => {
      if (solvedSet.has(p.id)) count++;
    });
    return count;
  }, [currentProblems, solvedSet]);

  const solvedPct = currentProblems.length > 0 
    ? Math.round((companySolvedCount / currentProblems.length) * 100) 
    : 0;

  if (!company) {
    return (
      <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
          Company Not Found
        </h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          The requested company ID "{companyId}" does not exist.
        </p>
        <button onClick={() => navigate('/')} className="btn btn-primary">
          <ArrowLeft size={16} /> Back to Companies
        </button>
      </div>
    );
  }

  const initial = company.name.charAt(0).toUpperCase();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Navigation Header */}
      <div>
        <button
          onClick={() => navigate('/')}
          className="btn btn-secondary"
          style={{ padding: '0.4rem 0.8rem', fontSize: '0.825rem', marginBottom: '1rem' }}
        >
          <ArrowLeft size={16} />
          Back to Companies
        </button>

        {/* Company Header Card */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {/* Company Logo Image */}
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '12px',
                background: '#ffffff',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0
              }}>
                {!imgError && company.logoUrl ? (
                  <img
                    src={company.logoUrl}
                    alt={company.name}
                    onError={() => setImgError(true)}
                    style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                  />
                ) : (
                  <span style={{ fontWeight: 800, fontSize: '1.5rem', color: '#1c1917' }}>
                    {initial}
                  </span>
                )}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                    {company.name}
                  </h1>
                  {company.categories.map((cat, i) => (
                    <span key={i} className="badge badge-accent">
                      {cat}
                    </span>
                  ))}
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  Curated LeetCode DSA interview questions
                </p>
              </div>
            </div>

            {/* Quick Stats Badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                padding: '0.65rem 1.1rem',
                borderRadius: 'var(--radius-md)',
                textAlign: 'center'
              }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Total Questions</span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  {company.totalProblems}
                </span>
              </div>

              <div style={{
                background: 'var(--easy-bg)',
                border: '1px solid var(--easy-border)',
                padding: '0.65rem 1.1rem',
                borderRadius: 'var(--radius-md)',
                textAlign: 'center'
              }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--easy-color)', display: 'block', fontWeight: 600 }}>
                  Progress Solved
                </span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--easy-color)' }}>
                  {companySolvedCount} / {currentProblems.length} ({solvedPct}%)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Time Window Tab Switcher */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.4rem',
        background: 'var(--bg-secondary)',
        padding: '0.3rem',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-color)',
        overflowX: 'auto'
      }}>
        {PERIOD_TABS.map(tab => {
          const count = (companyProblemsObj[tab.id] || []).length;
          const isActive = activePeriod === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActivePeriod(tab.id)}
              className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.825rem',
                whiteSpace: 'nowrap'
              }}
            >
              <Clock size={14} />
              <span>{tab.label}</span>
              <span style={{
                fontSize: '0.7rem',
                background: isActive ? 'var(--bg-card)' : 'var(--bg-secondary)',
                color: isActive ? 'var(--accent-btn-text)' : 'var(--text-muted)',
                padding: '0.1rem 0.4rem',
                borderRadius: '999px',
                fontWeight: 700
              }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Problem Table */}
      {isLoadingProblems && currentProblems.length === 0 ? (
        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading {company.name} problem dataset...
        </div>
      ) : (
        <ProblemTable
          problems={currentProblems}
          solvedSet={solvedSet}
          bookmarkSet={bookmarkSet}
          onToggleSolved={onToggleSolved}
          onToggleBookmark={onToggleBookmark}
          topicsList={topicsList}
        />
      )}
    </div>
  );
}
