import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://127.0.0.1:54331';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SUPABASE_SERVICE_ROLE = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const clientA = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const clientB = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE);

async function runTests() {
  console.log('--- Starting Database Boundary & Idempotency Tests ---');
  
  // Setup Users
  const { data: userARes, error: errA } = await adminClient.auth.admin.createUser({ email: `usera_${Date.now()}@test.com`, password: 'password123', email_confirm: true });
  if (errA) throw new Error(errA.message);
  const { data: userBRes, error: errB } = await adminClient.auth.admin.createUser({ email: `userb_${Date.now()}@test.com`, password: 'password123', email_confirm: true });
  if (errB) throw new Error(errB.message);
  
  const userA = userARes;
  const userB = userBRes;
  await clientA.auth.signInWithPassword({ email: userA.user.email, password: 'password123' });
  await clientB.auth.signInWithPassword({ email: userB.user.email, password: 'password123' });
  console.log(`[Setup] Created User A & User B successfully.`);

  // Create base problems
  const { data: prob } = await adminClient.from('problems').insert({ title: 'Test Problem', slug: `test-prob-${Date.now()}` }).select().single();
  await adminClient.from('problems').insert({ title: 'Test Problem 2', slug: `test-prob2-${Date.now()}` });
  await adminClient.from('problems').insert({ title: 'Test Problem 3', slug: `test-prob3-${Date.now()}` });
  
  // Create a plan for User A
  const { data: planA, error: planErr } = await adminClient.from('user_plans').insert({
    user_id: userA.user.id,
    target_date: new Date(Date.now() + 86400000).toISOString(),
    status: 'active'
  }).select().single();
  if (planErr) throw new Error(planErr.message);

  // Create a daily task for User A
  const { data: taskA, error: taskErr } = await adminClient.from('daily_tasks').insert({
    user_id: userA.user.id,
    user_plan_id: planA.id,
    problem_id: prob.id,
    scheduled_for: new Date().toISOString().split('T')[0],
    task_type: 'learn'
  }).select().single();
  if (taskErr) throw new Error(taskErr.message);

  // Test 1: Cross-user deletion (or ANY direct deletion)
  console.log('\n[Test 1] User B attempts to DELETE User A task');
  const { error: delErr } = await clientB.from('daily_tasks').delete().eq('id', taskA.id);
  console.log(`=> Expected Denied (Insufficient Privilege). Result: ${delErr?.code === '42501' ? 'DENIED (42501)' : `ALLOWED OR OTHER ERROR: ${delErr?.message}`}`);
  const { data: verifyTask } = await adminClient.from('daily_tasks').select().eq('id', taskA.id).single();
  if (!verifyTask) console.log('FAILURE: Task was deleted!');

  // Test 2: Entitlement escalation
  console.log('\n[Test 2] User A attempts to INSERT premium entitlement');
  const { error: entErr } = await clientA.from('entitlements').insert({ user_id: userA.user.id, entitlement_key: 'pro' });
  console.log(`=> Expected Denied (No client INSERT policy). Result: ${entErr ? 'DENIED' : 'ALLOWED'}`);

  // Test 3: Duplicate task constraint
  console.log('\n[Test 3] Admin attempts to INSERT duplicate task for same problem/day/plan/type');
  const { error: dupErr } = await adminClient.from('daily_tasks').insert({
    user_id: userA.user.id,
    user_plan_id: planA.id,
    problem_id: prob.id,
    scheduled_for: new Date().toISOString().split('T')[0],
    task_type: 'learn'
  });
  console.log(`=> Expected Violation. Result: ${dupErr?.code === '23505' ? 'UNIQUE CONSTRAINT VIOLATION' : `ALLOWED (${dupErr?.message})`}`);

  // Test 4: Invalid enum values
  console.log('\n[Test 4] Admin attempts to INSERT invalid enum value for task_type');
  const { error: enumErr } = await adminClient.from('daily_tasks').insert({
    user_id: userA.user.id,
    user_plan_id: planA.id,
    problem_id: prob.id,
    scheduled_for: new Date().toISOString().split('T')[0],
    task_type: 'invalid_type'
  });
  console.log(`=> Expected Violation. Result: ${enumErr?.code === '22P02' ? 'INVALID ENUM' : 'ALLOWED'}`);

  // Test 5: Negative duration/confidence bounds
  console.log('\n[Test 5] User A uses RPC to record attempt with negative duration');
  const { error: negErr } = await clientA.rpc('record_problem_attempt', { 
    p_client_event_id: '123e4567-e89b-12d3-a456-426614174000',
    p_problem_id: prob.id,
    p_daily_task_id: taskA.id,
    p_duration_seconds: -10,
    p_outcome: 'solved',
    p_self_confidence: 6,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual',
    p_occurred_at: new Date().toISOString()
  });
  console.log(`=> Expected RPC Exception. Result: ${negErr ? `EXCEPTION THROWN (${negErr.message})` : 'SUCCESS'}`);

  // Test 6: Idempotency keys (Duplicate attempts)
  console.log('\n[Test 6] User A uses RPC to record attempt, then retries with same client_event_id');
  const clientEventId = '999e4567-e89b-12d3-a456-426614174000';
  const { data: firstAttempt } = await clientA.rpc('record_problem_attempt', { 
    p_client_event_id: clientEventId,
    p_problem_id: prob.id,
    p_daily_task_id: taskA.id,
    p_duration_seconds: 300,
    p_outcome: 'solved',
    p_self_confidence: 4,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual',
    p_occurred_at: new Date().toISOString()
  });
  console.log(`=> First Attempt Created: ${firstAttempt?.created}`);
  const { data: retryAttempt, error: retryErr } = await clientA.rpc('record_problem_attempt', { 
    p_client_event_id: clientEventId,
    p_problem_id: prob.id,
    p_daily_task_id: taskA.id,
    p_duration_seconds: 300,
    p_outcome: 'solved',
    p_self_confidence: 4,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual',
    p_occurred_at: new Date().toISOString()
  });
  if (retryErr) {
      console.log(`=> Retry Error: ${retryErr.message}`);
  } else {
      console.log(`=> Expected existing attempt, created=false. Result: ${retryAttempt?.created === false ? 'SUCCESS (Idempotent)' : 'FAILED (Created Duplicate)'}`);
      if (retryAttempt?.attempt_id !== firstAttempt?.attempt_id) console.log(`FAILURE: Returned a different attempt ID!`);
  }

  // Test 7: start_default_free_plan generation
  console.log('\n[Test 7] User B runs start_default_free_plan()');
  const { data: newPlanId, error: planStartErr } = await clientB.rpc('start_default_free_plan');
  if (planStartErr) {
    console.log(`=> Failed: ${planStartErr.message}`);
  } else {
    console.log(`=> Plan Created: ${newPlanId}`);
    const { data: newTasks } = await adminClient.from('daily_tasks').select().eq('user_plan_id', newPlanId);
    console.log(`=> Tasks Generated: ${newTasks.length}`);
  }

  console.log('\n--- Tests Complete ---');
}

runTests().catch(console.error);
