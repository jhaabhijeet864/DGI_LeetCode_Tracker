import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { useProfile } from './hooks/useDailyPlan';
import { Onboarding } from './components/Onboarding';
import { DailyTasks } from './components/DailyTasks';
import { ProblemPractice } from './components/ProblemPractice';
import { ProgressDashboard } from './components/ProgressDashboard';

function App() {
  const { data: profile, isLoading } = useProfile();

  if (isLoading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading your profile...</div>;
  }

  if (!profile || !profile.onboarding_complete) {
    return <Onboarding />;
  }

  return (
    <Router>
      <div style={{ minHeight: '100vh', backgroundColor: '#fafafa' }}>
        <header style={{ padding: '1rem', backgroundColor: 'white', borderBottom: '1px solid #eaeaea', display: 'flex', justifyContent: 'space-between' }}>
          <h1 style={{ margin: 0, fontSize: '1.2rem' }}>DinoCode</h1>
          <nav style={{ display: 'flex', gap: '1rem' }}>
            <Link to="/dashboard" style={{ color: '#555', textDecoration: 'none' }}>Today's Plan</Link>
            <Link to="/progress" style={{ color: '#555', textDecoration: 'none' }}>Progress Dashboard</Link>
          </nav>
        </header>
        
        <main style={{ padding: '2rem 0' }}>
          <Routes>
            <Route path="/dashboard" element={<DailyTasks />} />
            <Route path="/practice/:taskId" element={<ProblemPractice />} />
            <Route path="/progress" element={<ProgressDashboard />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
