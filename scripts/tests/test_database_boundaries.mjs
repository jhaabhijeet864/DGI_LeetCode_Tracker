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

  // Insert complete profiles for User A and User B
  const targetDate = new Date(Date.now() + 30 * 86400000).toISOString();
  await adminClient.from('profiles').insert([
    { id: userA.user.id, display_name: 'User A', target_type: 'Campus', target_date: targetDate, daily_minutes: 60, timezone: 'Asia/Kolkata', onboarding_complete: true },
    { id: userB.user.id, display_name: 'User B', target_type: 'Product OA', target_date: targetDate, daily_minutes: 90, timezone: 'Asia/Kolkata', onboarding_complete: true }
  ]);

  await clientA.auth.signInWithPassword({ email: userA.user.email, password: 'password123' });
  await clientB.auth.signInWithPassword({ email: userB.user.email, password: 'password123' });
  console.log(`[Setup] Created and logged in User A & User B with complete profiles.`);

  // Create base curated problems
  const { data: prob1 } = await adminClient.from('problems').insert({ title: 'A_Problem 1', slug: `prob1-${Date.now()}` }).select().single();
  const { data: prob2 } = await adminClient.from('problems').insert({ title: 'B_Problem 2', slug: `prob2-${Date.now()}` }).select().single();
  const { data: prob3 } = await adminClient.from('problems').insert({ title: 'C_Problem 3', slug: `prob3-${Date.now()}` }).select().single();

  // Test 01: Cross-user deletion denial
  const { error: delErr } = await clientB.from('daily_tasks').delete().eq('user_id', userA.user.id);
  console.log(`Test 01 (Cross-user deletion denial): ${delErr?.code === '42501' ? 'PASS' : 'FAIL'} - Result: ${delErr?.code === '42501' ? 'DENIED (42501)' : delErr?.message}`);

  // Test 02: Client insertion denial (entitlements)
  const { error: entErr } = await clientA.from('entitlements').insert({ user_id: userA.user.id, entitlement_key: 'pro' });
  console.log(`Test 02 (Client entitlement insert denial): ${entErr?.code === '42501' ? 'PASS' : 'FAIL'} - Result: ${entErr?.code === '42501' ? 'DENIED (42501)' : entErr?.message}`);

  // Create active plan for User A using start_default_free_plan
  const { data: planAId, error: planAErr } = await clientA.rpc('start_default_free_plan');
  if (planAErr) throw new Error(`Setup plan error: ${planAErr.message}`);

  const { data: taskA } = await adminClient.from('daily_tasks').select().eq('user_plan_id', planAId).eq('task_type', 'learn').single();

  // Test 03: Duplicate task constraint violation
  const { error: dupErr } = await adminClient.from('daily_tasks').insert({
    user_id: userA.user.id,
    user_plan_id: planAId,
    problem_id: prob1.id,
    scheduled_for: taskA.scheduled_for,
    task_type: 'learn'
  });
  console.log(`Test 03 (Duplicate task constraint): ${dupErr?.code === '23505' ? 'PASS' : 'FAIL'} - Result: ${dupErr?.code === '23505' ? 'UNIQUE CONSTRAINT VIOLATION (23505)' : dupErr?.message}`);

  // Test 04: Invalid enum value rejection
  const { error: enumErr } = await adminClient.from('daily_tasks').insert({
    user_id: userA.user.id,
    user_plan_id: planAId,
    problem_id: prob1.id,
    scheduled_for: taskA.scheduled_for,
    task_type: 'invalid_type'
  });
  console.log(`Test 04 (Invalid enum rejection): ${enumErr?.code === '22P02' ? 'PASS' : 'FAIL'} - Result: ${enumErr?.code === '22P02' ? 'INVALID ENUM (22P02)' : enumErr?.message}`);

  // Test 05: Negative duration / invalid confidence rejection
  const { error: negErr } = await clientA.rpc('record_problem_attempt', { 
    p_client_event_id: '123e4567-e89b-12d3-a456-426614174000',
    p_problem_id: prob1.id,
    p_daily_task_id: taskA.id,
    p_duration_seconds: -10,
    p_outcome: 'solved',
    p_self_confidence: 6,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual',
    p_occurred_at: new Date().toISOString()
  });
  console.log(`Test 05 (Invalid attempt bounds rejection): ${negErr ? 'PASS' : 'FAIL'} - Result: ${negErr ? `EXCEPTION THROWN (${negErr.message})` : 'ALLOWED'}`);

  // Test 06: Idempotency keys (Duplicate attempts)
  const clientEventId = '999e4567-e89b-12d3-a456-426614174000';
  await clientA.rpc('record_problem_attempt', { 
    p_client_event_id: clientEventId,
    p_problem_id: prob1.id,
    p_daily_task_id: taskA.id,
    p_duration_seconds: 300,
    p_outcome: 'solved',
    p_self_confidence: 4,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual',
    p_occurred_at: new Date().toISOString()
  });
  const { data: retryAttempt } = await clientA.rpc('record_problem_attempt', { 
    p_client_event_id: clientEventId,
    p_problem_id: prob1.id,
    p_daily_task_id: taskA.id,
    p_duration_seconds: 300,
    p_outcome: 'solved',
    p_self_confidence: 4,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual',
    p_occurred_at: new Date().toISOString()
  });
  console.log(`Test 06 (Attempt idempotency): ${retryAttempt?.created === false ? 'PASS' : 'FAIL'} - Result: ${retryAttempt?.created === false ? 'IDEMPOTENT (created=false)' : 'DUPLICATE CREATED'}`);

  // Test 07: start_default_free_plan onboarding incomplete rejection
  const { data: userCRes } = await adminClient.auth.admin.createUser({ email: `userc_${Date.now()}@test.com`, password: 'password123', email_confirm: true });
  const clientC = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  await clientC.auth.signInWithPassword({ email: userCRes.user.email, password: 'password123' });
  const { error: incompErr } = await clientC.rpc('start_default_free_plan');
  console.log(`Test 07 (Incomplete onboarding plan rejection): ${incompErr ? 'PASS' : 'FAIL'} - Result: ${incompErr ? `REJECTED (${incompErr.message})` : 'ALLOWED'}`);

  // Test 08: start_default_free_plan successful execution with curated starter set
  const { data: planBId } = await clientB.rpc('start_default_free_plan');
  const { data: tasksB } = await adminClient.from('daily_tasks').select('task_type').eq('user_plan_id', planBId);
  const taskTypesB = tasksB.map(t => t.task_type).sort();
  const expectedTypes = ['learn', 'revise', 'test'];
  const matchesCurated = JSON.stringify(taskTypesB) === JSON.stringify(expectedTypes);
  console.log(`Test 08 (Curated starter set task generation): ${matchesCurated ? 'PASS' : 'FAIL'} - Result: ${taskTypesB.join(', ')}`);

  // Test 09: Cross-user read & update denial on daily_tasks
  const { data: readB } = await clientB.from('daily_tasks').select().eq('user_id', userA.user.id);
  const { error: updErr } = await clientB.from('daily_tasks').update({ status: 'completed' }).eq('id', taskA.id);
  console.log(`Test 09 (Cross-user read/update denial): ${readB?.length === 0 && updErr?.code === '42501' ? 'PASS' : 'FAIL'} - Result: Read ${readB?.length} rows, Update: ${updErr?.code}`);

  // Test 10: Direct insert ownership injection denial
  const { error: injErr } = await clientB.from('daily_tasks').insert({ user_id: userA.user.id, user_plan_id: planAId, problem_id: prob1.id, scheduled_for: new Date().toISOString(), task_type: 'learn' });
  console.log(`Test 10 (Direct insert ownership injection denial): ${injErr?.code === '42501' ? 'PASS' : 'FAIL'} - Result: ${injErr?.code === '42501' ? 'DENIED (42501)' : injErr?.message}`);

  // Test 11: Cross-user RPC misuse rejection for complete_daily_task
  const { error: rpcCompErr } = await clientB.rpc('complete_daily_task', { p_task_id: taskA.id, p_status: 'completed' });
  console.log(`Test 11 (Cross-user complete_daily_task RPC misuse): ${rpcCompErr ? 'PASS' : 'FAIL'} - Result: ${rpcCompErr ? `REJECTED (${rpcCompErr.message})` : 'ALLOWED'}`);

  // Test 12: Cross-user RPC misuse rejection for record_problem_attempt
  const { error: rpcAttErr } = await clientB.rpc('record_problem_attempt', {
    p_client_event_id: '333e4567-e89b-12d3-a456-426614174000',
    p_problem_id: prob1.id,
    p_daily_task_id: taskA.id,
    p_duration_seconds: 100,
    p_outcome: 'solved',
    p_self_confidence: 4,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual'
  });
  console.log(`Test 12 (Cross-user record_problem_attempt task misuse): ${rpcAttErr ? 'PASS' : 'FAIL'} - Result: ${rpcAttErr ? `REJECTED (${rpcAttErr.message})` : 'ALLOWED'}`);

  // Test 13: Problem ID mismatch rejection in record_problem_attempt
  const { error: mismatchErr } = await clientA.rpc('record_problem_attempt', {
    p_client_event_id: '777e4567-e89b-12d3-a456-426614174000',
    p_problem_id: prob2.id, // Mismatched! taskA is prob1
    p_daily_task_id: taskA.id,
    p_duration_seconds: 100,
    p_outcome: 'solved',
    p_self_confidence: 4,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual'
  });
  console.log(`Test 13 (Task problem_id mismatch rejection): ${mismatchErr ? 'PASS' : 'FAIL'} - Result: ${mismatchErr ? `REJECTED (${mismatchErr.message})` : 'ALLOWED'}`);

  // Test 14: Non-existent problem ID FK violation
  const { error: probNotFound } = await clientA.rpc('record_problem_attempt', {
    p_client_event_id: '444e4567-e89b-12d3-a456-426614174000',
    p_problem_id: '00000000-0000-0000-0000-000000000000',
    p_daily_task_id: null,
    p_duration_seconds: 100,
    p_outcome: 'solved',
    p_self_confidence: 4,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'manual'
  });
  console.log(`Test 14 (Nonexistent problem FK violation): ${probNotFound?.code === '23503' ? 'PASS' : 'FAIL'} - Result: ${probNotFound?.code === '23503' ? 'FK VIOLATION (23503)' : probNotFound?.message}`);

  // Test 15: Client insertion denial on catalog (problems)
  const { error: catErr } = await clientA.from('problems').insert({ title: 'Hacked', slug: 'hacked' });
  console.log(`Test 15 (Catalog insert denial): ${catErr?.code === '42501' ? 'PASS' : 'FAIL'} - Result: ${catErr?.code === '42501' ? 'DENIED (42501)' : catErr?.message}`);

  // Test 16: Cross-user read denial on review_queue
  const { data: revReadB } = await clientB.from('review_queue').select().eq('user_id', userA.user.id);
  console.log(`Test 16 (Review queue isolation): ${revReadB?.length === 0 ? 'PASS' : 'FAIL'} - Result: Read ${revReadB?.length} rows`);

  // Test 17: Order and subscription update denial
  const { error: ordErr } = await clientA.from('orders').update({ status: 'paid' }).eq('user_id', userA.user.id);
  console.log(`Test 17 (Order update denial): ${ordErr?.code === '42501' ? 'PASS' : 'FAIL'} - Result: ${ordErr?.code === '42501' ? 'DENIED (42501)' : ordErr?.message}`);

  // Test 18: Webhook event idempotency constraint violation
  await adminClient.from('payment_webhook_events').insert({ gateway: 'razorpay', gateway_event_id: 'evt_100', event_type: 'paid', payload: {} });
  const { error: webhErr } = await adminClient.from('payment_webhook_events').insert({ gateway: 'razorpay', gateway_event_id: 'evt_100', event_type: 'paid', payload: {} });
  console.log(`Test 18 (Webhook idempotency constraint): ${webhErr?.code === '23505' ? 'PASS' : 'FAIL'} - Result: ${webhErr?.code === '23505' ? 'UNIQUE CONSTRAINT VIOLATION (23505)' : webhErr?.message}`);

  // Test 19: Expired entitlement evaluation
  await adminClient.from('entitlements').insert({ user_id: userA.user.id, entitlement_key: 'pro', starts_at: new Date(Date.now() - 86400000).toISOString(), ends_at: new Date(Date.now() - 1000).toISOString() });
  const { data: hasEnt } = await clientA.rpc('has_active_entitlement', { required_key: 'pro' });
  console.log(`Test 19 (Expired entitlement evaluation): ${hasEnt === false ? 'PASS' : 'FAIL'} - Result: ${hasEnt}`);

  // Test 20: Idempotent default-plan creation
  const { data: retryPlanAId } = await clientA.rpc('start_default_free_plan');
  console.log(`Test 20 (Idempotent plan creation): ${retryPlanAId === planAId ? 'PASS' : 'FAIL'} - Result: ${retryPlanAId === planAId ? 'SAME PLAN ID' : 'DIFFERENT PLAN ID'}`);

  // Test 21: Parallel / Concurrent start_default_free_plan execution safety
  const { data: userDRes } = await adminClient.auth.admin.createUser({ email: `userd_${Date.now()}@test.com`, password: 'password123', email_confirm: true });
  await adminClient.from('profiles').insert({ id: userDRes.user.id, display_name: 'User D', target_type: 'Campus', target_date: targetDate, daily_minutes: 60, timezone: 'Asia/Kolkata', onboarding_complete: true });
  const clientD = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  await clientD.auth.signInWithPassword({ email: userDRes.user.email, password: 'password123' });

  const concurrentResults = await Promise.all([
    clientD.rpc('start_default_free_plan'),
    clientD.rpc('start_default_free_plan'),
    clientD.rpc('start_default_free_plan'),
    clientD.rpc('start_default_free_plan'),
    clientD.rpc('start_default_free_plan')
  ]);
  const planIdsD = concurrentResults.map(r => r.data);
  const allIdentical = planIdsD.every(id => id === planIdsD[0]);
  const { data: activePlansD } = await adminClient.from('user_plans').select().eq('user_id', userDRes.user.id).eq('status', 'active');
  console.log(`Test 21 (Parallel start_default_free_plan safety): ${allIdentical && activePlansD.length === 1 ? 'PASS' : 'FAIL'} - Result: ${activePlansD.length} active plan(s), Identical IDs: ${allIdentical}`);

  // Test 22: Profile onboarding state update permission
  const { error: profUpd } = await clientA.from('profiles').update({ onboarding_complete: true }).eq('id', userA.user.id);
  console.log(`Test 22 (Profile update permission): ${!profUpd ? 'PASS' : 'FAIL'} - Result: ${!profUpd ? 'SUCCESS' : profUpd.message}`);

  // Test 23: Asia/Kolkata timezone task date calculation & boundary
  const { data: taskAIST } = await adminClient.from('daily_tasks').select('scheduled_for').eq('user_plan_id', planAId).first?.() || await adminClient.from('daily_tasks').select('scheduled_for').eq('user_plan_id', planAId).limit(1).single();
  const expectedISTDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  console.log(`Test 23 (Asia/Kolkata task date calculation): ${taskAIST.scheduled_for === expectedISTDate ? 'PASS' : 'FAIL'} - Result: ${taskAIST.scheduled_for} (Expected: ${expectedISTDate})`);

  // Test 24: Legacy-import outcome source enum validation
  const { data: legAtt, error: legErr } = await clientA.rpc('record_problem_attempt', { 
    p_client_event_id: '555e4567-e89b-12d3-a456-426614174000',
    p_problem_id: prob1.id,
    p_daily_task_id: null,
    p_duration_seconds: 0,
    p_outcome: 'historical_solved',
    p_self_confidence: 3,
    p_hint_count: 0,
    p_editorial_viewed: false,
    p_source: 'legacy_import',
    p_occurred_at: new Date().toISOString()
  });
  console.log(`Test 24 (Legacy import enum validation): ${!legErr ? 'PASS' : 'FAIL'} - Result: ${!legErr ? 'SUCCESS' : legErr.message}`);

  // Test 25: Terminal status transition enforcement in complete_daily_task
  // First, complete taskA
  const { data: compRes, error: compErr } = await clientA.rpc('complete_daily_task', { p_task_id: taskA.id, p_status: 'completed' });
  // Second, attempt to complete taskA again (should fail because status is no longer 'pending')
  const { error: reCompErr } = await clientA.rpc('complete_daily_task', { p_task_id: taskA.id, p_status: 'completed' });
  console.log(`Test 25 (Terminal transition enforcement): ${compRes && reCompErr ? 'PASS' : 'FAIL'} - Result: Initial: ${compRes}, Re-complete: ${reCompErr ? `REJECTED (${reCompErr.message})` : 'ALLOWED'}`);

  console.log('\n--- Tests Complete ---');
}

runTests().catch(console.error);
