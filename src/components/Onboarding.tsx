import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export function Onboarding() {
  const queryClient = useQueryClient();
  const [targetType, setTargetType] = useState<'Campus' | 'Product OA' | 'Mock Interviews'>('Campus');
  const [targetDate, setTargetDate] = useState<string>(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
  const [dailyMinutes, setDailyMinutes] = useState<number>(60);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      // 1. Update Profile
      await api.updateProfile({
        target_type: targetType,
        target_date: new Date(targetDate).toISOString(),
        daily_minutes: dailyMinutes,
        onboarding_complete: true,
      });

      // 2. Start Default Free Plan (generates active plan & tasks)
      await api.startDefaultFreePlan();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['activePlan'] });
    },
    onError: (err: any) => {
      setError(err.message || 'Failed to complete onboarding');
    }
  });

  return (
    <div className="onboarding-container" style={{ padding: '2rem', maxWidth: '400px', margin: 'auto' }}>
      <h2>Welcome to DGI Tracker</h2>
      <p>Let's personalize your daily plan.</p>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <div style={{ marginBottom: '1rem' }}>
        <label>Goal:</label>
        <select value={targetType} onChange={(e) => setTargetType(e.target.value as any)} style={{ display: 'block', width: '100%', padding: '0.5rem' }}>
          <option value="Campus">Campus Placements</option>
          <option value="Product OA">Product Company OA</option>
          <option value="Mock Interviews">Mock Interviews</option>
        </select>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label>Target Date:</label>
        <input 
          type="date" 
          value={targetDate} 
          onChange={(e) => setTargetDate(e.target.value)} 
          style={{ display: 'block', width: '100%', padding: '0.5rem' }} 
        />
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label>Daily Commitment (minutes):</label>
        <input 
          type="number" 
          value={dailyMinutes} 
          onChange={(e) => setDailyMinutes(Number(e.target.value))} 
          min="15" max="360"
          style={{ display: 'block', width: '100%', padding: '0.5rem' }} 
        />
      </div>

      <button 
        onClick={() => mutation.mutate()} 
        disabled={mutation.isPending}
        style={{ padding: '0.75rem', width: '100%', backgroundColor: '#0070f3', color: 'white', border: 'none', borderRadius: '4px' }}
      >
        {mutation.isPending ? 'Saving...' : 'Start My Plan'}
      </button>
    </div>
  );
}
