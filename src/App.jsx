import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { CompanyExplorerView } from './components/CompanyExplorerView';
import { CompanyDetailView } from './components/CompanyDetailView';
import { AnalyticsView } from './components/AnalyticsView';
import { MyTrackerView } from './components/MyTrackerView';
import { useUserTracker } from './hooks/useUserTracker';

import companiesData from './data/companies.json';
import topicsData from './data/topics.json';

export function App() {
  const [activeTab, setActiveTab] = useState('explorer'); // 'explorer', 'analytics', 'tracker'
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [problemsData, setProblemsData] = useState(null);
  const [isLoadingProblems, setIsLoadingProblems] = useState(false);

  const tracker = useUserTracker();

  // Load problems.json lazily/in background
  useEffect(() => {
    let isMounted = true;
    setIsLoadingProblems(true);
    fetch('/data/problems.json')
      .then(res => res.json())
      .then(data => {
        if (isMounted) {
          setProblemsData(data);
          setIsLoadingProblems(false);
        }
      })
      .catch(err => {
        console.error('Failed to load problems data', err);
        if (isMounted) setIsLoadingProblems(false);
      });

    return () => { isMounted = false; };
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        solvedCount={tracker.solvedCount}
        bookmarkCount={tracker.bookmarkCount}
        onResetCompany={() => setSelectedCompany(null)}
      />

      {/* Main Content Area */}
      <main className="app-container" style={{ flex: 1, paddingTop: '1.5rem' }}>
        {activeTab === 'explorer' && (
          selectedCompany ? (
            problemsData ? (
              <CompanyDetailView
                company={selectedCompany}
                problemsMap={problemsData}
                onBack={() => setSelectedCompany(null)}
                solvedSet={tracker.solved}
                bookmarkSet={tracker.bookmarks}
                onToggleSolved={tracker.toggleSolved}
                onToggleBookmark={tracker.toggleBookmark}
              />
            ) : (
              <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
                  ⚡ Loading company problem index...
                </p>
              </div>
            )
          ) : (
            <CompanyExplorerView
              companies={companiesData}
              onSelectCompany={(company) => setSelectedCompany(company)}
              solvedSet={tracker.solved}
            />
          )
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            companies={companiesData}
            topics={topicsData}
          />
        )}

        {activeTab === 'tracker' && (
          <MyTrackerView
            tracker={tracker}
            problemsMap={problemsData || {}}
            companies={companiesData}
          />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--border-color)',
        padding: '2rem 1.5rem',
        marginTop: '3rem',
        background: 'rgba(9, 13, 22, 0.95)',
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: '0.85rem'
      }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
          <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>
            AlgoVault — Curated Company-Wise LeetCode DSA Hub
          </p>
          <p style={{ fontSize: '0.75rem' }}>
            Built with React, Vite & Modern Vanilla CSS • Data aggregated from 470+ company repositories
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
