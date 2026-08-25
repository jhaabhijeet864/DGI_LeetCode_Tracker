import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://127.0.0.1:54331';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SUPABASE_SERVICE_ROLE = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const clientA = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const clientB = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE);

async function runTests() {
  console.log('--- Starting Authenticated Client RLS Tests ---');
  
  // 1. Create Users
  const { data: userA, error: errA } = await clientA.auth.signUp({ email: `usera_${Date.now()}@test.com`, password: 'password123' });
  if (errA) throw new Error(errA.message);
  
  const { data: userB, error: errB } = await clientB.auth.signUp({ email: `userb_${Date.now()}@test.com`, password: 'password123' });
  if (errB) throw new Error(errB.message);

  console.log(`[Setup] Created User A & User B successfully.`);

  // Test 1: Premium Catalog Write Denial
  console.log('\n[Test 1] User A attempts to INSERT a problem into catalog');
  const { error: probErr } = await clientA.from('problems').insert({ title: 'Hack', slug: 'hack' });
  console.log(`=> Expected Denied (RLS policy violation). Result: ${probErr ? 'DENIED' : 'ALLOWED'}`);
  
  // Create a problem using service role (bypass RLS) for later tests
  const { data: prob } = await adminClient.from('problems').insert({ title: 'Two Sum', slug: `two-sum-${Date.now()}` }).select().single();
  
  // Create a plan for User A using admin
  const { data: planA } = await adminClient.from('user_plans').insert({
    user_id: userA.user.id,
    target_date: new Date(Date.now() + 86400000).toISOString(),
    status: 'active'
  }).select().single();

  // Create a daily task for User A using admin (simulating backend Edge Function)
  const { data: taskA } = await adminClient.from('daily_tasks').insert({
    user_id: userA.user.id,
    user_plan_id: planA.id,
    problem_id: prob.id,
    scheduled_for: new Date().toISOString().split('T')[0],
    task_type: 'learn'
  }).select().single();

  // Test 2: RLS Isolation (User B reads User A's tasks)
  console.log('\n[Test 2] User B attempts to read User A tasks');
  const { data: bReadsA } = await clientB.from('daily_tasks').select().eq('id', taskA.id);
  console.log(`=> Expected 0 visible rows. Result: ${bReadsA.length} rows visible`);

  // Test 3: Cross-User Update (User B updates User A's task)
  console.log('\n[Test 3] User B attempts to update User A task');
  const { data: bUpdatesA } = await clientB.from('daily_tasks').update({ status: 'completed' }).eq('id', taskA.id).select();
  console.log(`=> Expected 0 affected rows. Result: ${bUpdatesA ? bUpdatesA.length : 0} rows affected`);

  // Test 4: RPC Action (User A uses RPC to complete own task)
  console.log('\n[Test 4] User A uses SECURITY DEFINER RPC to complete task safely');
  const { error: rpcErr } = await clientA.rpc('complete_daily_task', { p_task_id: taskA.id, p_status: 'completed' });
  console.log(`=> Expected Success. Result: ${rpcErr ? rpcErr.message : 'SUCCESS'}`);

  // Test 5: Payment Escalation (User A inserts order as paid)
  console.log('\n[Test 5] User A attempts to INSERT a premium order as "paid"');
  const { data: prod } = await adminClient.from('products').insert({ code: `pro_${Date.now()}`, name: 'Pro', product_type: 'subscription', price_inr: 49 }).select().single();
  
  const { error: orderErr } = await clientA.from('orders').insert({
    user_id: userA.user.id,
    product_id: prod.id,
    gateway: 'razorpay',
    gateway_order_id: `ord_${Date.now()}`,
    amount_inr: 49,
    status: 'paid'
  });
  console.log(`=> Expected Denied (No client INSERT policy). Result: ${orderErr ? 'DENIED' : 'ALLOWED'}`);

  console.log('\n--- Tests Complete ---');
  process.exit(0);
}

runTests().catch(console.error);
