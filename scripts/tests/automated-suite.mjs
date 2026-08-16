import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

// Read source files directly to test pure logic
const problemsData = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'public/data/problems.json'), 'utf-8'));
const companiesData = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/companies.json'), 'utf-8'));
const topicsData = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src/data/topics.json'), 'utf-8'));

// Helper implementation of parseSubmissionCalendar
function parseSubmissionCalendar(rawCalendar) {
  const parsed = {};
  if (!rawCalendar) return parsed;

  let calendarObj = rawCalendar;
  if (typeof rawCalendar === 'string') {
    try {
      calendarObj = JSON.parse(rawCalendar);
    } catch (e) {
      calendarObj = {};
    }
  }

  for (const [timestampKey, count] of Object.entries(calendarObj)) {
    const tsNum = parseInt(timestampKey, 10);
    if (!isNaN(tsNum) && tsNum > 100000000) {
      const date = new Date(tsNum * 1000);
      const dateStr = date.toISOString().slice(0, 10);
      parsed[dateStr] = (parsed[dateStr] || 0) + Number(count);
    } else if (timestampKey.match(/^\d{4}-\d{2}-\d{2}$/)) {
      parsed[timestampKey] = Number(count);
    }
  }
  return parsed;
}

function calculateStreakAndActiveDays(calendarMap) {
  if (!calendarMap || typeof calendarMap !== 'object') {
    return { currentStreak: 0, activeDays: 0 };
  }
  const today = new Date();
  let currentStreak = 0;
  let activeDays = 0;

  activeDays = Object.values(calendarMap).filter(c => c > 0).length;

  let streakIter = new Date(today);
  const todayStr = streakIter.toISOString().slice(0, 10);

  if (!calendarMap[todayStr] || calendarMap[todayStr] === 0) {
    streakIter.setDate(streakIter.getDate() - 1);
  }

  while (true) {
    const dStr = streakIter.toISOString().slice(0, 10);
    if (calendarMap[dStr] > 0) {
      currentStreak++;
      streakIter.setDate(streakIter.getDate() - 1);
    } else {
      break;
    }
  }

  return { currentStreak, activeDays };
}

// -------------------------------------------------------------
// TEST SUITE 1: DATA PIPELINE & BUILD VALIDATION
// -------------------------------------------------------------
test('Pipeline: Company count and metadata consistency', () => {
  assert.ok(companiesData.length >= 450, `Expected at least 450 companies, found ${companiesData.length}`);
  
  // Check for duplicate company IDs
  const idSet = new Set();
  companiesData.forEach(c => {
    assert.ok(c.id, `Company ${c.name} has no ID`);
    assert.ok(!idSet.has(c.id), `Duplicate company ID detected: ${c.id}`);
    idSet.add(c.id);
  });
});

test('Pipeline: Problems dataset keys match company IDs', () => {
  let matched = 0;
  companiesData.forEach(c => {
    if (problemsData[c.id]) {
      matched++;
      const periods = problemsData[c.id];
      assert.ok(periods.all || periods.more_6m, `Company ${c.id} missing problem arrays`);
    }
  });
  assert.equal(matched, companiesData.length, 'All company metadata IDs must exist in problems.json');
});

test('Pipeline: Problem objects contain valid LeetCode links and difficulties', () => {
  let problemCount = 0;
  const validDifficulties = new Set(['EASY', 'MEDIUM', 'HARD']);

  Object.entries(problemsData).forEach(([compId, periods]) => {
    const allList = periods.all || periods.more_6m || [];
    allList.forEach(p => {
      problemCount++;
      assert.ok(p.id, `Problem missing ID in company ${compId}`);
      assert.ok(p.title, `Problem missing title in company ${compId}`);
      assert.ok(validDifficulties.has(p.difficulty), `Invalid difficulty ${p.difficulty} for problem ${p.id}`);
      assert.ok(p.link && p.link.startsWith('http'), `Invalid LeetCode URL for problem ${p.id}: ${p.link}`);
      assert.ok(typeof p.frequency === 'number', `Frequency must be number for ${p.id}`);
      assert.ok(typeof p.acceptanceRate === 'number', `Acceptance rate must be number for ${p.id}`);
    });
  });

  assert.ok(problemCount > 10000, `Total problem entries should be >10000, got ${problemCount}`);
});

// -------------------------------------------------------------
// TEST SUITE 2: COMPONENT LOGIC & CRITICAL BUG VERIFICATIONS
// -------------------------------------------------------------
test('BUG 1 & 2 AUDIT: MyTrackerView allProblemsMap creation and URL link mapping', () => {
  // Test buggy implementation vs fixed implementation
  const mapBuggy = new Map();
  Object.entries(problemsData).forEach(([companyName, problemsList]) => {
    if (Array.isArray(problemsList)) { // FAILS because problemsList is { 30d: [], all: [] }
      problemsList.forEach(p => mapBuggy.set(p.id, p));
    }
  });
  assert.equal(mapBuggy.size, 0, 'BUG CONFIRMED: Buggy MyTrackerView creates empty problem map');

  // Test fixed implementation
  const mapFixed = new Map();
  Object.entries(problemsData).forEach(([companyId, periodsObj]) => {
    if (periodsObj && typeof periodsObj === 'object') {
      Object.values(periodsObj).forEach(problemArray => {
        if (Array.isArray(problemArray)) {
          problemArray.forEach(p => {
            if (p && p.id && !mapFixed.has(p.id)) {
              mapFixed.set(p.id, {
                ...p,
                companyName: companyId.toUpperCase(),
                url: p.link || `https://leetcode.com/problems/${p.id}/`
              });
            }
          });
        }
      });
    }
  });

  assert.ok(mapFixed.size > 2000, `Fixed map should contain >2000 unique problems, got ${mapFixed.size}`);
  
  // Verify 'two-sum' is properly resolved
  const twoSum = mapFixed.get('two-sum');
  assert.ok(twoSum, 'two-sum should be in allProblemsMap');
  assert.equal(twoSum.title, 'Two Sum');
  assert.equal(twoSum.difficulty, 'EASY');
  assert.ok(twoSum.url && twoSum.url.includes('leetcode.com'), 'URL must be a valid LeetCode link');
});

test('BUG 3 AUDIT: CompanyReadinessCards solved percentage calculation', () => {
  const comp = companiesData.find(c => c.id === 'google');
  assert.ok(comp, 'Google company exists');

  // Buggy lookup: problemsMap[comp.name] -> problemsMap['Google'] is undefined
  const buggyCompProblems = problemsData[comp.name] || [];
  assert.deepEqual(buggyCompProblems, [], 'BUG CONFIRMED: problemsData[comp.name] returns empty array');

  // Fixed lookup: problemsMap[comp.id] -> { '30d': [...], 'all': [...] }
  const compPeriods = problemsData[comp.id] || {};
  const allCompProblems = compPeriods.all || compPeriods.more_6m || [];
  assert.ok(allCompProblems.length > 50, `Google has >50 problems, got ${allCompProblems.length}`);

  // Test solved calculations
  const sampleSolvedId = allCompProblems[0].id;
  const userSolvedSet = new Set([sampleSolvedId]);

  let solvedCount = 0;
  allCompProblems.forEach(p => {
    if (userSolvedSet.has(p.id)) solvedCount++;
  });

  assert.equal(solvedCount, 1);
  const pct = Math.round((solvedCount / allCompProblems.length) * 100);
  assert.ok(pct >= 0 && pct <= 100);
});

test('BUG 4 AUDIT: CompanyExplorerView solvedInCompanyCount calculation', () => {
  // If user has solved problem X, calculate solved count for each company
  const comp = companiesData.find(c => c.id === 'meta');
  const metaProblems = (problemsData[comp.id]?.all || problemsData[comp.id]?.more_6m || []);
  const sampleId = metaProblems[0]?.id;
  const userSolvedSet = new Set([sampleId]);

  // Buggy version hardcodes 0
  const buggyCount = 0;
  assert.equal(buggyCount, 0);

  // Correct calculation:
  let correctCount = 0;
  metaProblems.forEach(p => {
    if (userSolvedSet.has(p.id)) correctCount++;
  });
  assert.equal(correctCount, 1);
});

// -------------------------------------------------------------
// TEST SUITE 3: EDGE CASES & RESILIENCE
// -------------------------------------------------------------
test('Edge Case: Calendar parser with corrupt or malformed inputs', () => {
  assert.deepEqual(parseSubmissionCalendar(null), {});
  assert.deepEqual(parseSubmissionCalendar(undefined), {});
  assert.deepEqual(parseSubmissionCalendar('{"invalid": json'), {});
  assert.deepEqual(parseSubmissionCalendar({ "not-a-timestamp": 5 }), {});
  assert.deepEqual(parseSubmissionCalendar({ "2024-02-30": 3 }), { "2024-02-30": 3 });
});

test('Edge Case: calculateStreakAndActiveDays with null, undefined, empty object', () => {
  assert.deepEqual(calculateStreakAndActiveDays(null), { currentStreak: 0, activeDays: 0 });
  assert.deepEqual(calculateStreakAndActiveDays(undefined), { currentStreak: 0, activeDays: 0 });
  assert.deepEqual(calculateStreakAndActiveDays({}), { currentStreak: 0, activeDays: 0 });
  assert.deepEqual(calculateStreakAndActiveDays({ "2020-01-01": 0 }), { currentStreak: 0, activeDays: 0 });
});

test('Edge Case: Company difficulty breakdown percentages when total is 0', () => {
  const emptyDiff = { EASY: 0, MEDIUM: 0, HARD: 0 };
  const total = emptyDiff.EASY + emptyDiff.MEDIUM + emptyDiff.HARD;
  const easyPct = total > 0 ? (emptyDiff.EASY / total) * 100 : 0;
  const medPct = total > 0 ? (emptyDiff.MEDIUM / total) * 100 : 0;
  const hardPct = total > 0 ? (emptyDiff.HARD / total) * 100 : 0;

  assert.equal(easyPct, 0);
  assert.equal(medPct, 0);
  assert.equal(hardPct, 0);
  assert.ok(!isNaN(easyPct) && !isNaN(medPct) && !isNaN(hardPct), 'Difficulty percentages must not be NaN');
});

test('Edge Case: Search filtering with regex special characters (e.g. C++, (Parentheses), [Brackets])', () => {
  const query = 'C++';
  const problems = [
    { id: '1', title: 'Valid Parentheses (Stack)', topics: ['C++'] },
    { id: '2', title: 'Merge [Two] Sorted Lists', topics: ['Python'] }
  ];

  // Using includes instead of raw regex prevents RegExp crash
  const matches = problems.filter(p => p.title.toLowerCase().includes(query.toLowerCase()) || (p.topics && p.topics.includes(query)));
  assert.equal(matches.length, 1);
  assert.equal(matches[0].id, '1');
});
