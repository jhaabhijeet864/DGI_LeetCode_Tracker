import React, { useState, useEffect, Component } from 'react';
import { HashRouter, Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { Header } from './components/Header';
import { CompanyExplorerView } from './components/CompanyExplorerView';
import { CompanyDetailView } from './components/CompanyDetailView';
import { AnalyticsView } from './components/AnalyticsView';
import { MyTrackerView } from './components/MyTrackerView';
import { ProfileView } from './components/ProfileView';
import { LockedFeatureGate } from './components/LockedFeatureGate';
import { AuthProvider } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { useUserTracker } from './hooks/useUserTracker';

// Institutional Academic Portal Components
import { InstitutionalPortalLayout } from './components/portal/InstitutionalPortalLayout';
import { InstitutionalRouteGate } from './components/portal/InstitutionalRouteGate';
import { HODExecutiveView } from './components/portal/HODExecutiveView';
import { FacultyCohortView } from './components/portal/FacultyCohortView';
import { StudentPortalView } from './components/portal/StudentPortalView';

import companiesData from './data/companies.json';
import topicsData from './data/topics.json';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('App ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#ffffff', background: '#000000', minHeight: '100vh' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f87171' }}>Something went wrong.</h2>
          <p style={{ color: '#a1a1aa', marginBottom: '1.5rem' }}>{this.state.error?.toString()}</p>
          <button 
            onClick={() => window.location.reload()} 
            style={{ padding: '0.6rem 1.2rem', background: '#27272a', color: '#fff', border: '1px solid #3f3f46', borderRadius: '6px', cursor: 'pointer' }}
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function MainAppRoutes({ theme, onToggleTheme, problemsData }) {
  const tracker = useUserTracker();
  const location = useLocation();
  const navigate = useNavigate();

  const isPortal = location.pathname.startsWith('/portal');

  // If inside the sandboxed Institutional Academic Portal
  if (isPortal) {
    return (
      <InstitutionalPortalLayout theme={theme} onToggleTheme={onToggleTheme}>
        <Routes>
          <Route path="/portal" element={<Navigate to="/portal/hod" replace />} />
          <Route 
            path="/portal/hod" 
            element={
              <InstitutionalRouteGate allowedRoles={['org_admin', 'superadmin']}>
                <HODExecutiveView onNavigateToBatch={() => navigate('/portal/faculty')} />
              </InstitutionalRouteGate>
            } 
          />
          <Route 
            path="/portal/faculty" 
            element={
              <InstitutionalRouteGate allowedRoles={['professor', 'org_admin', 'superadmin']}>
                <FacultyCohortView />
              </InstitutionalRouteGate>
            } 
          />
          <Route 
            path="/portal/student" 
            element={
              <InstitutionalRouteGate allowedRoles={['student', 'professor', 'org_admin', 'superadmin']}>
                <StudentPortalView />
              </InstitutionalRouteGate>
            } 
          />
        </Routes>
      </InstitutionalPortalLayout>
    );
  }

  // Public DSA Hub Experience
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header
        solvedCount={tracker.solvedCount}
        bookmarkCount={tracker.bookmarkCount}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="app-container" style={{ flex: 1, paddingTop: '1.5rem' }}>
        <Routes>
          <Route 
            path="/" 
            element={
              <CompanyExplorerView
                companies={companiesData}
                solvedSet={tracker.solved}
              />
            } 
          />
          <Route 
            path="/company/:companyId" 
            element={
              <CompanyDetailView
                companies={companiesData}
                problemsMap={problemsData || {}}
                solvedSet={tracker.solved}
                bookmarkSet={tracker.bookmarks}
                onToggleSolved={tracker.toggleSolved}
                onToggleBookmark={tracker.toggleBookmark}
              />
            } 
          />
          <Route 
            path="/analytics" 
            element={
              <LockedFeatureGate
                title="Unlock Analytics & Insights"
                description="Sign in or create a free account to view company DSA problem volume, topic distributions, and difficulty analytics."
              >
                <AnalyticsView
                  companies={companiesData}
                  topics={topicsData}
                  solvedCount={tracker.solvedCount}
                />
              </LockedFeatureGate>
            } 
          />
          <Route 
            path="/tracker" 
            element={
              <LockedFeatureGate
                title="Unlock Personal Study Tracker"
                description="Sign in or create a free account to log your solved problems, save bookmarked questions, and track your interview readiness."
              >
                <MyTrackerView
                  tracker={tracker}
                  problemsMap={problemsData || {}}
                  companies={companiesData}
                />
              </LockedFeatureGate>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <LockedFeatureGate
                title="Unlock User Profile"
                description="Sign in or create a free account to view and customize your candidate profile, avatar, and social links."
              >
                <ProfileView
                  companies={companiesData}
                  solvedSet={tracker.solved}
                  problemsMap={problemsData || {}}
                />
              </LockedFeatureGate>
            } 
          />
        </Routes>
      </main>

      <AuthModal />

      <footer style={{
        borderTop: '1px solid var(--border-color)',
        padding: '1.75rem 1.5rem',
        marginTop: '3rem',
        background: 'var(--bg-primary)',
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: '0.825rem'
      }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
          <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>
            DGI LeetCode Tracker — Curated Company-Wise LeetCode DSA Hub
          </p>
          <p style={{ fontSize: '0.75rem' }}>
            Built with React, Vite & Modern CSS • 470+ Tech Companies
          </p>
        </div>
      </footer>
    </div>
  );
}

export function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('algovault_theme') || 'dark';
  });

  const [problemsData, setProblemsData] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('algovault_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'cream' : 'dark'));
  };

  useEffect(() => {
    let isMounted = true;
    fetch('/data/problems.json')
      .then(res => res.json())
      .then(data => {
        if (isMounted) setProblemsData(data);
      })
      .catch(err => console.error('Failed to load problems data', err));

    return () => { isMounted = false; };
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <HashRouter>
          <MainAppRoutes
            theme={theme}
            onToggleTheme={toggleTheme}
            problemsData={problemsData}
          />
        </HashRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
