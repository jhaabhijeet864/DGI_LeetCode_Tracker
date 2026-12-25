import React, { useState, useEffect, Component, Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation, matchPath } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CompanyExplorerView } from './components/CompanyExplorerView';
import { CompanyDetailView } from './components/CompanyDetailView';
import { LockedFeatureGate } from './components/LockedFeatureGate';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { useUserTracker } from './hooks/useUserTracker';
import { loadProblemsDataset } from './services/problemsLoaderService';
import { InstitutionalPortalLayout } from './components/portal/InstitutionalPortalLayout';
import { InstitutionalRouteGate } from './components/portal/InstitutionalRouteGate';
import { ProfileView } from './components/ProfileView';

import companiesData from './data/companies.json';
import topicsData from './data/topics.json';

// Lazy-loaded secondary & institutional portal views with background idle preloading
const loadAnalyticsView = () => import('./components/AnalyticsView').then(m => ({ default: m.AnalyticsView }));
const loadMyTrackerView = () => import('./components/MyTrackerView').then(m => ({ default: m.MyTrackerView }));
const loadHODExecutiveView = () => import('./components/portal/HODExecutiveView').then(m => ({ default: m.HODExecutiveView }));
const loadFacultyCohortView = () => import('./components/portal/FacultyCohortView').then(m => ({ default: m.FacultyCohortView }));
const loadStudentInspectorPageView = () => import('./components/portal/StudentInspectorPageView').then(m => ({ default: m.StudentInspectorPageView }));
const loadStudentPortalView = () => import('./components/portal/StudentPortalView').then(m => ({ default: m.StudentPortalView }));

const AnalyticsView = lazy(loadAnalyticsView);
const MyTrackerView = lazy(loadMyTrackerView);
const HODExecutiveView = lazy(loadHODExecutiveView);
const FacultyCohortView = lazy(loadFacultyCohortView);
const StudentInspectorPageView = lazy(loadStudentInspectorPageView);
const StudentPortalView = lazy(loadStudentPortalView);

function RouteLoadingFallback() {
  return (
    <div
      className="glass-card animate-fade-in"
      role="status"
      aria-label="Loading view"
      style={{
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem'
      }}
    >
      <div style={{ height: '28px', width: '240px', borderRadius: '8px', background: 'var(--bg-secondary)' }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div style={{ height: '96px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }} />
        <div style={{ height: '96px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }} />
        <div style={{ height: '96px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }} />
      </div>
      <div style={{ height: '220px', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }} />
    </div>
  );
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error) {
    console.error('App ErrorBoundary caught an error:', error?.message || 'Unknown error');
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#ffffff', background: '#000000', minHeight: '100vh' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#f87171' }}>Something went wrong.</h2>
          <p style={{ color: '#a1a1aa', marginBottom: '1.5rem' }}>{this.state.error?.message || 'An unexpected UI error occurred.'}</p>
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

function MainAppContent({ theme, onToggleTheme, problemsData, isLoadingProblems }) {
  const tracker = useUserTracker(problemsData);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header
        solvedCount={tracker.solvedCount}
        bookmarkCount={tracker.bookmarkCount}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="app-container" style={{ flex: 1, paddingTop: '1.5rem' }}>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route 
              path="/" 
              element={
                <CompanyExplorerView
                  companies={companiesData}
                  solvedSet={tracker.solved}
                  problemsMap={problemsData || {}}
                />
              } 
            />
            <Route 
              path="/company/:companyId" 
              element={
                <CompanyDetailView
                  companies={companiesData}
                  problemsMap={problemsData || {}}
                  isLoadingProblems={isLoadingProblems}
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
                    activityHistory={tracker.activityHistory}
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
                    isLoadingProblems={isLoadingProblems}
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
                    key="profile-overview"
                    companies={companiesData}
                    solvedSet={tracker.solved}
                    problemsMap={problemsData || {}}
                    syncLeetCodeData={tracker.syncLeetCodeData}
                    activityHistory={tracker.activityHistory}
                    mode="overview"
                  />
                </LockedFeatureGate>
              } 
            />
            <Route 
              path="/profile/edit" 
              element={
                <LockedFeatureGate
                  title="Unlock User Profile"
                  description="Sign in or create a free account to view and customize your candidate profile, avatar, and social links."
                >
                  <ProfileView
                    key="profile-edit"
                    companies={companiesData}
                    solvedSet={tracker.solved}
                    problemsMap={problemsData || {}}
                    syncLeetCodeData={tracker.syncLeetCodeData}
                    activityHistory={tracker.activityHistory}
                    mode="edit"
                  />
                </LockedFeatureGate>
              } 
            />
            <Route 
              path="/portal/*" 
              element={
                <InstitutionalRouteGate allowedRoles={['faculty', 'professor', 'hod', 'org_admin', 'superadmin', 'student']}>
                  <InstitutionalPortalLayout theme={theme} onToggleTheme={onToggleTheme}>
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <Routes>
                        <Route 
                          path="hod" 
                          element={
                            <InstitutionalRouteGate allowedRoles={['faculty', 'professor', 'hod', 'org_admin', 'superadmin']}>
                              <HODExecutiveView />
                            </InstitutionalRouteGate>
                          } 
                        />
                        <Route 
                          path="faculty" 
                          element={
                            <InstitutionalRouteGate allowedRoles={['faculty', 'professor', 'hod', 'org_admin', 'superadmin']}>
                              <FacultyCohortView />
                            </InstitutionalRouteGate>
                          } 
                        />
                        <Route 
                          path="inspector/:rollNumber" 
                          element={
                            <InstitutionalRouteGate allowedRoles={['faculty', 'professor', 'hod', 'org_admin', 'superadmin']}>
                              <StudentInspectorPageView />
                            </InstitutionalRouteGate>
                          } 
                        />
                        <Route path="student" element={<StudentRouteOrRedirect />} />
                        <Route path="*" element={<PortalDefaultRedirect />} />
                      </Routes>
                    </Suspense>
                  </InstitutionalPortalLayout>
                </InstitutionalRouteGate>
              } 
            />
          </Routes>
        </Suspense>
      </main>

      <AuthModal />

      <Footer />
    </div>
  );
}

function StudentRouteOrRedirect() {
  const { role } = useAuth();
  if (role === 'faculty' || role === 'professor') {
    return <Navigate to="/portal/faculty" replace />;
  }
  if (role === 'hod' || role === 'org_admin' || role === 'superadmin') {
    return <Navigate to="/portal/hod" replace />;
  }
  return <StudentPortalView />;
}

function PortalDefaultRedirect() {
  const { role } = useAuth();
  const target = role === 'student'
    ? 'student'
    : (role === 'faculty' || role === 'professor')
      ? 'faculty'
      : 'hod';
  return <Navigate to={target} replace />;
}

function VercelAnalyticsTracker() {
  const location = useLocation();
  const path = location.pathname || '/';

  let route = path;
  if (matchPath('/company/:companyId', path)) {
    route = '/company/[companyId]';
  } else if (matchPath('/portal/inspector/:rollNumber', path)) {
    route = '/portal/inspector/[rollNumber]';
  }

  return <Analytics route={route} path={path} />;
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  const [problemsData, setProblemsData] = useState(null);
  const [isLoadingProblems, setIsLoadingProblems] = useState(true);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    let mounted = true;
    setIsLoadingProblems(true);
    loadProblemsDataset()
      .then((data) => {
        if (mounted) {
          setProblemsData(data);
          setIsLoadingProblems(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load problems dataset:', err?.message || 'Network error');
        if (mounted) setIsLoadingProblems(false);
      });

    const handleDatasetReloaded = () => {
      loadProblemsDataset()
        .then((freshData) => {
          if (mounted && freshData) {
            setProblemsData({ ...freshData });
          }
        })
        .catch(() => {});
    };

    window.addEventListener('dgi_problems_dataset_reloaded', handleDatasetReloaded);

    // Preload secondary route chunks during browser idle time so tab switches never block
    const idleTimer = setTimeout(() => {
      loadMyTrackerView().catch(() => {});
      loadAnalyticsView().catch(() => {});
      loadStudentPortalView().catch(() => {});
    }, 350);

    return () => {
      mounted = false;
      clearTimeout(idleTimer);
      window.removeEventListener('dgi_problems_dataset_reloaded', handleDatasetReloaded);
    };
  }, []);

  const handleToggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'cream' : 'dark');
  };

  return (
    <ErrorBoundary>
      <AuthProvider>
        <HashRouter>
          <MainAppContent
            theme={theme}
            onToggleTheme={handleToggleTheme}
            problemsData={problemsData}
            isLoadingProblems={isLoadingProblems}
          />
          <VercelAnalyticsTracker />
        </HashRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
