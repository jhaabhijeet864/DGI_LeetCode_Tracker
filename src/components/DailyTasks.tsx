import { Link } from 'react-router-dom';
import { useActivePlan, useTodayTasks, useSkipTaskMutation } from '../hooks/useDailyPlan';
import { useSyncManager } from '../hooks/useSyncManager';

export function DailyTasks() {
  const { data: plan, isLoading: planLoading } = useActivePlan();
  const { data: tasks, isLoading: tasksLoading } = useTodayTasks(plan?.id);
  const skipTask = useSkipTaskMutation();
  const { isSyncing, pendingCount } = useSyncManager();

  if (planLoading || tasksLoading) return <div>Loading your plan...</div>;

  if (!plan) {
    return <div>No active plan found. Please complete onboarding.</div>;
  }

  if (!tasks || tasks.length === 0) {
    return <div>No tasks scheduled for today! You're all caught up.</div>;
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '600px', margin: 'auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>Today's Plan</h2>
        <div style={{ fontSize: '0.9rem', color: '#666' }}>
          {isSyncing && <span>🔄 Syncing...</span>}
          {!isSyncing && pendingCount > 0 && <span>⚠️ {pendingCount} offline actions pending</span>}
          {!isSyncing && pendingCount === 0 && <span>✅ Synced</span>}
        </div>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {tasks.map(task => (
          <div 
            key={task.id} 
            style={{ 
              border: '1px solid #ddd', 
              padding: '1rem', 
              borderRadius: '8px',
              backgroundColor: task.status === 'pending' ? 'white' : '#f9f9f9',
              opacity: task.status === 'pending' ? 1 : 0.7
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontWeight: 'bold', textTransform: 'uppercase', fontSize: '0.8rem', color: '#0070f3' }}>
                {task.task_type}
              </span>
              <span style={{ fontSize: '0.9rem', color: '#555' }}>Status: {task.status}</span>
            </div>
            
            <h3 style={{ margin: '0 0 1rem 0' }}>{task.problem?.title || 'Unknown Problem'}</h3>
            
            {task.status === 'pending' && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link 
                  to={`/practice/${task.id}`}
                  style={{ display: 'inline-block', padding: '0.5rem 1rem', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', textDecoration: 'none' }}
                >
                  Start Practice
                </Link>
                <button 
                  onClick={() => skipTask.mutate({ taskId: task.id, planId: plan.id })}
                  style={{ padding: '0.5rem 1rem', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Skip
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
