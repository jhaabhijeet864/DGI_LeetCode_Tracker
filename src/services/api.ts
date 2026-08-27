import { supabase } from '../lib/supabase';
import { Database } from '../lib/database.types';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];
type PlanRow = Database['public']['Tables']['user_plans']['Row'];
type TaskRow = Database['public']['Tables']['daily_tasks']['Row'] & {
  problem?: Database['public']['Tables']['problems']['Row'] | null;
};

export const api = {
  async getProfile(): Promise<ProfileRow | null> {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.session.user.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }
    return data;
  },

  async updateProfile(updates: ProfileUpdate): Promise<void> {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', session.session.user.id);

    if (error) throw error;
  },

  async getActivePlans(): Promise<PlanRow[]> {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) return [];

    const { data, error } = await supabase
      .from('user_plans')
      .select('*')
      .eq('user_id', session.session.user.id)
      .eq('status', 'active');

    if (error) throw error;
    return data || [];
  },

  async getActiveSprintProduct(productId: string): Promise<any> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .eq('active', true)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  async getEntitlement(entitlementKey: string): Promise<any | null> {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) return null;

    const { data, error } = await supabase
      .from('entitlements')
      .select('*')
      .eq('user_id', session.session.user.id)
      .eq('entitlement_key', entitlementKey)
      .order('ends_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  async startDefaultFreePlan(): Promise<string> {
    const { data, error } = await supabase.rpc('start_default_free_plan');
    if (error) throw error;
    return data;
  },

  async getTodayTasks(planId: string): Promise<TaskRow[]> {
    // We assume timezone calculation sets today relative to user, but for frontend 
    // simply fetching tasks scheduled for current date.
    // The backend `start_default_free_plan` generated them for `v_today_date`.
    // We fetch all tasks for the plan (if limited to today)
    const { data, error } = await supabase
      .from('daily_tasks')
      .select(`
        *,
        problem:problems(*)
      `)
      .eq('user_plan_id', planId)
      // If we want STRICTLY today, we would add eq('scheduled_for', todayStr)
      // But for mvp, active plan daily_tasks are fine to fetch all and filter or just fetch all
      .order('task_type', { ascending: true }); 

    if (error) throw error;
    return (data as any) || []; // Cast required due to join typing complexity in auto-gen types
  },

  async skipDailyTask(taskId: string): Promise<void> {
    const { error } = await supabase.rpc('skip_daily_task', {
      p_task_id: taskId
    });
    
    if (error) throw error;
  },

  async submitPracticeAttempt(payload: {
    task_id: string;
    problem_id: string;
    outcome: 'solved' | 'failed' | 'timeout';
    duration_seconds: number;
    self_confidence: number;
    hint_count: number;
    editorial_viewed: boolean;
    failure_reason: string;
  }, clientEventId: string): Promise<any> {
    const { data, error } = await supabase.rpc('submit_practice_attempt', {
      p_client_event_id: clientEventId,
      p_task_id: payload.task_id,
      p_problem_id: payload.problem_id,
      p_outcome: payload.outcome,
      p_duration_seconds: payload.duration_seconds,
      p_self_confidence: payload.self_confidence,
      p_hint_count: payload.hint_count,
      p_editorial_viewed: payload.editorial_viewed,
      p_failure_reason: payload.failure_reason,
    });

    if (error) throw error;
    return data;
  },

  async getPracticeProgressSummary(): Promise<{
    distinct_independent_solves: number;
    assisted_solves: number;
    average_active_duration_seconds: number | null;
    consistency_days_in_last_7: number;
    pending_today: number;
  }> {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) throw new Error('Not logged in');
    
    // For MVP, we do client-side bounded query aggregating user's own rows
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const [attemptsResp, tasksResp] = await Promise.all([
      supabase
        .from('user_problem_attempts')
        .select('*')
        .gte('started_at', thirtyDaysAgo.toISOString())
        .neq('source', 'legacy_import'),
      supabase
        .from('daily_tasks')
        .select('*')
        .eq('status', 'pending')
        .eq('scheduled_for', new Date().toISOString().split('T')[0])
    ]);

    if (attemptsResp.error) throw attemptsResp.error;
    if (tasksResp.error) throw tasksResp.error;

    const attempts = attemptsResp.data || [];
    const pendingTasks = tasksResp.data || [];

    const independentSolves = new Set<string>();
    const assistedSolves = new Set<string>();
    let totalSuccessfulDuration = 0;
    let successfulCount = 0;
    
    const daysWithAttempts = new Set<string>();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    attempts.forEach((attempt: any) => {
      // Consistency
      if (new Date(attempt.started_at) >= sevenDaysAgo) {
        daysWithAttempts.add(attempt.started_at.split('T')[0]);
      }

      // Solves & Duration
      if (attempt.outcome === 'solved') {
        const isAssisted = attempt.hint_count > 0 || attempt.editorial_viewed;
        if (isAssisted) {
          assistedSolves.add(attempt.problem_id);
        } else {
          independentSolves.add(attempt.problem_id);
        }

        if (attempt.duration_seconds > 0) {
          totalSuccessfulDuration += attempt.duration_seconds;
          successfulCount++;
        }
      }
    });

    return {
      distinct_independent_solves: independentSolves.size,
      assisted_solves: assistedSolves.size,
      average_active_duration_seconds: successfulCount > 0 ? Math.floor(totalSuccessfulDuration / successfulCount) : null,
      consistency_days_in_last_7: daysWithAttempts.size,
      pending_today: pendingTasks.length
    };
  }
};
