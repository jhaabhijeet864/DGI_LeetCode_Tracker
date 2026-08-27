import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { Link } from 'react-router-dom';

export function ProgressDashboard() {
  // Add an API endpoint `getPracticeProgressSummary` in api.ts
  const { data: summary, isLoading } = useQuery({
    queryKey: ['progressSummary'],
    queryFn: api.getPracticeProgressSummary,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) return <div>Loading progress...</div>;
  if (!summary) return <div>No data available</div>;

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: 'auto' }}>
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between' }}>
        <h2>Practice Progress (Last 30 Days)</h2>
        <Link to="/dashboard" style={{ color: '#0070f3' }}>Back to Today's Tasks</Link>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h3>Distinct Independently Solved</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{summary.distinct_independent_solves}</div>
        </div>

        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h3>Assisted Solves</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{summary.assisted_solves}</div>
        </div>

        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h3>Average Active Duration</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            {summary.average_active_duration_seconds ? `${Math.floor(summary.average_active_duration_seconds / 60)}m ${summary.average_active_duration_seconds % 60}s` : 'N/A'}
          </div>
        </div>

        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h3>7-Day Consistency</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            {summary.consistency_days_in_last_7}/7 days
          </div>
        </div>

        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px', backgroundColor: '#eef6ff' }}>
          <h3>Pending Practice Tasks Today</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#0070f3' }}>
            {summary.pending_today}
          </div>
        </div>
      </div>
    </div>
  );
}
