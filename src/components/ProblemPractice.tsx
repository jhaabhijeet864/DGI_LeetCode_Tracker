import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useActivePlan, useTodayTasks, useSubmitPracticeAttemptMutation } from '../hooks/useDailyPlan';

export function ProblemPractice() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const { data: plan } = useActivePlan();
  const { data: tasks } = useTodayTasks(plan?.id);
  const submitAttempt = useSubmitPracticeAttemptMutation();

  const task = tasks?.find((t: any) => t.id === taskId);

  const [activeDuration, setActiveDuration] = useState(0);
  const startTimeRef = useRef<number>(performance.now());
  const pausedTimeRef = useRef<number>(0);
  const hiddenTimeRef = useRef<number | null>(null);

  const [outcome, setOutcome] = useState<'solved' | 'failed' | 'timeout' | null>(null);
  const [selfConfidence, setSelfConfidence] = useState<number>(3);
  const [hintCount, setHintCount] = useState<number>(0);
  const [editorialViewed, setEditorialViewed] = useState<boolean>(false);
  const [failureReason, setFailureReason] = useState<string>('');

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        hiddenTimeRef.current = performance.now();
      } else {
        if (hiddenTimeRef.current !== null) {
          pausedTimeRef.current += performance.now() - hiddenTimeRef.current;
          hiddenTimeRef.current = null;
        }
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    const interval = setInterval(() => {
      const now = performance.now();
      const currentHidden = hiddenTimeRef.current !== null ? (now - hiddenTimeRef.current) : 0;
      setActiveDuration(Math.floor((now - startTimeRef.current - pausedTimeRef.current - currentHidden) / 1000));
    }, 1000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(interval);
    };
  }, []);

  if (!task) return <div>Task not found</div>;

  const handleSubmit = async () => {
    if (!outcome) return alert('Select an outcome');
    if (outcome === 'solved' && (!selfConfidence || selfConfidence < 1 || selfConfidence > 5)) return alert('Select valid confidence (1-5)');
    
    const now = performance.now();
    const currentHidden = hiddenTimeRef.current !== null ? (now - hiddenTimeRef.current) : 0;
    const finalDuration = Math.floor((now - startTimeRef.current - pausedTimeRef.current - currentHidden) / 1000);

    await submitAttempt.mutateAsync({
      planId: plan!.id,
      payload: {
        task_id: task.id,
        problem_id: task.problem_id,
        outcome,
        duration_seconds: finalDuration,
        self_confidence: outcome === 'solved' ? selfConfidence : 0,
        hint_count: outcome === 'solved' ? hintCount : 0,
        editorial_viewed: outcome === 'solved' ? editorialViewed : false,
        failure_reason: outcome !== 'solved' ? failureReason : '',
      }
    });

    navigate('/dashboard');
  };

  const handleAbandon = () => {
    if (window.confirm('Are you sure you want to abandon this practice session?')) {
      navigate('/dashboard');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '600px', margin: 'auto' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h2>Practice: {task.problem?.title}</h2>
        <div>Active Time: {Math.floor(activeDuration / 60)}:{(activeDuration % 60).toString().padStart(2, '0')}</div>
      </header>

      {!outcome ? (
        <div>
          <h3>How did it go?</h3>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button onClick={() => setOutcome('solved')}>Solved</button>
            <button onClick={() => setOutcome('failed')}>Failed</button>
            <button onClick={() => setOutcome('timeout')}>Timed Out</button>
          </div>
          <button style={{ marginTop: '2rem' }} onClick={handleAbandon}>Abandon Session</button>
        </div>
      ) : (
        <div>
          {outcome === 'solved' && (
            <>
              <div>
                <label>Confidence (1-5): </label>
                <input type="number" min="1" max="5" value={selfConfidence} onChange={e => setSelfConfidence(Number(e.target.value))} />
              </div>
              <div>
                <label>Hints Used: </label>
                <input type="number" min="0" value={hintCount} onChange={e => setHintCount(Number(e.target.value))} />
              </div>
              <div>
                <label>
                  <input type="checkbox" checked={editorialViewed} onChange={e => setEditorialViewed(e.target.checked)} />
                  Editorial Viewed
                </label>
              </div>
            </>
          )}
          {outcome !== 'solved' && (
            <div>
              <label>Reason / Notes: </label>
              <textarea value={failureReason} onChange={e => setFailureReason(e.target.value)} />
            </div>
          )}
          <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
            <button onClick={() => setOutcome(null)}>Back</button>
            <button onClick={handleSubmit} style={{ backgroundColor: '#0070f3', color: 'white' }}>Submit Attempt</button>
          </div>
        </div>
      )}
    </div>
  );
}
