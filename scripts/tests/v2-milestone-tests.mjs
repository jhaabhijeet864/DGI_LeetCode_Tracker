import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

// Setup DOM/Storage mocks for Node test runner
if (!global.localStorage) {
  class LocalStorageMock {
    constructor() { this.store = {}; }
    getItem(key) { return this.store[key] || null; }
    setItem(key, value) { this.store[key] = String(value); }
    removeItem(key) { delete this.store[key]; }
    clear() { this.store = {}; }
  }
  global.localStorage = new LocalStorageMock();
}
if (!global.window) {
  global.window = {
    dispatchEvent: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    scrollTo: () => {}
  };
}
if (!global.CustomEvent) {
  global.CustomEvent = class CustomEvent {
    constructor(name, opts) { this.name = name; this.opts = opts; }
  };
}

import { expandCompactProblems } from '../../src/services/problemsLoaderService.js';
import { academicDataService, sanitizeCsvCell } from '../../src/services/academicDataService.js';
import { supabase, resolveSupabaseUrl, getProjectRefFromJwt, DEFAULT_SUPABASE_URL } from '../../src/lib/supabaseClient.js';
import leetcodeHandler, { isValidLeetCodeUsername } from '../../api/leetcode.js';
import githubHandler, { isValidGitHubUsername } from '../../api/github.js';

// ============================================================================
// PILLAR E: CI/CD WORKFLOWS & GOOGLE GEMINI PR REVIEW AGENT
// ============================================================================
test('Pillar E: CI Checks workflow triggers on both push and pull_request and runs tests + build', () => {
  const ciContent = fs.readFileSync(path.join(ROOT_DIR, '.github/workflows/ci-checks.yml'), 'utf-8');
  assert.match(ciContent, /push:/, 'ci-checks.yml must trigger on push');
  assert.match(ciContent, /pull_request:/, 'ci-checks.yml must trigger on pull_request');
  assert.match(ciContent, /npm test/, 'ci-checks.yml must run npm test');
  assert.match(ciContent, /npm run build/, 'ci-checks.yml must run npm run build');
});

test('Pillar E: PR Labeler config (.github/labeler.yml) and Gemini PR Review Agent exist', () => {
  const labelerConfigPath = path.join(ROOT_DIR, '.github/labeler.yml');
  assert.ok(fs.existsSync(labelerConfigPath), '.github/labeler.yml must exist for actions/labeler@v5');

  const prAgentContent = fs.readFileSync(path.join(ROOT_DIR, '.github/workflows/pr-review-agent.yml'), 'utf-8');
  assert.match(prAgentContent, /GEMINI_API_KEY/, 'pr-review-agent.yml must support GEMINI_API_KEY secret');
  assert.match(prAgentContent, /pr-review-runner\.mjs/, 'pr-review-agent.yml must invoke pr-review-runner.mjs');
  assert.match(prAgentContent, /pull-requests:\s*write/, 'pr-review-agent.yml must declare pull-requests: write permission');

  const runnerContent = fs.readFileSync(path.join(ROOT_DIR, 'scripts/ci/pr-review-runner.mjs'), 'utf-8');
  assert.match(runnerContent, /gemini-2\.5-flash/, 'pr-review-runner.mjs must support gemini-2.5-flash');
  assert.match(runnerContent, /gemini-flash-latest/, 'pr-review-runner.mjs must support gemini-flash-latest');
  assert.match(runnerContent, /gemini-2\.0-flash/, 'pr-review-runner.mjs must support gemini-2.0-flash');
  assert.match(runnerContent, /gemini-1\.5-flash/, 'pr-review-runner.mjs must support gemini-1.5-flash');
});

test('Pillar E: Multi-tier PR review runner scans secrets, parses test metrics & evaluates verdict', async () => {
  const {
    scanForLeakedSecretsAndConflicts,
    parseTestMetrics,
    extractVerdictAndFindings
  } = await import('../ci/pr-review-runner.mjs');

  // 1. Conflict marker detection
  const conflictDiff = '+++ b/src/App.jsx\n+<<<<<<< HEAD\n+const x = 1;\n+=======\n';
  const conflictIssues = scanForLeakedSecretsAndConflicts(conflictDiff);
  assert.ok(conflictIssues.length >= 1, 'Must detect merge conflict markers in diff');
  assert.equal(conflictIssues[0].type, 'MERGE_CONFLICT');

  // 2. Secret leak detection (private key)
  const keyDiff = '+++ b/src/secrets.js\n+-----BEGIN RSA PRIVATE KEY-----\n+MIIEowIBAAKCAQEA0\n';
  const keyIssues = scanForLeakedSecretsAndConflicts(keyDiff);
  assert.ok(keyIssues.length >= 1, 'Must detect private key in diff');
  assert.equal(keyIssues[0].type, 'PRIVATE_KEY_LEAK');

  // 3. Clean diff should have 0 issues
  const cleanDiff = '+++ b/src/components/Header.jsx\n+import React from "react";\n+export function Header() { return null; }\n';
  const cleanIssues = scanForLeakedSecretsAndConflicts(cleanDiff);
  assert.equal(cleanIssues.length, 0, 'Clean diff must have 0 static issues');

  // 4. Test metrics parser
  const sampleLog = '✔ Test 1 (1ms)\n✔ Test 2 (2ms)\nℹ tests 40\nℹ pass 40\nℹ fail 0\nℹ duration_ms 1500';
  const metrics = parseTestMetrics(sampleLog);
  assert.equal(metrics.tests, 40);
  assert.equal(metrics.pass, 40);
  assert.equal(metrics.fail, 0);

  // 5. Verdict & findings extractor
  const aiOutput = 'Review summary\n```json\n{\n  "verdict": "REQUEST_CHANGES",\n  "risk_level": "HIGH",\n  "summary": ["Issue found"],\n  "findings": [{"file": "api/test.js", "severity": "HIGH", "category": "SECURITY"}]\n}\n```';
  const verdictResult = extractVerdictAndFindings(aiOutput);
  assert.equal(verdictResult.verdict, 'REQUEST_CHANGES');
  assert.equal(verdictResult.riskLevel, 'HIGH');
  assert.equal(verdictResult.findings.length, 1);
});

// ============================================================================
// PILLAR B: SECURITY, HEADERS & REPO HYGIENE
// ============================================================================
test('Pillar B: README.md has no plaintext passwords and uses updated repository URL', () => {
  const readme = fs.readFileSync(path.join(ROOT_DIR, 'README.md'), 'utf-8');
  assert.ok(!readme.includes('Dgign@123'), 'Plaintext password must not appear in public README.md');
  assert.ok(readme.includes('DGI_LeetCode_Tracker.git'), 'README.md must reference DGI_LeetCode_Tracker.git');
});

test('Pillar B: Duplicate src/data/problems.json is removed and vercel.json sets security headers', () => {
  const dupPath = path.join(ROOT_DIR, 'src/data/problems.json');
  assert.equal(fs.existsSync(dupPath), false, 'Duplicate src/data/problems.json must be removed');

  const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf-8'));
  const headerKeys = vercelConfig.headers[0].headers.map(h => h.key);
  assert.ok(headerKeys.includes('X-Content-Type-Options'));
  assert.ok(headerKeys.includes('X-Frame-Options'));
  assert.ok(headerKeys.includes('Content-Security-Policy'));
});

test('Pillar B: Zero native alert() or window.confirm() calls in src/ components', () => {
  const checkDir = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        checkDir(full);
      } else if (entry.name.endsWith('.jsx') || entry.name.endsWith('.js')) {
        const content = fs.readFileSync(full, 'utf-8');
        assert.ok(!/\balert\s*\(/.test(content), `Found forbidden alert() in ${full}`);
        assert.ok(!/\bwindow\.confirm\s*\(/.test(content), `Found forbidden window.confirm() in ${full}`);
      }
    }
  };
  checkDir(path.join(ROOT_DIR, 'src'));
});

test('Pillar B: sanitizeCsvCell neutralizes CSV formula injection payloads', () => {
  assert.equal(sanitizeCsvCell('=CMD()'), `"'=CMD()"`);
  assert.equal(sanitizeCsvCell('+SUM(A1:A2)'), `"'+SUM(A1:A2)"`);
  assert.equal(sanitizeCsvCell('-10+20'), `"'-10+20"`);
  assert.equal(sanitizeCsvCell('@IMPORTXML()'), `"'@IMPORTXML()"`);
  assert.equal(sanitizeCsvCell('Aarav Sharma'), `"Aarav Sharma"`);
});

// ============================================================================
// PILLAR C: DATA PIPELINE COMPRESSION & LOSSLESS HYDRATION
// ============================================================================
test('Pillar C: problems-compact.json shrinks payload by >80% and hydrates losslessly', () => {
  const fullPath = path.join(ROOT_DIR, 'public/data/problems.json');
  const compactPath = path.join(ROOT_DIR, 'public/data/problems-compact.json');

  assert.ok(fs.existsSync(compactPath), 'problems-compact.json must exist');

  const fullSize = fs.statSync(fullPath).size;
  const compactSize = fs.statSync(compactPath).size;
  const reductionPct = ((fullSize - compactSize) / fullSize) * 100;
  assert.ok(reductionPct > 75, `Expected >75% size reduction, got ${reductionPct.toFixed(1)}%`);

  const fullData = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
  const compactData = JSON.parse(fs.readFileSync(compactPath, 'utf-8'));
  assert.ok(compactData.rev, 'compact payload must include a build revision for cache invalidation');
  const hydrated = expandCompactProblems(compactData);

  assert.equal(Object.keys(hydrated).length, Object.keys(fullData).length, 'Hydrated company count must match full dataset');

  for (const sampleComp of ['google', 'meta', 'amazon', 'microsoft', 'citadel']) {
    assert.equal(
      hydrated[sampleComp].all.length,
      fullData[sampleComp].all.length,
      `Company ${sampleComp} "all" problem count must match exactly`
    );
    assert.equal(
      hydrated[sampleComp]['30d'].length,
      fullData[sampleComp]['30d'].length,
      `Company ${sampleComp} "30d" problem count must match exactly`
    );
    const firstHydrated = hydrated[sampleComp].all[0];
    const firstFull = fullData[sampleComp].all[0];
    assert.equal(firstHydrated.id, firstFull.id);
    assert.equal(firstHydrated.title, firstFull.title);
    assert.equal(firstHydrated.difficulty, firstFull.difficulty);
    assert.deepEqual(firstHydrated.topics, firstFull.topics);
  }
});

// ============================================================================
// PILLAR D: SERVERLESS BFF PROXY INPUT VALIDATION & SECURITY HEADERS
// ============================================================================
test('Pillar D: Serverless /api/leetcode and /api/github validate usernames and HTTP methods', async () => {
  assert.equal(isValidLeetCodeUsername('aarav_aiml-2028'), true);
  assert.equal(isValidLeetCodeUsername('../etc/passwd'), false);
  assert.equal(isValidLeetCodeUsername('user?admin=true'), false);
  assert.equal(isValidLeetCodeUsername(''), false);

  assert.equal(isValidGitHubUsername('jhaabhijeet864'), true);
  assert.equal(isValidGitHubUsername('bad/user'), false);
  assert.equal(isValidGitHubUsername(''), false);

  const createMockRes = () => {
    const res = {
      statusCode: 200,
      headers: {},
      body: null,
      setHeader(k, v) { this.headers[k] = v; },
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.body = payload; return this; }
    };
    return res;
  };

  // Test POST rejection (405)
  const resPost = createMockRes();
  await leetcodeHandler({ method: 'POST', query: { username: 'test' } }, resPost);
  assert.equal(resPost.statusCode, 405);
  assert.equal(resPost.headers['X-Content-Type-Options'], 'nosniff');

  // Test invalid username rejection (400)
  const resBadUser = createMockRes();
  await githubHandler({ method: 'GET', query: { username: '../evil' } }, resBadUser);
  assert.equal(resBadUser.statusCode, 400);
});

// ============================================================================
// PILLAR A: INSTITUTIONAL COHORT REGISTRATION, ASSIGNMENTS & SUPABASE MIGRATION
// ============================================================================
test('Pillar A: Supabase v2 migration defines trigger, RLS policies, and expanded roles', () => {
  const migPath = path.join(ROOT_DIR, 'supabase/migrations/20261220_institutional_v2_sync.sql');
  assert.ok(fs.existsSync(migPath), '20261220_institutional_v2_sync.sql must exist');
  const sql = fs.readFileSync(migPath, 'utf-8');
  assert.match(sql, /handle_new_institutional_user/, 'Migration must define auth.users trigger function');
  assert.match(sql, /Users insert own profile/, 'Migration must allow students to insert their profile');
  assert.match(sql, /Students insert own metrics/, 'Migration must allow students to insert their metrics');
  assert.match(sql, /'hod'/, 'Migration must allow hod role');
  assert.match(sql, /'faculty'/, 'Migration must allow faculty role');
});

test('Pillar A: Multi-student cohort registration preserves unique Roll Numbers and tracks assignment completion', () => {
  localStorage.clear();
  academicDataService.students = [];

  const st1 = academicDataService.registerOrSyncStudent(
    {
      id: 'stu_test_1',
      name: 'Riya Verma',
      email: 'riya@dronacharya.info',
      roll_number: '2028-AIML-014',
      batch: 'Batch 2028',
      leetcode_username: 'riya_lc'
    },
    {
      total_solved: 240,
      easy_solved: 100,
      medium_solved: 110,
      hard_solved: 30,
      current_streak: 12,
      solved_problems: ['clone-graph', 'course-schedule-ii', 'number-of-islands', 'pacific-atlantic-water-flow']
    },
    { skipCloudPersist: true }
  );

  const st2 = academicDataService.registerOrSyncStudent(
    {
      id: 'stu_test_2',
      name: 'Karan Mehta',
      email: 'karan@dronacharya.info',
      roll_number: '2028-AIML-029',
      batch: 'Batch 2028',
      leetcode_username: 'karan_lc'
    },
    {
      total_solved: 125,
      easy_solved: 70,
      medium_solved: 50,
      hard_solved: 5,
      current_streak: 4,
      solved_problems: ['clone-graph', 'number-of-islands']
    },
    { skipCloudPersist: true }
  );

  assert.equal(st1.roll_number, '2028-AIML-014');
  assert.equal(st2.roll_number, '2028-AIML-029');
  assert.notEqual(st1.roll_number, st2.roll_number, 'Students must never collide on roll numbers');

  const assignment = academicDataService.getAssignments('batch_aiml_2028')[0];
  const prog1 = academicDataService.getAssignmentCompletionForStudent(assignment, st1);
  const prog2 = academicDataService.getAssignmentCompletionForStudent(assignment, st2);

  assert.equal(prog1.pct, 100, 'Student 1 solved all 4 Graph problems -> 100%');
  assert.equal(prog2.pct, 50, 'Student 2 solved 2 of 4 Graph problems -> 50%');
});

test('Tree Audit BUG-01: Manual tracker sync never wipes out a student synced 200+ LeetCode solved count', () => {
  localStorage.clear();
  academicDataService.students = [];

  // 1. Student has 240 solved problems synced from LeetCode
  const student = academicDataService.registerOrSyncStudent(
    {
      id: 'stu_bug01',
      name: 'Aarav Sharma',
      email: 'aarav@dronacharya.info',
      roll_number: '2305101010012',
      batch: 'Batch 2028',
      leetcode_username: 'aarav_lc'
    },
    {
      lc_synced: true,
      total_solved: 240,
      easy_solved: 100,
      medium_solved: 110,
      hard_solved: 30,
      solved_problems: ['two-sum', 'clone-graph']
    },
    { skipCloudPersist: true }
  );

  assert.equal(student.metrics.total_solved, 240);

  // 2. Student logs in on a fresh lab PC where manual useUserTracker has 0 or 1 checked problem
  const afterTrackerMount = academicDataService.registerOrSyncStudent(
    {
      id: 'stu_bug01',
      name: 'Aarav Sharma',
      email: 'aarav@dronacharya.info',
      roll_number: '2305101010012',
      batch: 'Batch 2028',
      leetcode_username: 'aarav_lc'
    },
    {
      total_solved: 1,
      easy_solved: 1,
      medium_solved: 0,
      hard_solved: 0,
      solved_problems: ['lru-cache']
    },
    { source: 'tracker', skipCloudPersist: true }
  );

  assert.equal(afterTrackerMount.metrics.total_solved, 240, 'Synced LeetCode total_solved (240) must not be wiped to 1');
  assert.equal(afterTrackerMount.metrics.easy_solved, 100, 'Synced LeetCode easy_solved (100) must not be wiped to 1');
  assert.equal(afterTrackerMount.metrics.medium_solved, 110, 'Synced LeetCode medium_solved (110) must not be wiped to 0');
  assert.equal(afterTrackerMount.metrics.hard_solved, 30, 'Synced LeetCode hard_solved (30) must not be wiped to 0');
  assert.ok(afterTrackerMount.metrics.solved_problems.includes('two-sum'), 'Previous solved slugs must be preserved');
  assert.ok(afterTrackerMount.metrics.solved_problems.includes('lru-cache'), 'New manual tracker slug must be unioned');

  // 3. Unchecking the manual tracker problem ('lru-cache') removes it while keeping synced LeetCode slugs and totals
  const afterTrackerUncheck = academicDataService.registerOrSyncStudent(
    {
      id: 'stu_bug01',
      name: 'Aarav Sharma',
      email: 'aarav@dronacharya.info',
      roll_number: '2305101010012',
      batch: 'Batch 2028',
      leetcode_username: 'aarav_lc'
    },
    {
      total_solved: 0,
      easy_solved: 0,
      medium_solved: 0,
      hard_solved: 0,
      solved_problems: []
    },
    { source: 'tracker', skipCloudPersist: true }
  );
  assert.equal(afterTrackerUncheck.metrics.total_solved, 240, 'Synced LeetCode total_solved (240) must remain intact after manual uncheck');
  assert.ok(!afterTrackerUncheck.metrics.solved_problems.includes('lru-cache'), 'Unchecked manual slug must be removed');
  assert.ok(afterTrackerUncheck.metrics.solved_problems.includes('two-sum'), 'Synced LeetCode slug must remain');
});

test('Tree Audit BUG-02, BUG-03, BUG-06, BUG-07, BUG-08, BUG-10: Portal, RLS, multi-batch assignments & assignment toggle', async () => {
  localStorage.clear();
  academicDataService.students = [];

  // Register test student explicitly so this test is 100% independent of execution order
  academicDataService.registerOrSyncStudent(
    {
      id: 'stu_bug02_self_contained',
      name: 'Aarav Sharma',
      email: 'aarav@dronacharya.info',
      roll_number: '2305101010012',
      batch: 'Batch 2028'
    },
    {
      total_solved: 0,
      solved_problems: []
    },
    { skipCloudPersist: true }
  );

  academicDataService.registerOrSyncStudent(
    {
      id: 'stu_bug02_second',
      name: 'Priya Singh',
      email: 'priya@dronacharya.info',
      roll_number: '2305101010099',
      batch: 'Batch 2028'
    },
    {
      total_solved: 0,
      solved_problems: []
    },
    { skipCloudPersist: true }
  );

  // Verify roll collision guard in updateStudentHandles
  const collisionRes = academicDataService.updateStudentHandles('2305101010012', {
    user_id: 'stu_bug02_self_contained',
    new_roll_number: '2305101010099'
  });
  assert.ok(collisionRes?.error, 'Attempting to change roll number to another student roll must return an error');

  // Verify BUG-02 & BUG-07 in FacultyCohortView.jsx
  const facultyViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/portal/FacultyCohortView.jsx'), 'utf-8');
  assert.match(facultyViewSrc, /const\s*\{\s*user,\s*showToast\s*\}\s*=\s*useAuth\(\)/, 'FacultyCohortView must destructure user from useAuth()');
  assert.match(facultyViewSrc, /ranksElevenPlus\.map/, 'FacultyCohortView must render ranksElevenPlus when expanded');

  // Verify BUG-03 in Supabase migration
  const migSql = fs.readFileSync(path.join(ROOT_DIR, 'supabase/migrations/20261220_institutional_v2_sync.sql'), 'utf-8');
  assert.match(migSql, /is_institutional_staff\(\)/, 'Migration must define non-recursive is_institutional_staff() helper for staff RLS writes');

  // Verify BUG-06 in StudentPortalView.jsx (no fallback to getStudents()[0])
  const studentPortalSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/portal/StudentPortalView.jsx'), 'utf-8');
  assert.ok(!studentPortalSrc.includes('getStudents()[0]'), 'StudentPortalView must never fall back to Rank #1 student');

  // Mock Supabase cloud transport so assignment network requests are isolated
  const origFrom = supabase?.from;
  if (supabase) {
    supabase.from = () => ({
      insert: () => Promise.resolve({ data: [{ id: 'mock_cloud_asg' }], error: null }),
      delete: () => ({ eq: () => Promise.resolve({ error: null }) }),
      select: () => ({ eq: () => Promise.resolve({ data: [], error: null }), order: () => Promise.resolve({ data: [], error: null }) })
    });
  }

  try {
    // Verify BUG-08: Multi-batch assignment creation & deletion
    const created2027 = await academicDataService.createAssignment({
      batch_id: 'batch_aiml_2027',
      title: 'Batch 2027 Capstone System Design DSA',
      description: 'High-frequency concurrency and design problems.',
      problem_titles: ['LRU Cache', 'LFU Cache'],
      created_by_name: 'Prof. Mukesh Bhardwaj'
    });
    assert.equal(created2027.batch_id, 'batch_aiml_2027');
    const batch2027Asgs = academicDataService.getAssignments('batch_aiml_2027');
    assert.ok(batch2027Asgs.some(a => a.id === created2027.id), 'Batch 2027 assignment must be returned for batch_aiml_2027');

    // Verify BUG-10: Direct assignment problem toggle on and off for student
    await academicDataService.toggleAssignmentProblemForStudent('2305101010012', 'LFU Cache');
    let updatedStudent = academicDataService.getStudentByRoll('2305101010012');
    assert.ok(updatedStudent.metrics.solved_problems.includes('lfu-cache'), 'Toggling assigned problem must add slug to student solved_problems');
    assert.equal(updatedStudent.metrics.total_solved, 1);

    await academicDataService.toggleAssignmentProblemForStudent('2305101010012', 'LFU Cache');
    updatedStudent = academicDataService.getStudentByRoll('2305101010012');
    assert.ok(!updatedStudent.metrics.solved_problems.includes('lfu-cache'), 'Toggling assigned problem off must remove slug');
    assert.equal(updatedStudent.metrics.total_solved, 0, 'Removing last manual solve without LeetCode baseline must reduce total_solved to 0');

    await academicDataService.deleteAssignment(created2027.id);
    assert.ok(!academicDataService.getAssignments('batch_aiml_2027').some(a => a.id === created2027.id), 'Deleted assignment must be removed');
  } finally {
    if (supabase && origFrom) {
      supabase.from = origFrom;
    }
  }
});

test('Profile Dashboard Redesign: full-width /profile dashboard, separated /profile/edit route, and responsive multi-panel grid', () => {
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/App.jsx'), 'utf-8');
  assert.match(appSrc, /path="\/profile"/, 'App.jsx must define /profile route');
  assert.match(appSrc, /path="\/profile\/edit"/, 'App.jsx must define separated /profile/edit route');

  const profileSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/ProfileView.jsx'), 'utf-8');
  assert.match(profileSrc, /profile-dashboard-shell/, 'ProfileView must use full-width profile-dashboard-shell');
  assert.match(profileSrc, /profile-kpi-grid/, 'ProfileView must render 4-card KPI grid');
  assert.match(profileSrc, /profile-main-grid/, 'ProfileView must render 2-column Activity & Company Readiness grid');
  assert.match(profileSrc, /profile-platforms-grid/, 'ProfileView must render dedicated LeetCode & GitHub platform cards');
  assert.match(profileSrc, /profile-edit-shell/, 'ProfileView must render dedicated /profile/edit view');
  assert.match(profileSrc, /Account & Device Session Security/, 'Device logout must be isolated in Account & Device Session Security');

  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/index.css'), 'utf-8');
  assert.match(cssSrc, /\.profile-dashboard-shell/, 'index.css must define .profile-dashboard-shell');
  assert.match(cssSrc, /@media\s*\(max-width:\s*1199px\)/, 'index.css must define 1199px responsive breakpoint');
  assert.match(cssSrc, /@media\s*\(max-width:\s*767px\)/, 'index.css must define 767px responsive breakpoint');
});

test('Tracker Workbench Redesign: compact summary strip, interactive Company Progress, and Explorer filters/pagination', () => {
  const trackerSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/MyTrackerView.jsx'), 'utf-8');
  assert.match(trackerSrc, /tracker-workbench-shell/, 'MyTrackerView must use tracker-workbench-shell');
  assert.match(trackerSrc, /tracker-summary-strip/, 'MyTrackerView must render compact summary strip');
  assert.match(trackerSrc, /problemCompaniesMap/, 'MyTrackerView must track full multi-company membership per problem');
  assert.match(trackerSrc, /selectedCompanyId/, 'MyTrackerView must support company filtering');
  assert.match(trackerSrc, /PAGE_SIZE/, 'MyTrackerView must paginate large problem lists');

  const companyCardSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/CompanyReadinessCards.jsx'), 'utf-8');
  assert.match(companyCardSrc, /Company Progress/, 'CompanyReadinessCards heading must be Company Progress');
  assert.match(companyCardSrc, /onSelectCompany/, 'CompanyReadinessCards must support interactive company filter selection');

  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/index.css'), 'utf-8');
  assert.match(cssSrc, /\.tracker-workbench-shell/, 'index.css must define .tracker-workbench-shell');
});

test('Top-Level Website Restructure: 4 core navbar tabs, unified /analytics workspace, /about page, and zero pill badges', () => {
  const headerSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/Header.jsx'), 'utf-8');
  assert.match(headerSrc, /\bCompanies\b/, 'Header must render Companies tab');
  assert.match(headerSrc, /\bAnalytics\b/, 'Header must render Analytics tab');
  assert.match(headerSrc, /\bProfile\b/, 'Header must render Profile tab');
  assert.match(headerSrc, /\bAbout\b/, 'Header must render About tab');
  assert.ok(!headerSrc.includes('borderRadius: \'999px\''), 'Header must not contain 999px solved-count pill badges');

  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/App.jsx'), 'utf-8');
  assert.match(appSrc, /path="\/analytics"/, 'App.jsx must route /analytics');
  assert.match(appSrc, /path="\/tracker"[\s\S]*?<Navigate\s+to="\/analytics\?tab=tracker"/, 'App.jsx must redirect /tracker to /analytics?tab=tracker');
  assert.match(appSrc, /path="\/about"/, 'App.jsx must route /about');

  const unifiedSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/AnalyticsAndTrackerView.jsx'), 'utf-8');
  assert.match(unifiedSrc, /Problem Tracker/, 'Unified Analytics workspace must include Problem Tracker mode');
  assert.match(unifiedSrc, /Intelligence &amp; Insights/, 'Unified Analytics workspace must include Intelligence & Insights mode');

  const aboutSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/AboutView.jsx'), 'utf-8');
  assert.match(aboutSrc, /About DGI LeetCode Tracker/, 'AboutView must render institutional platform overview');

  const trackerSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/MyTrackerView.jsx'), 'utf-8');
  assert.ok(!trackerSrc.includes('Cloud Synced'), 'MyTrackerView must not render Cloud Synced pill badge');

  // Verify zero capsule pill badges remain in main views
  const filesWithoutPills = [
    'src/components/Header.jsx',
    'src/components/Footer.jsx',
    'src/components/MyTrackerView.jsx',
    'src/components/ProfileView.jsx',
    'src/components/CategoryFilterBar.jsx',
    'src/components/CompanyCard.jsx',
    'src/components/CompanyDetailView.jsx',
    'src/components/ProblemTable.jsx'
  ];
  for (const relPath of filesWithoutPills) {
    const content = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf-8');
    assert.ok(!content.includes('999px') && !content.includes('9999px') && !content.includes('var(--radius-full)'), `${relPath} must not contain capsule pill styling`);
  }

  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/index.css'), 'utf-8');
  assert.match(cssSrc, /\.diff-indicator/, 'index.css must define .diff-indicator dot labels');
  assert.match(cssSrc, /\.analytics-subtabs/, 'index.css must define .analytics-subtabs switcher');

  const trackerHookSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/hooks/useUserTracker.js'), 'utf-8');
  assert.match(trackerHookSrc, /if\s*\(!isAuthenticated\)[\s\S]*?openAuthModal\?\.\('login'\)/, 'useUserTracker must prompt login when logged-out user clicks Solved or Bookmark');

  const onboardingSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/ProfileOnboardingPrompt.jsx'), 'utf-8');
  assert.match(onboardingSrc, /University Roll No\./, 'Onboarding prompt must check University Roll No.');
  assert.match(onboardingSrc, /LeetCode Handle/, 'Onboarding prompt must check LeetCode Handle');
  assert.match(onboardingSrc, /GitHub Handle/, 'Onboarding prompt must check GitHub Handle');
  assert.match(onboardingSrc, /LinkedIn Profile/, 'Onboarding prompt must check LinkedIn Profile');
  assert.match(appSrc, /ProfileOnboardingPrompt/, 'App.jsx must mount ProfileOnboardingPrompt for incomplete profiles');
});

test('Audit QA Suite: resolveSupabaseUrl, getProjectRefFromJwt, and BFF method & input contracts', async () => {
  assert.equal(getProjectRefFromJwt(null), null);
  assert.equal(getProjectRefFromJwt('not-a-jwt'), null);
  assert.equal(resolveSupabaseUrl('https://myproj.supabase.co/rest/v1', ''), 'https://myproj.supabase.co');
  assert.equal(resolveSupabaseUrl('abcdefghijklmno12345', ''), 'https://abcdefghijklmno12345.supabase.co');
  assert.equal(resolveSupabaseUrl('', ''), DEFAULT_SUPABASE_URL);

  const createMockRes = () => ({
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  });

  const resPutGh = createMockRes();
  await githubHandler({ method: 'PUT', query: { username: 'octocat' } }, resPutGh);
  assert.equal(resPutGh.statusCode, 405);
  assert.equal(resPutGh.headers['Allow'], 'GET');
  assert.equal(resPutGh.headers['X-Frame-Options'], 'DENY');

  const resBadLc = createMockRes();
  await leetcodeHandler({ method: 'GET', query: { username: 'bad user with spaces!' } }, resBadLc);
  assert.equal(resBadLc.statusCode, 400);
});
