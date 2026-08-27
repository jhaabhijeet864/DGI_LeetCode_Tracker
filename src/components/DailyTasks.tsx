import React from 'react';
import { Link } from 'react-router-dom';
import { useActivePlans, useTodayTasks, useSkipTaskMutation } from '../hooks/useDailyPlan';
import { useSyncManager } from '../hooks/useSyncManager';
import { SprintUpsell } from './SprintUpsell';

function TaskList({ planId, title }: { planId: string; title: string }) {
  const { data: tasks, isLoading } = useTodayTasks(planId);
  const skipTask = useSkipTaskMutation();

  if (isLoading) return <div>Loading {title}...</div>;
  if (!tasks || tasks.length === 0) return <div>No tasks scheduled for {title} today!</div>;

  return (
    <div style={{ marginBottom: '2rem' }}>
      <h3 style={{ borderBottom: '1px solid #eee', paddingBottom: '0.5rem', marginBottom: '1rem' }}>{title}</h3>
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
            
            <h4 style={{ margin: '0 0 1rem 0' }}>{task.problem?.title || 'Unknown Problem'}</h4>
            
            {task.status === 'pending' && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link 
                  to={`/practice/${task.id}`}
                  style={{ display: 'inline-block', padding: '0.5rem 1rem', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', textDecoration: 'none' }}
                >
                  Start Practice
                </Link>
                <button 
                  onClick={() => skipTask.mutate({ taskId: task.id, planId })}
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

export function DailyTasks() {
  const { data: plans, isLoading: plansLoading } = useActivePlans();
  const { isSyncing, pendingCount } = useSyncManager();

  if (plansLoading) return <div>Loading your plans...</div>;

  const freePlan = plans?.find(p => p.plan_kind === 'free');
  const paidPlan = plans?.find(p => p.plan_kind === 'paid' && p.product_id === 'oa_rescue_7d');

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

      {freePlan ? (
        <TaskList planId={freePlan.id} title="Daily Free Plan" />
      ) : (
        <div style={{ marginBottom: '2rem' }}>No active free plan found. Please complete onboarding.</div>
      )}

      <div style={{ marginTop: '2rem' }}>
        <SprintUpsell productId="oa_rescue_7d" entitlementKey="oa_rescue_7d" />
        {paidPlan && (
          <div style={{ marginTop: '1.5rem' }}>
            <TaskList planId={paidPlan.id} title="7-Day OA Rescue Sprint Tasks" />
          </div>
        )}
      </div>
    </div>
  );
}
