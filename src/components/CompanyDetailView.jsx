import React, { useState, useMemo } from 'react';
import { ArrowLeft, Clock, Layers, Award, CheckCircle2, Star, ExternalLink } from 'lucide-react';
import { ProblemTable } from './ProblemTable';

const PERIOD_TABS = [
  { id: '30d', label: 'Past 30 Days' },
  { id: '3m', label: 'Past 3 Months' },
  { id: '6m', label: 'Past 6 Months' },
  { id: 'more_6m', label: 'More Than 6 Months' },
  { id: 'all', label: 'All Time' }
];

export function CompanyDetailView({ 
  company, 
  problemsMap, 
  onBack, 
  solvedSet, 
  bookmarkSet, 
  onToggleSolved, 
  onToggleBookmark 
}) {
  const [activePeriod, setActivePeriod] = useState('all');

  const companyProblemsObj = problemsMap[company.id] || {};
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Navigation Header */}
      <div>
        <button
          onClick={onBack}
          className="btn btn-secondary"
          style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', marginBottom: '1rem' }}
        >
          <ArrowLeft size={16} />
          Back to Companies
        </button>

        {/* Company Header Card */}
        <div className="glass-card" style={{ padding: '1.75rem', background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(31, 41, 55, 0.8) 100%)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.75rem',
                color: '#ffffff',
                boxShadow: '0 8px 20px rgba(99, 102, 241, 0.35)'
              }}>
                {company.name.charAt(0).toUpperCase()}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
                    {company.name}
                  </h1>
                  {company.categories.map((cat, i) => (
                    <span key={i} className="badge badge-accent">
                      {cat}
                    </span>
                  ))}
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Most asked LeetCode questions in technical interviews
                </p>
              </div>
            </div>

            {/* Quick Stats Badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-color)',
                padding: '0.75rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                textAlign: 'center'
              }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Total Questions</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff' }}>
                  {company.totalProblems}
                </span>
              </div>

              <div style={{
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                padding: '0.75rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                textAlign: 'center'
              }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--easy-color)', display: 'block', fontWeight: 600 }}>
                  Progress Solved
                </span>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--easy-color)' }}>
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
        gap: '0.5rem',
        background: 'var(--bg-secondary)',
        padding: '0.35rem',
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
                padding: '0.55rem 1.1rem',
                fontSize: '0.85rem',
                whiteSpace: 'nowrap'
              }}
            >
              <Clock size={14} />
              <span>{tab.label}</span>
              <span style={{
                fontSize: '0.7rem',
                background: isActive ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.08)',
                padding: '0.15rem 0.45rem',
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
      <ProblemTable
        problems={currentProblems}
        solvedSet={solvedSet}
        bookmarkSet={bookmarkSet}
        onToggleSolved={onToggleSolved}
        onToggleBookmark={onToggleBookmark}
        topicsList={topicsList}
      />
    </div>
  );
}
