import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookmarkCheck, BarChart3 } from 'lucide-react';
import { MyTrackerView } from './MyTrackerView';
import { AnalyticsView } from './AnalyticsView';

export function AnalyticsAndTrackerView({
  tracker,
  problemsMap,
  isLoadingProblems,
  companies,
  topics
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeSubTab = rawTab === 'insights' ? 'insights' : 'tracker';

  const handleSelectSubTab = (tab) => {
    setSearchParams(tab === 'insights' ? { tab: 'insights' } : { tab: 'tracker' }, { replace: true });
  };

  return (
    <div className="analytics-workspace-shell animate-fade-in">
      {/* Unified Workspace Header */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        paddingBottom: '0.25rem'
      }}>
        <div>
          <h1 style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
            Analytics &amp; Tracking
          </h1>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {activeSubTab === 'tracker'
              ? 'Manage solved problems, target company progress, and saved bookmarks in one workspace.'
              : 'Explore company question volumes, sector difficulty expectations, and DSA topic frequency patterns.'}
          </p>
        </div>

        {/* Clean 2-Mode Sub-Switcher */}
        <div className="analytics-subtabs" role="tablist" aria-label="Analytics workspace mode">
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'tracker'}
            onClick={() => handleSelectSubTab('tracker')}
            className={`analytics-subtab-btn ${activeSubTab === 'tracker' ? 'active' : ''}`}
          >
            <BookmarkCheck size={15} color={activeSubTab === 'tracker' ? '#f97316' : 'currentColor'} />
            <span>Problem Tracker</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'insights'}
            onClick={() => handleSelectSubTab('insights')}
            className={`analytics-subtab-btn ${activeSubTab === 'insights' ? 'active' : ''}`}
          >
            <BarChart3 size={15} color={activeSubTab === 'insights' ? '#f97316' : 'currentColor'} />
            <span>Intelligence &amp; Insights</span>
          </button>
        </div>
      </header>

      {/* Active Workspace Body */}
      {activeSubTab === 'tracker' ? (
        <MyTrackerView
          embedded
          tracker={tracker}
          problemsMap={problemsMap}
          isLoadingProblems={isLoadingProblems}
          companies={companies}
        />
      ) : (
        <AnalyticsView
          embedded
          companies={companies}
          topics={topics}
          solvedCount={tracker?.solvedCount || 0}
          activityHistory={tracker?.activityHistory || null}
        />
      )}
    </div>
  );
}
