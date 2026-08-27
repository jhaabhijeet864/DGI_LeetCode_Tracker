import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
import "fake-indexeddb/auto";
import { dbOperations } from '../../src/lib/db.ts';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runExtendedTests() {
  console.log("=== Phase C0/C1 Extended Verification Gate ===");

  // 1. Sign up a test user
  const email = `test_c0_ext_${Date.now()}@example.com`;
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password: 'password123',
  });
  if (authError) throw authError;
  const userId = authData.user.id;
  console.log(`[+] Created test user A: ${email}`);

  // Create user B for cross-user tests
  const emailB = `test_c0_ext_b_${Date.now()}@example.com`;
  const { data: authDataB, error: authErrorB } = await supabase.auth.signUp({
    email: emailB,
    password: 'password123',
  });
  if (authErrorB) throw authErrorB;
  const userIdB = authDataB.user.id;
  const supabaseB = createClient(supabaseUrl, process.env.VITE_SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${authDataB.session.access_token}` } }
  });
  console.log(`[+] Created test user B: ${emailB}`);

  // Set auth header for User A
  const supabaseA = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${authData.session.access_token}` } }
  });
  
  // 2. Complete onboarding & generate default free plan for User A
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 30);
  
  await supabaseA.from('profiles').upsert({
    id: userId,
    onboarding_complete: true,
    target_type: 'Product OA',
    target_date: futureDate.toISOString(),
    daily_minutes: 60
  });

  const { error: planError } = await supabaseA.rpc('start_default_free_plan');
  if (planError) throw planError;
  console.log("[+] Initialized default free plan with tasks.");

  // Fetch tasks
  const { data: tasks } = await supabaseA.from('daily_tasks').select('*').eq('user_id', userId).order('created_at', { ascending: true });
  if (tasks.length < 3) throw new Error("Expected at least 3 tasks");

  const [task1, task2, task3] = tasks;

  console.log(`\n--- Backend Security & Logic Tests ---`);

  // Test: Hints usage -> 2-day review
  const { error: hintErr } = await supabaseA.rpc('submit_practice_attempt', {
    p_client_event_id: uuidv4(), p_task_id: task1.id, p_problem_id: task1.problem_id,
    p_outcome: 'solved', p_duration_seconds: 600, p_self_confidence: 4, p_hint_count: 1, p_editorial_viewed: false, p_failure_reason: ''
  });
  if (hintErr) throw hintErr;
  const { data: r1 } = await supabaseA.from('review_queue').select('*').eq('problem_id', task1.problem_id).order('created_at', { ascending: false }).limit(1).single();
  const d1 = Math.round((new Date(r1.due_at).getTime() - Date.now()) / 86400000);
  if (d1 !== 2) throw new Error(`Hints test: Expected 2 days, got ${d1}`);
  console.log(`[PASS] Hint usage correctly scheduled 2-day review.`);

  // Test: Editorial viewed -> 1-day review
  const { error: editErr } = await supabaseA.rpc('submit_practice_attempt', {
    p_client_event_id: uuidv4(), p_task_id: task2.id, p_problem_id: task2.problem_id,
    p_outcome: 'solved', p_duration_seconds: 1200, p_self_confidence: 5, p_hint_count: 0, p_editorial_viewed: true, p_failure_reason: ''
  });
  if (editErr) throw editErr;
  const { data: r2 } = await supabaseA.from('review_queue').select('*').eq('problem_id', task2.problem_id).order('created_at', { ascending: false }).limit(1).single();
  const d2 = Math.round((new Date(r2.due_at).getTime() - Date.now()) / 86400000);
  if (d2 !== 1) throw new Error(`Editorial test: Expected 1 day, got ${d2}`);
  console.log(`[PASS] Editorial usage correctly scheduled 1-day review.`);

  // Test: Cross-user misuse
  const { error: crossErr } = await supabaseB.rpc('submit_practice_attempt', {
    p_client_event_id: uuidv4(), p_task_id: task3.id, p_problem_id: task3.problem_id,
    p_outcome: 'solved', p_duration_seconds: 300, p_self_confidence: 5, p_hint_count: 0, p_editorial_viewed: false, p_failure_reason: ''
  });
  if (!crossErr || !crossErr.message.includes('not authorized')) throw new Error("Cross-user attempt succeeded incorrectly!");
  console.log(`[PASS] Cross-user update denial verified.`);

  // Test: Task/problem mismatch
  const { error: mismatchErr } = await supabaseA.rpc('submit_practice_attempt', {
    p_client_event_id: uuidv4(), p_task_id: task3.id, p_problem_id: task1.problem_id, // MISMATCH
    p_outcome: 'solved', p_duration_seconds: 300, p_self_confidence: 5, p_hint_count: 0, p_editorial_viewed: false, p_failure_reason: ''
  });
  if (!mismatchErr || !mismatchErr.message.includes('does not match')) throw new Error("Task/Problem mismatch succeeded incorrectly!");
  console.log(`[PASS] Task/Problem ID mismatch denial verified.`);

  // Test: Legacy exclusion / historical
  // Historical solved outcomes are accepted and treated as completed task.
  const { error: histErr } = await supabaseA.rpc('submit_practice_attempt', {
    p_client_event_id: uuidv4(), p_task_id: task3.id, p_problem_id: task3.problem_id,
    p_outcome: 'historical_solved', p_duration_seconds: 0, p_self_confidence: 5, p_hint_count: 0, p_editorial_viewed: false, p_failure_reason: ''
  });
  if (histErr) throw histErr;
  console.log(`[PASS] Legacy 'historical_solved' outcome accepted gracefully.`);

  console.log(`\n--- Frontend Practice Flow & Offline Persistence ---`);
  
  const qId1 = uuidv4();
  await dbOperations.enqueue({
    id: qId1,
    user_id: userId,
    type: 'skip_daily_task',
    payload: { taskId: task3.id }, // task3 is already completed, but we just enqueue
    created_at: new Date().toISOString()
  });
  const items = await dbOperations.getAllQueueItems(userId);
  if (items.length !== 1 || items[0].id !== qId1) throw new Error("Queue enqueue failed");
  console.log(`[PASS] Offline persistence: Event successfully enqueued to IndexedDB.`);

  await dbOperations.moveToDeadLetter(items[0], 'Network disconnected');
  const dItems = await dbOperations.getAllQueueItems(userId);
  if (dItems.length !== 0) throw new Error("Dead letter move failed: still in sync queue");
  console.log(`[PASS] Dead-letter handling: Failed sync gracefully moved to DLQ.`);

  console.log("\n=== All Phase C0/C1 Tests Passed! ===");
}

runExtendedTests().catch(console.error);
