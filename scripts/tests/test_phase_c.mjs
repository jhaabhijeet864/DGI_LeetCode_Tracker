import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runTest() {
  console.log("=== Phase C0 Verification Gate ===");

  // 1. Sign up a test user
  const email = `test_c0_${Date.now()}@example.com`;
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password: 'password123',
  });

  if (authError) throw authError;
  console.log(`[+] Created test user: ${email}`);

  // Need to log in immediately? signUp with autoConfirm does it.
  const userId = authData.user.id;

  // 2. Complete onboarding & generate default free plan
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 30);
  
  const { error: profileError } = await supabase.from('profiles').upsert({
    id: userId,
    onboarding_complete: true,
    target_type: 'Product OA',
    target_date: futureDate.toISOString(),
    daily_minutes: 60
  });
  if (profileError) throw profileError;

  const { data: planData, error: planError } = await supabase.rpc('start_default_free_plan');
  if (planError) throw planError;
  console.log("[+] Initialized default free plan with tasks.");

  // Fetch tasks
  const { data: tasks, error: tasksError } = await supabase.from('daily_tasks').select('*').eq('user_id', userId);
  if (tasksError) throw tasksError;

  if (tasks.length < 3) throw new Error("Expected at least 3 tasks from default free plan");

  const task1 = tasks[0];
  const task2 = tasks[1];
  const task3 = tasks[2];

  console.log(`\nTesting submit_practice_attempt...`);
  
  // Test 1: Independent solve -> completed, 7-day review
  const clientEventId1 = uuidv4();
  const { data: res1, error: err1 } = await supabase.rpc('submit_practice_attempt', {
    p_client_event_id: clientEventId1,
    p_task_id: task1.id,
    p_problem_id: task1.problem_id,
    p_outcome: 'solved',
    p_duration_seconds: 600,
    p_self_confidence: 5,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_failure_reason: ''
  });

  if (err1) throw err1;
  console.log(`[PASS] Independent solve: task completed. Response:`, res1);

  // Verify task status
  const { data: t1Check } = await supabase.from('daily_tasks').select('status').eq('id', task1.id).single();
  if (t1Check.status !== 'completed') throw new Error("Task 1 not marked completed");

  // Verify review queue (should be ~7 days from now)
  const { data: r1Check } = await supabase.from('review_queue').select('*').eq('problem_id', task1.problem_id).order('created_at', { ascending: false }).limit(1).single();
  const daysDiff1 = Math.round((new Date(r1Check.due_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysDiff1 !== 7) throw new Error(`Expected 7 day review, got ${daysDiff1}`);
  console.log(`[PASS] Review queued for 7 days.`);

  // Test 2: Low-confidence independent solve -> 3-day review
  const clientEventId2 = uuidv4();
  const { data: res2, error: err2 } = await supabase.rpc('submit_practice_attempt', {
    p_client_event_id: clientEventId2,
    p_task_id: task2.id,
    p_problem_id: task2.problem_id,
    p_outcome: 'solved',
    p_duration_seconds: 1200,
    p_self_confidence: 2, // low confidence
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_failure_reason: ''
  });
  if (err2) throw err2;
  const { data: r2Check } = await supabase.from('review_queue').select('*').eq('problem_id', task2.problem_id).order('created_at', { ascending: false }).limit(1).single();
  const daysDiff2 = Math.round((new Date(r2Check.due_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysDiff2 !== 3) throw new Error(`Expected 3 day review, got ${daysDiff2}`);
  console.log(`[PASS] Low-confidence solve queued for 3 days.`);

  // Test 3: Failed attempt -> task remains pending
  const clientEventId3 = uuidv4();
  const { data: res3, error: err3 } = await supabase.rpc('submit_practice_attempt', {
    p_client_event_id: clientEventId3,
    p_task_id: task3.id,
    p_problem_id: task3.problem_id,
    p_outcome: 'failed',
    p_duration_seconds: 300,
    p_self_confidence: 1,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_failure_reason: 'too hard'
  });
  if (err3) throw err3;

  const { data: t3Check } = await supabase.from('daily_tasks').select('status').eq('id', task3.id).single();
  if (t3Check.status !== 'pending') throw new Error("Task 3 should remain pending");
  console.log(`[PASS] Failed attempt correctly left task as 'pending'.`);

  // Test 4: Idempotency (Duplicate clientEventId1)
  const { data: res4, error: err4 } = await supabase.rpc('submit_practice_attempt', {
    p_client_event_id: clientEventId1, // DUPLICATE
    p_task_id: task1.id,
    p_problem_id: task1.problem_id,
    p_outcome: 'solved',
    p_duration_seconds: 600,
    p_self_confidence: 5,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_failure_reason: ''
  });
  if (err4) throw err4;
  if (res4.created !== false) throw new Error("Idempotent call should return created: false");
  console.log(`[PASS] Idempotency successfully caught duplicate event ID.`);

  // Test 5: skip_daily_task
  console.log(`\nTesting skip_daily_task...`);
  const { data: res5, error: err5 } = await supabase.rpc('skip_daily_task', {
    p_task_id: task3.id
  });
  if (err5) throw err5;
  const { data: t3SkipCheck } = await supabase.from('daily_tasks').select('status').eq('id', task3.id).single();
  if (t3SkipCheck.status !== 'skipped') throw new Error("Task 3 should be skipped");
  console.log(`[PASS] Task skipped successfully.`);

  console.log("\n=== All Phase C0 Tests Passed! ===");
}

runTest().catch(console.error);
