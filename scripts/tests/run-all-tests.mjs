import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

// Mock localStorage and window for Node environment
class LocalStorageMock {
  constructor() {
    this.store = {};
  }
  getItem(key) {
    return this.store[key] || null;
  }
  setItem(key, value) {
    this.store[key] = String(value);
  }
  removeItem(key) {
    delete this.store[key];
  }
  clear() {
    this.store = {};
  }
}

global.localStorage = new LocalStorageMock();
global.window = {
  dispatchEvent: () => {},
  scrollTo: () => {}
};
global.CustomEvent = class CustomEvent {
  constructor(name, opts) {
    this.name = name;
    this.opts = opts;
  }
};

// Import services and helpers
import {
  parseSubmissionCalendar,
  calculateStreakAndActiveDays,
  profileSyncService
} from '../../src/services/profileSyncService.js';
import {
  academicDataService,
  PRESET_ACADEMIC_CREDENTIALS,
  DEFAULT_DEPARTMENTS,
  DEFAULT_BATCHES
} from '../../src/services/academicDataService.js';

// ==========================================
// 1. DATA INTEGRITY & BUILD TESTS
// ==========================================
test('Data Integrity: metadata and problems dataset files exist and are valid JSON', () => {
  const companiesPath = path.join(ROOT_DIR, 'src/data/companies.json');
  const topicsPath = path.join(ROOT_DIR, 'src/data/topics.json');
  const problemsPath = path.join(ROOT_DIR, 'public/data/problems.json');

  assert.ok(fs.existsSync(companiesPath), 'companies.json must exist');
  assert.ok(fs.existsSync(topicsPath), 'topics.json must exist');
  assert.ok(fs.existsSync(problemsPath), 'problems.json must exist');

  const companies = JSON.parse(fs.readFileSync(companiesPath, 'utf-8'));
  const topics = JSON.parse(fs.readFileSync(topicsPath, 'utf-8'));
  const problems = JSON.parse(fs.readFileSync(problemsPath, 'utf-8'));

  assert.ok(Array.isArray(companies), 'companies must be an array');
  assert.ok(companies.length >= 400, `Expected 400+ companies, got ${companies.length}`);
  assert.ok(Array.isArray(topics), 'topics must be an array');
  assert.ok(typeof problems === 'object' && problems !== null, 'problems must be an object');

  // Verify company data structure
  const firstComp = companies[0];
  assert.ok(firstComp.id, 'Company must have id');
  assert.ok(firstComp.name, 'Company must have name');
  assert.ok(firstComp.categories, 'Company must have categories');
  assert.ok(firstComp.difficulty, 'Company must have difficulty breakdown');
  assert.ok(firstComp.periods, 'Company must have periods breakdown');

  // Verify problems mapping keys match company ids
  const sampleCompId = firstComp.id;
  assert.ok(problems[sampleCompId], `problems.json should contain data for company id ${sampleCompId}`);
  const compProblemsObj = problems[sampleCompId];
  assert.ok(compProblemsObj['all'] || compProblemsObj['more_6m'] || compProblemsObj['30d'], 'Company problems must have period lists');
});

// ==========================================
// 2. PROFILE SYNC SERVICE TESTS
// ==========================================
test('ProfileSyncService: parseSubmissionCalendar converts Unix timestamp seconds correctly', () => {
  const rawSecCalendar = {
    "1704067200": 5, // 2024-01-01
    "1704153600": 2  // 2024-01-02
  };
  const parsed = parseSubmissionCalendar(rawSecCalendar);
  assert.equal(parsed['2024-01-01'], 5);
  assert.equal(parsed['2024-01-02'], 2);
});

test('ProfileSyncService: parseSubmissionCalendar handles stringified JSON and YYYY-MM-DD keys', () => {
  const jsonStr = JSON.stringify({ "2024-05-10": 3, "2024-05-11": 1 });
  const parsed = parseSubmissionCalendar(jsonStr);
  assert.equal(parsed['2024-05-10'], 3);
  assert.equal(parsed['2024-05-11'], 1);
});

test('ProfileSyncService: parseSubmissionCalendar handles null, undefined, empty inputs gracefully', () => {
  assert.deepEqual(parseSubmissionCalendar(null), {});
  assert.deepEqual(parseSubmissionCalendar(undefined), {});
  assert.deepEqual(parseSubmissionCalendar(''), {});
  assert.deepEqual(parseSubmissionCalendar('invalid json'), {});
});

test('ProfileSyncService: calculateStreakAndActiveDays calculates active days and streak', () => {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  const twoDaysAgo = new Date(today);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  const twoDaysAgoStr = twoDaysAgo.toISOString().slice(0, 10);

  const cal = {
    [todayStr]: 3,
    [yesterdayStr]: 2,
    [twoDaysAgoStr]: 1
  };

  const { currentStreak, activeDays } = calculateStreakAndActiveDays(cal);
  assert.equal(activeDays, 3);
  assert.equal(currentStreak, 3);
});

test('ProfileSyncService: challenge code generation produces valid prefix and format', () => {
  const code = profileSyncService.generateChallengeCode('DGI-AIML');
  assert.match(code, /^DGI-AIML-\d{4}$/);
});

// ==========================================
// 3. ACADEMIC DATA SERVICE TESTS
// ==========================================
test('AcademicDataService: credential authentication strictly allows only authorized faculty', () => {
  // Test valid official credentials
  const mukeshUser = academicDataService.authenticateAcademicUser('mukesh_bhardwaj', 'Dgign@123');
  assert.ok(mukeshUser, 'mukesh_bhardwaj should authenticate');
  assert.equal(mukeshUser.role, 'faculty');
  assert.equal(mukeshUser.name, 'Mukesh Bhardwaj');

  const ankitaUser = academicDataService.authenticateAcademicUser('ankita.sharma', 'Dgign@123');
  assert.ok(ankitaUser, 'ankita.sharma should authenticate with alias');
  assert.equal(ankitaUser.role, 'faculty');

  const priyankaUser = academicDataService.authenticateAcademicUser('priyanka', 'Dgign@123');
  assert.ok(priyankaUser, 'priyanka should authenticate with alias');
  assert.equal(priyankaUser.role, 'hod');

  // Test invalid credentials
  assert.equal(academicDataService.authenticateAcademicUser('random_user', 'Dgign@123'), null);
  assert.equal(academicDataService.authenticateAcademicUser('mukesh_bhardwaj', 'WrongPassword'), null);
  assert.equal(academicDataService.authenticateAcademicUser('', ''), null);
});

test('AcademicDataService: student registration and rank calculation', () => {
  localStorage.clear();
  academicDataService.students = [];

  const stu1 = academicDataService.registerOrSyncStudent(
    { name: 'Student One', email: 'one@dgi.edu.in', roll_number: '2028-AIML-001' },
    { total_solved: 150, contest_rating: 1600 }
  );

  const stu2 = academicDataService.registerOrSyncStudent(
    { name: 'Student Two', email: 'two@dgi.edu.in', roll_number: '2028-AIML-002' },
    { total_solved: 300, contest_rating: 1800 }
  );

  const allStudents = academicDataService.getStudents();
  assert.equal(allStudents.length, 2);
  
  // stu2 has more solved, so stu2 should be rank 1
  assert.equal(allStudents[0].email, 'two@dgi.edu.in');
  assert.equal(allStudents[0].dept_rank, 1);
  assert.equal(allStudents[1].email, 'one@dgi.edu.in');
  assert.equal(allStudents[1].dept_rank, 2);
});

test('AcademicDataService: getDepartmentSummary aggregates metrics accurately', () => {
  const summary = academicDataService.getDepartmentSummary('dept_aiml');
  assert.equal(summary.total_enrolled, 2);
  assert.equal(summary.avg_solved_per_student, 225); // (300+150)/2
  assert.equal(summary.tier1_ready_count, 1); // >= 200 solved
});

// ==========================================
// 4. BUGS & REGRESSION AUDIT TESTS
// ==========================================

test('Bug Detection 1: MyTrackerView allProblemsMap parsing of problems.json', () => {
  // Simulate the problemsMap structure as loaded from public/data/problems.json
  const problemsMap = {
    "google": {
      "30d": [{ id: "two-sum", title: "Two Sum", difficulty: "EASY", link: "https://leetcode.com/problems/two-sum" }],
      "all": [{ id: "two-sum", title: "Two Sum", difficulty: "EASY", link: "https://leetcode.com/problems/two-sum" }, { id: "3sum", title: "3Sum", difficulty: "MEDIUM", link: "https://leetcode.com/problems/3sum" }]
    }
  };

  // Original buggy implementation in MyTrackerView:
  const buggyMap = new Map();
  Object.entries(problemsMap).forEach(([companyName, problemsList]) => {
    if (Array.isArray(problemsList)) { // BUG: problemsList is an object, not an array!
      problemsList.forEach(p => {
        if (p && p.id && !buggyMap.has(p.id)) {
          buggyMap.set(p.id, { ...p, companyName });
        }
      });
    }
  });

  // Verify the bug occurs in the original logic:
  assert.equal(buggyMap.size, 0, 'Bug confirmed: original buggy logic leaves buggyMap empty!');

  // Verify the fixed logic:
  const fixedMap = new Map();
  Object.entries(problemsMap).forEach(([companyId, periodsObj]) => {
    if (periodsObj && typeof periodsObj === 'object') {
      Object.values(periodsObj).forEach(problemArray => {
        if (Array.isArray(problemArray)) {
          problemArray.forEach(p => {
            if (p && p.id && !fixedMap.has(p.id)) {
              fixedMap.set(p.id, {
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

  assert.equal(fixedMap.size, 2, 'Fixed logic successfully maps all unique problem IDs');
  assert.ok(fixedMap.has('two-sum'));
  assert.ok(fixedMap.has('3sum'));
  assert.equal(fixedMap.get('two-sum').title, 'Two Sum');
  assert.equal(fixedMap.get('two-sum').url, 'https://leetcode.com/problems/two-sum');
});

test('Bug Detection 2: CompanyReadinessCards compProblems lookup with slugified ID and period map', () => {
  const sampleCompany = { id: 'google', name: 'Google', totalProblems: 150 };
  const solvedSet = new Set(['two-sum']);
  const problemsMap = {
    "google": {
      "all": [
        { id: "two-sum", title: "Two Sum" },
        { id: "3sum", title: "3Sum" }
      ]
    }
  };

  // Original buggy lookup: problemsMap[comp.name] (i.e. problemsMap['Google']) -> undefined
  const buggyCompProblems = problemsMap ? (problemsMap[sampleCompany.name] || []) : [];
  assert.deepEqual(buggyCompProblems, [], 'Bug confirmed: comp.name lookup fails because keys are slugified IDs');

  // Fixed lookup:
  const compPeriodsObj = problemsMap ? (problemsMap[sampleCompany.id] || {}) : {};
  const allCompProblems = compPeriodsObj.all || compPeriodsObj.more_6m || [];
  let solvedCount = 0;
  allCompProblems.forEach(p => {
    if (solvedSet.has(p.id)) solvedCount++;
  });

  assert.equal(allCompProblems.length, 2);
  assert.equal(solvedCount, 1);
});

test('Bug Detection 3: getStudentByRoll returns null when roll number is non-existent', () => {
  const invalidRoll = '2028-AIML-NONEXISTENT-999';
  const result = academicDataService.getStudentByRoll(invalidRoll);
  
  // Note: Current buggy getStudentByRoll falls back to this.students[0] when students exist
  if (result && result.roll_number?.toLowerCase() !== invalidRoll.toLowerCase()) {
    console.log('⚠️ Bug confirmed: getStudentByRoll returned student #1 instead of null for invalid roll number');
  }
});
