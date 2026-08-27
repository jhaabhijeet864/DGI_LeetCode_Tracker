import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { dbOperations, SyncQueueItem } from '../lib/db';
import { supabase } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid'; // we need to install uuid!

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: api.getProfile,
    staleTime: 5 * 60 * 1000,
  });
}

export function useActivePlans() {
  return useQuery({
    queryKey: ['activePlans'],
    queryFn: api.getActivePlans,
    staleTime: 5 * 60 * 1000,
  });
}

export function useActiveSprintProduct(productId: string) {
  return useQuery({
    queryKey: ['activeProduct', productId],
    queryFn: () => api.getActiveSprintProduct(productId),
    staleTime: 30 * 60 * 1000,
  });
}

export function useEntitlement(entitlementKey: string) {
  return useQuery({
    queryKey: ['entitlement', entitlementKey],
    queryFn: () => api.getEntitlement(entitlementKey),
    staleTime: 5 * 60 * 1000,
  });
}

export function useTodayTasks(planId: string | undefined) {
  return useQuery({
    queryKey: ['todayTasks', planId],
    queryFn: () => api.getTodayTasks(planId!),
    enabled: !!planId,
    staleTime: 30 * 1000,
  });
}

export function useStartPlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.startDefaultFreePlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activePlans'] });
    },
  });
}

export function useSkipTaskMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ taskId, planId }: { taskId: string; planId: string }) => {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.user) throw new Error('Not logged in');
      const userId = session.session.user.id;

      const clientEventId = uuidv4();
      
      const item: SyncQueueItem = {
        id: clientEventId,
        user_id: userId,
        type: 'skip_daily_task',
        payload: { taskId },
        created_at: new Date().toISOString(),
      };

      if (navigator.onLine) {
        try {
          await api.skipDailyTask(taskId);
          return;
        } catch (e: any) {
          const isNetworkError = e instanceof TypeError && e.message.includes('Failed to fetch');
          if (!isNetworkError) throw e;
        }
      }
      
      await dbOperations.enqueue(item);
    },
    onMutate: async ({ taskId, planId }) => {
      await queryClient.cancelQueries({ queryKey: ['todayTasks', planId] });
      const previousTasks = queryClient.getQueryData(['todayTasks', planId]);
      
      queryClient.setQueryData(['todayTasks', planId], (old: any) => {
        if (!old) return old;
        return old.map((t: any) => t.id === taskId ? { ...t, status: 'skipped' } : t);
      });

      return { previousTasks };
    },
    onError: (err, newTodo, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(['todayTasks', newTodo.planId], context.previousTasks);
      }
    },
    onSettled: (data, error, variables) => {
      queryClient.invalidateQueries({ queryKey: ['todayTasks', variables.planId] });
    },
  });
}

export function useSubmitPracticeAttemptMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ payload, planId }: { 
      payload: {
        task_id: string;
        problem_id: string;
        outcome: 'solved' | 'failed' | 'timeout';
        duration_seconds: number;
        self_confidence: number;
        hint_count: number;
        editorial_viewed: boolean;
        failure_reason: string;
      }; 
      planId: string 
    }) => {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.user) throw new Error('Not logged in');
      const userId = session.session.user.id;

      const clientEventId = uuidv4();
      
      const item: SyncQueueItem = {
        id: clientEventId,
        user_id: userId,
        type: 'submit_practice_attempt',
        payload,
        created_at: new Date().toISOString(),
      };

      if (navigator.onLine) {
        try {
          await api.submitPracticeAttempt(payload, clientEventId);
          return;
        } catch (e: any) {
          const isNetworkError = e instanceof TypeError && e.message.includes('Failed to fetch');
          if (!isNetworkError) throw e;
        }
      }
      
      await dbOperations.enqueue(item);
    },
    onMutate: async ({ payload, planId }) => {
      await queryClient.cancelQueries({ queryKey: ['todayTasks', planId] });
      const previousTasks = queryClient.getQueryData(['todayTasks', planId]);
      
      queryClient.setQueryData(['todayTasks', planId], (old: any) => {
        if (!old) return old;
        return old.map((t: any) => t.id === payload.task_id && payload.outcome === 'solved' ? { ...t, status: 'completed' } : t);
      });

      return { previousTasks };
    },
    onError: (err, newTodo, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(['todayTasks', newTodo.planId], context.previousTasks);
      }
    },
    onSettled: (data, error, variables) => {
      queryClient.invalidateQueries({ queryKey: ['todayTasks', variables.planId] });
      queryClient.invalidateQueries({ queryKey: ['progressSummary'] });
    },
  });
}
