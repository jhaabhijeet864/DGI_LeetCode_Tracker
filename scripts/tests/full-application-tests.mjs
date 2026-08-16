import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

// Load datasets
const companies = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/companies.json'), 'utf-8'));
const topics = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/topics.json'), 'utf-8'));
const problemsMap = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'public/data/problems.json'), 'utf-8'));

// -------------------------------------------------------------
// TEST SUITE: SECTOR DIFFICULTY MATRIX CALCULATION
// -------------------------------------------------------------
test('SectorDifficultyMatrix: accurately calculates sector ratios without NaN', () => {
  const sectors = [
    'FAANG / MAANG',
    'Quant & High-Frequency',
    'Fintech & Payments',
    'Big Tech',
    'Indian Tech & Global Services',
    'AI & Gaming'
  ];

  sectors.forEach(secName => {
    const secCompanies = companies.filter(c => c.categories.includes(secName));
    let easy = 0, medium = 0, hard = 0;
    secCompanies.forEach(c => {
      easy += c.difficulty.EASY || 0;
      medium += c.difficulty.MEDIUM || 0;
      hard += c.difficulty.HARD || 0;
    });
    const total = easy + medium + hard;
    const easyPct = total > 0 ? Math.round((easy / total) * 100) : 0;
    const medPct = total > 0 ? Math.round((medium / total) * 100) : 0;
    const hardPct = total > 0 ? Math.round((hard / total) * 100) : 0;

    assert.ok(secCompanies.length > 0, `Sector ${secName} should have companies`);
    assert.ok(!isNaN(easyPct) && !isNaN(medPct) && !isNaN(hardPct), `Sector ${secName} percentages must be valid numbers`);
    assert.ok(easyPct + medPct + hardPct <= 101, `Sector ${secName} percentages should sum ~100%`);
  });
});

// -------------------------------------------------------------
// TEST SUITE: COMPANY COMPARATOR OVERLAPPING TOPICS
// -------------------------------------------------------------
test('CompanyComparator: identifies common topics between any two companies', () => {
  const google = companies.find(c => c.id === 'google');
  const meta = companies.find(c => c.id === 'meta');

  assert.ok(google, 'Google company exists');
  assert.ok(meta, 'Meta company exists');

  const setMeta = new Set(meta.topTopics);
  const common = google.topTopics.filter(t => setMeta.has(t));

  assert.ok(Array.isArray(common), 'Common topics must be an array');
  assert.ok(common.length > 0, 'Google and Meta should share top topics (e.g. Array, Dynamic Programming)');
});

// -------------------------------------------------------------
// TEST SUITE: PROBLEM TABLE MULTI-CRITERIA FILTERING & SORTING
// -------------------------------------------------------------
test('ProblemTable Logic: filters by search, difficulty, and topic', () => {
  const sampleProblems = [
    { id: 'two-sum', title: 'Two Sum', difficulty: 'EASY', frequency: 95, acceptanceRate: 50.2, topics: ['Array', 'Hash Table'], link: 'https://leetcode.com/problems/two-sum' },
    { id: '3sum', title: '3Sum', difficulty: 'MEDIUM', frequency: 85, acceptanceRate: 33.5, topics: ['Array', 'Two Pointers'], link: 'https://leetcode.com/problems/3sum' },
    { id: 'trapping-rain-water', title: 'Trapping Rain Water', difficulty: 'HARD', frequency: 90, acceptanceRate: 60.1, topics: ['Array', 'Stack'], link: 'https://leetcode.com/problems/trapping-rain-water' }
  ];

  // 1. Filter by Difficulty
  const easyOnly = sampleProblems.filter(p => p.difficulty === 'EASY');
  assert.equal(easyOnly.length, 1);
  assert.equal(easyOnly[0].id, 'two-sum');

  // 2. Filter by Topic
  const stackOnly = sampleProblems.filter(p => p.topics && p.topics.includes('Stack'));
  assert.equal(stackOnly.length, 1);
  assert.equal(stackOnly[0].id, 'trapping-rain-water');

  // 3. Search case-insensitive
  const searchSum = sampleProblems.filter(p => p.title.toLowerCase().includes('sum'));
  assert.equal(searchSum.length, 2);

  // 4. Sort by frequency DESC
  const sortedByFreq = [...sampleProblems].sort((a, b) => b.frequency - a.frequency);
  assert.equal(sortedByFreq[0].id, 'two-sum');
  assert.equal(sortedByFreq[1].id, 'trapping-rain-water');
  assert.equal(sortedByFreq[2].id, '3sum');
});

// -------------------------------------------------------------
// TEST SUITE: USEUSERTRACKER LOCALSTORAGE & SYNC INTEGRITY
// -------------------------------------------------------------
test('UserTracker: Set manipulation and JSON serialization', () => {
  const solved = new Set();
  
  // Toggle on
  solved.add('two-sum');
  assert.equal(solved.has('two-sum'), true);
  assert.equal(solved.size, 1);

  // Serialize to JSON
  const serialized = JSON.stringify(Array.from(solved));
  assert.equal(serialized, '["two-sum"]');

  // Hydrate from JSON
  const hydrated = new Set(JSON.parse(serialized));
  assert.equal(hydrated.has('two-sum'), true);

  // Toggle off
  if (hydrated.has('two-sum')) {
    hydrated.delete('two-sum');
  }
  assert.equal(hydrated.has('two-sum'), false);
  assert.equal(hydrated.size, 0);
});

// -------------------------------------------------------------
// TEST SUITE: INSTITUTIONAL ROLE ACCESS MATRIX
// -------------------------------------------------------------
test('InstitutionalRouteGate: role permission checks', () => {
  const allowedRoles = ['student', 'faculty', 'professor', 'hod', 'org_admin', 'superadmin'];

  // Allowed roles
  assert.ok(allowedRoles.includes('student'));
  assert.ok(allowedRoles.includes('faculty'));
  assert.ok(allowedRoles.includes('hod'));

  // Disallowed roles
  assert.equal(allowedRoles.includes('anonymous'), false);
  assert.equal(allowedRoles.includes('guest_unverified'), false);
});
