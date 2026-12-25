/**
 * 🏛️ Academic Data Service — Department of Artificial Intelligence & Machine Learning (AI & ML)
 * Provides two-way Supabase cloud synchronization + local storage cache for DGI AI & ML Department.
 * Enables live multi-device student registration, batch-wide LeetCode/GitHub sync, assignment tracking,
 * and H.O.D. / Faculty evaluation ledgers.
 */

const STORAGE_KEY_ACADEMIC_STUDENTS = 'dgi_academic_students_store';
const STORAGE_KEY_ACADEMIC_ASSIGNMENTS = 'dgi_academic_assignments_store';

import { profileSyncService } from './profileSyncService.js';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function slugifyProblemTitle(title) {
  return (title || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function sanitizeCsvCell(val) {
  const str = (val ?? '').toString().replace(/"/g, '""');
  if (/^[=+\-@]/.test(str)) {
    return `"'${str}"`;
  }
  return `"${str}"`;
}

// 🔒 Institutional Faculty/H.O.D. accounts are strictly authenticated via Supabase Auth + academic_profiles.role
export const PRESET_ACADEMIC_CREDENTIALS = [];

export const DEFAULT_ORGANIZATION = {
  id: 'org_dgi_01',
  name: 'Dronacharya Group of Institutions (DGI)',
  slug: 'dgi',
  domain: 'dronacharya.info',
  established: 2006,
  location: 'Greater Noida, India'
};

export const DEFAULT_DEPARTMENTS = [
  {
    id: 'dept_aiml',
    org_id: 'org_dgi_01',
    name: 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
    code: 'AI & ML',
    hod_name: 'Priyanka Asthana (H.O.D.)',
    total_students: 0,
    faculty_count: 12
  }
];

export const DEFAULT_BATCHES = [
  {
    id: 'batch_aiml_2028',
    department_id: 'dept_aiml',
    name: 'AI & ML Department — Batch 2028',
    graduation_year: 2028,
    academic_year: '3rd Year',
    mentor_name: 'Prof. Mukesh Bhardwaj & Prof. Ankita Sharma',
    student_count: 0
  },
  {
    id: 'batch_aiml_2027',
    department_id: 'dept_aiml',
    name: 'AI & ML Department — Batch 2027',
    graduation_year: 2027,
    academic_year: '4th Year',
    mentor_name: 'Prof. Mukesh Bhardwaj & Prof. Ankita Sharma',
    student_count: 0
  },
  {
    id: 'batch_aiml_2029',
    department_id: 'dept_aiml',
    name: 'AI & ML Department — Batch 2029',
    graduation_year: 2029,
    academic_year: '2nd Year',
    mentor_name: 'Prof. Mukesh Bhardwaj & Prof. Ankita Sharma',
    student_count: 0
  },
  {
    id: 'batch_aiml_2030',
    department_id: 'dept_aiml',
    name: 'AI & ML Department — Batch 2030',
    graduation_year: 2030,
    academic_year: '1st Year',
    mentor_name: 'Prof. Mukesh Bhardwaj & Prof. Ankita Sharma',
    student_count: 0
  }
];

const INITIAL_STUDENTS = [];

const INITIAL_ASSIGNMENTS = [
  {
    id: 'asg_01',
    batch_id: 'batch_aiml_2028',
    title: 'Graph Neural Network Pre-Requisites & Traversal',
    description: 'Solve 4 core Graph DSA problems required for understanding Message Passing in Graph Neural Networks.',
    problem_titles: ['Clone Graph', 'Course Schedule II', 'Number of Islands', 'Pacific Atlantic Water Flow'],
    problem_ids: ['clone-graph', 'course-schedule-ii', 'number-of-islands', 'pacific-atlantic-water-flow'],
    due_date: '2026-12-28T23:59:59Z',
    created_by_name: 'Prof. Mukesh Bhardwaj',
    created_at: new Date().toISOString()
  },
  {
    id: 'asg_02',
    batch_id: 'batch_aiml_2028',
    title: 'Dynamic Programming for Sequence Models (NLP)',
    description: 'Implement String & Array DP algorithms for sequence alignment and token edit distances.',
    problem_titles: ['Edit Distance', 'Longest Common Subsequence', 'Word Break', 'Decode Ways'],
    problem_ids: ['edit-distance', 'longest-common-subsequence', 'word-break', 'decode-ways'],
    due_date: '2026-12-31T23:59:59Z',
    created_by_name: 'Prof. Ankita Sharma',
    created_at: new Date().toISOString()
  }
];

class AcademicDataService {
  constructor() {
    this.students = this._loadStudents();
    this.assignments = this._loadAssignments();
    this._isSyncingSupabase = false;
    this.syncState = 'IDLE'; // 'IDLE' | 'LOADING' | 'SYNCED' | 'SYNCED_EMPTY' | 'PARTIAL_FAILURE' | 'FAILED'
    this.lastSyncError = null;
    this.lastSyncedAt = null;
    this._recalculateRanks();
  }

  _emitUpdate() {
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dgi_academic_data_updated'));
    }
  }

  _sanitizeStudents(students) {
    if (!students || !Array.isArray(students)) return [];
    students.forEach(s => {
      if (s.metrics) {
        const cal = s.metrics.submission_calendar;
        if (cal) {
          const keys = Object.keys(cal);
          const isLegacyFake = keys.length > 50 && !keys.some(k => k.match(/^\d{10}$/) || k.match(/^\d{13}$/));
          if (isLegacyFake) {
            s.metrics.submission_calendar = {};
          }
        }
      }
    });
    return students;
  }

  _loadStudents() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACADEMIC_STUDENTS);
      const parsed = saved ? JSON.parse(saved) : INITIAL_STUDENTS;
      return this._sanitizeStudents(parsed);
    } catch (e) {
      return INITIAL_STUDENTS;
    }
  }

  _loadAssignments() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACADEMIC_ASSIGNMENTS);
      return saved ? JSON.parse(saved) : INITIAL_ASSIGNMENTS;
    } catch (e) {
      return INITIAL_ASSIGNMENTS;
    }
  }

  _saveStudents() {
    try {
      this._recalculateRanks();
      localStorage.setItem(STORAGE_KEY_ACADEMIC_STUDENTS, JSON.stringify(this.students));
    } catch (e) {
      console.error('Failed to save academic students');
    }
  }

  _saveAssignments() {
    try {
      localStorage.setItem(STORAGE_KEY_ACADEMIC_ASSIGNMENTS, JSON.stringify(this.assignments));
    } catch (e) {
      console.error('Failed to save academic assignments');
    }
  }

  _syncAvatarWithLocalStorage() {
    try {
      this.students.forEach(s => {
        const scopedKey = (s.user_id || s.id)
          ? `dgi_user_profile_${s.user_id || s.id}`
          : (s.email ? `dgi_user_profile_${s.email}` : null);
        if (!scopedKey) return;
        const storedProfileStr = localStorage.getItem(scopedKey);
        if (!storedProfileStr) return;
        const storedProfile = JSON.parse(storedProfileStr);
        if (storedProfile && storedProfile.avatar) {
          s.avatar = storedProfile.avatar;
        }
      });
    } catch (e) {}
  }

  clearLocalProfileSync() {
    this.students.forEach(s => {
      if (s.avatar && s.avatar.startsWith('data:image')) {
        s.avatar = '';
      }
    });
    this._saveStudents();
  }

  _recalculateRanks() {
    if (!this.students || !Array.isArray(this.students)) return;
    this._syncAvatarWithLocalStorage();
    this.students.sort((a, b) => {
      const solvedA = a.metrics?.total_solved || 0;
      const solvedB = b.metrics?.total_solved || 0;
      if (solvedB !== solvedA) return solvedB - solvedA;
      return (b.metrics?.contest_rating || 0) - (a.metrics?.contest_rating || 0);
    });
    this.students.forEach((s, idx) => {
      s.dept_rank = idx + 1;
    });
  }

  // ☁️ Persist a student record & metrics to Supabase tables (`academic_profiles` & `synced_coding_metrics`)
  async _persistStudentToSupabase(student) {
    if (!isSupabaseConfigured || !supabase || !student) return { ok: false, skipped: true };
    const userId = student.user_id || (UUID_REGEX.test(student.id || '') ? student.id : null);
    if (!userId) return { ok: false, skipped: true };

    try {
      const { error: profileErr } = await supabase.from('academic_profiles').upsert({
        user_id: userId,
        role: student.role || 'student',
        roll_number: student.roll_number || '',
        full_name: student.full_name || 'AI & ML Student',
        email: student.email || '',
        leetcode_username: student.leetcode_username || '',
        leetcode_verified: Boolean(student.leetcode_verified),
        github_username: student.github_username || '',
        github_verified: Boolean(student.github_verified),
        linkedin_username: student.linkedin_username || '',
        avatar_url: (student.avatar && student.avatar.length < 35000) ? student.avatar : '',
        batch_name: student.batch || 'Batch 2028',
        department_name: student.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
        status_tag: student.status_tag || 'Active',
        mentor_notes: student.mentor_notes || '',
        verification_code: student.verification_code || '',
        updated_at: new Date().toISOString()
      });

      const m = student.metrics || {};
      const lcSolvedArr = Array.isArray(m.lc_solved_problems)
        ? m.lc_solved_problems
        : (Array.isArray(m.solved_problems) && (student.leetcode_username || m.lc_synced)
          ? m.solved_problems
          : []);
      const { error: metricsErr } = await supabase.from('synced_coding_metrics').upsert({
        user_id: userId,
        total_solved: m.lc_total_solved !== undefined ? m.lc_total_solved : (m.total_solved || 0),
        easy_solved: m.easy_solved || 0,
        medium_solved: m.medium_solved || 0,
        hard_solved: m.hard_solved || 0,
        contest_rating: m.contest_rating || 0,
        current_streak: m.current_streak || 0,
        active_days_year: m.active_days_year || 0,
        submission_calendar: m.submission_calendar || {},
        github_calendar: m.github_calendar || {},
        github_commits_year: m.github_commits_year || 0,
        top_languages: Array.isArray(m.top_languages) ? m.top_languages : [],
        recent_repositories: m.recent_repositories || [],
        solved_problems: lcSolvedArr,
        last_synced_at: new Date().toISOString()
      });

      if (profileErr || metricsErr) {
        this.lastSyncError = (profileErr || metricsErr)?.message || 'Failed to persist student record';
        return { ok: false, error: profileErr || metricsErr };
      }
      return { ok: true };
    } catch (e) {
      this.lastSyncError = e?.message || 'Unexpected error persisting student to cloud';
      return { ok: false, error: e };
    }
  }

  // ☁️ Pull live cohort roster, coding metrics & assignments from Supabase
  async syncFromSupabase() {
    if (!isSupabaseConfigured || !supabase || this._isSyncingSupabase) {
      return this.students;
    }

    this._isSyncingSupabase = true;
    this.syncState = 'LOADING';
    const fetchStartedAt = Date.now();
    try {
      const [profilesRes, metricsRes, progressRes, assignmentsRes] = await Promise.allSettled([
        supabase.from('academic_profiles').select('*').eq('role', 'student'),
        supabase.from('synced_coding_metrics').select('*'),
        supabase.from('user_progress').select('user_id, solved_problems'),
        supabase.from('batch_assignments').select('*').order('created_at', { ascending: false })
      ]);

      const profilesError = profilesRes.status === 'rejected' ? profilesRes.reason : profilesRes.value?.error;
      const metricsError = metricsRes.status === 'rejected' ? metricsRes.reason : metricsRes.value?.error;

      const metricsByUserId = new Map();
      if (metricsRes.status === 'fulfilled' && !metricsRes.value?.error && Array.isArray(metricsRes.value?.data)) {
        metricsRes.value.data.forEach(row => {
          metricsByUserId.set(row.user_id, row);
        });
      }

      const progressByUserId = new Map();
      if (progressRes.status === 'fulfilled' && !progressRes.value?.error && Array.isArray(progressRes.value?.data)) {
        progressRes.value.data.forEach(row => {
          progressByUserId.set(row.user_id, row.solved_problems || []);
        });
      }

      if (profilesError) {
        this.syncState = 'FAILED';
        this.lastSyncError = profilesError?.message || 'Failed to fetch cohort profiles from Supabase';
      } else if (profilesRes.status === 'fulfilled' && Array.isArray(profilesRes.value?.data)) {
        if (profilesRes.value.data.length === 0) {
          // Authoritative empty cloud response: clear stale UUID-backed cached profiles while preserving local non-UUID drafts
          this.students = this.students.filter(s => !UUID_REGEX.test(String(s.user_id || s.id || '')));
          this._saveStudents();
          this.syncState = 'SYNCED_EMPTY';
        } else {
          profilesRes.value.data.forEach(profile => {
            const mRow = metricsByUserId.get(profile.user_id) || {};
            const metricsSolved = Array.isArray(mRow.solved_problems) ? mRow.solved_problems : [];
            const progressSolved = progressByUserId.get(profile.user_id) || [];
            const solvedArr = Array.from(new Set([...metricsSolved, ...progressSolved]));
            const totalSolved = mRow.total_solved !== undefined ? mRow.total_solved : solvedArr.length;

            this.registerOrSyncStudent(
              {
                id: profile.user_id,
                user_id: profile.user_id,
                name: profile.full_name,
                email: profile.email,
                roll_number: profile.roll_number,
                batch: profile.batch_name || 'Batch 2028',
                department: profile.department_name || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
                avatar: profile.avatar_url || '',
                leetcode_username: profile.leetcode_username || '',
                github_username: profile.github_username || '',
                linkedin_username: profile.linkedin_username || '',
                status_tag: profile.status_tag || 'Active',
                mentor_notes: profile.mentor_notes || ''
              },
              {
                lc_synced: Boolean(profile.leetcode_username || mRow.total_solved),
                lc_total_solved: mRow.total_solved !== undefined ? mRow.total_solved : metricsSolved.length,
                lc_solved_problems: metricsSolved,
                manual_solved_problems: progressSolved,
                total_solved: totalSolved,
                easy_solved: mRow.easy_solved || 0,
                medium_solved: mRow.medium_solved || 0,
                hard_solved: mRow.hard_solved || 0,
                contest_rating: mRow.contest_rating || 0,
                current_streak: mRow.current_streak || 0,
                active_days_year: mRow.active_days_year || 0,
                submission_calendar: mRow.submission_calendar || {},
                github_calendar: mRow.github_calendar || {},
                github_commits_year: mRow.github_commits_year || 0,
                recent_repositories: mRow.recent_repositories || [],
                top_languages: Array.isArray(mRow.top_languages) ? mRow.top_languages : [],
                solved_problems: solvedArr
              },
              { skipCloudPersist: true }
            );
          });
          this.syncState = metricsError ? 'PARTIAL_FAILURE' : 'SYNCED';
        }
        this.lastSyncedAt = new Date().toISOString();
      }

      if (assignmentsRes.status === 'fulfilled' && !assignmentsRes.value?.error && Array.isArray(assignmentsRes.value?.data)) {
        const cloudAssignments = assignmentsRes.value.data.map(a => {
          let rawDesc = a.description || '';
          let parsedBatchId = a.batch_key || a.batch_id || 'batch_aiml_2028';
          const batchTagMatch = rawDesc.match(/^\[batch:(batch_aiml_\d{4}|all)\]\s*/i);
          if (batchTagMatch) {
            parsedBatchId = batchTagMatch[1];
            rawDesc = rawDesc.slice(batchTagMatch[0].length);
          }
          if (!String(parsedBatchId).startsWith('batch_aiml_') && parsedBatchId !== 'all') {
            parsedBatchId = 'batch_aiml_2028';
          }
          return {
            id: a.id,
            batch_id: parsedBatchId,
            title: a.title,
            description: rawDesc,
            problem_titles: Array.isArray(a.problem_ids) ? a.problem_ids : [],
            problem_ids: Array.isArray(a.problem_ids) ? a.problem_ids.map(slugifyProblemTitle) : [],
            due_date: a.due_date,
            created_by_name: a.created_by_name || 'AI & ML Faculty Mentor',
            created_at: a.created_at
          };
        });
        // Retain only non-UUID (local-only) assignments and replace UUID-backed rows with authoritative cloud list
        // Also retain freshly published assignments whose created_at was at/after fetch start
        const localOnlyAssignments = this.assignments.filter(x =>
          !UUID_REGEX.test(String(x.id || '')) ||
          (x.created_at && Date.parse(x.created_at) >= fetchStartedAt)
        );
        const reconciledById = new Map();
        cloudAssignments.forEach(ca => reconciledById.set(ca.id, ca));
        localOnlyAssignments.forEach(la => {
          if (!reconciledById.has(la.id)) {
            reconciledById.set(la.id, la);
          }
        });
        this.assignments = Array.from(reconciledById.values());
        this._saveAssignments();
      }

      this._emitUpdate();
    } catch (e) {
      // Ignore network errors in offline/local mode
    } finally {
      this._isSyncingSupabase = false;
    }

    return this.students;
  }

  // API Methods
  getStudents() {
    this._recalculateRanks();
    return this.students;
  }

  getStudentsByBatch(batchId = 'batch_aiml_2028') {
    this._recalculateRanks();
    if (!batchId || batchId === 'all') return this.students;
    return this.students.filter(s => {
      if (s.batch_id === batchId) return true;
      const year = batchId.match(/\d{4}/)?.[0];
      if (year && s.batch && s.batch.includes(year)) return true;
      return false;
    });
  }

  getStudentByRoll(rollNumber) {
    this._recalculateRanks();
    if (!rollNumber || this.students.length === 0) return null;
    return this.students.find(s => s.roll_number?.toLowerCase() === rollNumber?.toLowerCase()) || null;
  }

  getStudentForUser(user) {
    this._recalculateRanks();
    if (!user || this.students.length === 0) return null;
    if (user.id) {
      const byId = this.students.find(s => s.id === user.id || s.user_id === user.id);
      if (byId) return byId;
    }
    if (user.email) {
      const byEmail = this.students.find(s => s.email?.toLowerCase() === user.email.toLowerCase());
      if (byEmail) return byEmail;
    }
    if (user.roll_number) {
      const byRoll = this.students.find(s => {
        if (s.roll_number?.toLowerCase() !== user.roll_number.toLowerCase()) return false;
        if (user.id && UUID_REGEX.test(user.id) && s.user_id && s.user_id !== user.id) return false;
        return true;
      });
      if (byRoll) return byRoll;
    }
    return null;
  }

  // ⚡ 100% Dynamic Department Analytics
  getDepartmentSummary(deptId = 'dept_aiml') {
    this._recalculateRanks();
    const totalEnrolled = this.students.length;
    const totalSolvedSum = this.students.reduce((acc, s) => acc + (s.metrics?.total_solved || 0), 0);
    const avgSolved = totalEnrolled > 0 ? Math.round(totalSolvedSum / totalEnrolled) : 0;
    const activeStreakCount = this.students.filter(s => (s.metrics?.current_streak || 0) > 0).length;
    const streakRate = totalEnrolled > 0 ? Math.round((activeStreakCount / totalEnrolled) * 100) : 0;

    // Tier-1 Ready: Solved 200+ problems
    const tier1ReadyCount = this.students.filter(s => (s.metrics?.total_solved || 0) >= 200).length;

    const topStudent = this.students[0];
    const topPerformerText = topStudent ? `${topStudent.full_name} (#${topStudent.dept_rank || 1} Rank)` : 'N/A';

    return {
      department_name: 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
      total_enrolled: totalEnrolled,
      faculty_count: 12,
      active_streak_rate: streakRate,
      avg_solved_per_student: avgSolved,
      top_performer: topPerformerText,
      tier1_ready_count: tier1ReadyCount
    };
  }

  getAssignments(batchId = 'batch_aiml_2028') {
    return this.assignments.filter(a => !batchId || batchId === 'all' || a.batch_id === batchId || a.batch_id === 'all');
  }

  // Compute per-student and cohort-wide assignment completion
  getAssignmentCompletionForStudent(assignment, student) {
    if (!assignment) return { solvedCount: 0, totalCount: 0, pct: 0, solvedMap: {} };
    const titles = assignment.problem_titles || [];
    const totalCount = titles.length;
    if (totalCount === 0) return { solvedCount: 0, totalCount: 0, pct: 0, solvedMap: {} };

    const solvedSet = new Set(student?.metrics?.solved_problems || []);
    try {
      const localRaw = localStorage.getItem('algovault_solved_problems');
      if (localRaw && (!student || student.metrics?.solved_problems === undefined)) {
        JSON.parse(localRaw).forEach(s => solvedSet.add(s));
      }
    } catch (e) {}

    let solvedCount = 0;
    const solvedMap = {};
    titles.forEach(title => {
      const slug = slugifyProblemTitle(title);
      const isDone = solvedSet.has(slug) || solvedSet.has(title);
      solvedMap[title] = isDone;
      if (isDone) solvedCount++;
    });

    return {
      solvedCount,
      totalCount,
      pct: Math.round((solvedCount / totalCount) * 100),
      solvedMap
    };
  }

  // 🔄 Automatic Dynamic Registration & Live Sync
  registerOrSyncStudent(user, metrics = {}, options = {}) {
    if (!user) return null;
    if (user.role && ['faculty', 'professor', 'hod', 'org_admin', 'superadmin'].includes(user.role)) {
      return null;
    }

    const email = (user.email || `${user.username || 'student'}@dgi.edu.in`).trim();
    const hasLcInput = ('leetcode_username' in user) || ('leetcodeHandle' in user);
    const hasGhInput = ('github_username' in user) || ('githubHandle' in user);

    let avatarPic = user.avatar || '';
    let lcHandle = user.leetcode_username || user.leetcodeHandle || '';
    let ghHandle = user.github_username || user.githubHandle || '';

    try {
      const scopedKey = user.id ? `dgi_user_profile_${user.id}` : (user.email ? `dgi_user_profile_${user.email}` : null);
      const storedProfileStr = scopedKey ? localStorage.getItem(scopedKey) : null;
      if (storedProfileStr) {
        const storedProfile = JSON.parse(storedProfileStr);
        if (storedProfile?.avatar) avatarPic = storedProfile.avatar;
        if (!hasLcInput && (storedProfile?.leetcodeHandle || storedProfile?.leetcode)) {
          lcHandle = storedProfile.leetcodeHandle || storedProfile.leetcode;
        }
        if (!hasGhInput && (storedProfile?.githubHandle || storedProfile?.github)) {
          ghHandle = storedProfile.githubHandle || storedProfile.github;
        }
      }
    } catch (e) {}

    const inputRoll = (user.roll_number || user.rollNumber || '').trim();
    let existing = null;
    if (user.id) {
      existing = this.students.find(s => s.id === user.id || s.user_id === user.id) || null;
    }
    if (!existing && email) {
      existing = this.students.find(s => s.email?.toLowerCase() === email.toLowerCase()) || null;
    }
    if (!existing && inputRoll) {
      existing = this.students.find(s => {
        if (s.roll_number?.toLowerCase() !== inputRoll.toLowerCase()) return false;
        if (user.id && UUID_REGEX.test(user.id) && s.user_id && s.user_id !== user.id) return false;
        return true;
      }) || null;
    }

    const mapBatchToId = (batchLabel) => {
      if (!batchLabel) return 'batch_aiml_2028';
      if (batchLabel.includes('2027')) return 'batch_aiml_2027';
      if (batchLabel.includes('2029')) return 'batch_aiml_2029';
      if (batchLabel.includes('2030')) return 'batch_aiml_2030';
      return 'batch_aiml_2028';
    };

    if (existing) {
      if (user.id && UUID_REGEX.test(user.id)) existing.user_id = user.id;
      if (user.name || user.full_name) existing.full_name = user.name || user.full_name;
      if (inputRoll && inputRoll !== '2028-AIML-001') existing.roll_number = inputRoll;
      if (user.batch) {
        existing.batch = user.batch;
        existing.batch_id = mapBatchToId(user.batch);
      }
      if (user.department) existing.department = user.department;
      existing.avatar = avatarPic || existing.avatar || '';
      if (hasLcInput) {
        existing.leetcode_username = lcHandle;
        existing.leetcode_verified = Boolean(lcHandle);
      } else if (lcHandle) {
        existing.leetcode_username = lcHandle;
        existing.leetcode_verified = true;
      }
      if (hasGhInput) {
        existing.github_username = ghHandle;
        existing.github_verified = Boolean(ghHandle);
      } else if (ghHandle) {
        existing.github_username = ghHandle;
        existing.github_verified = true;
      }
      if (user.linkedin_username) existing.linkedin_username = user.linkedin_username;
      if (user.status_tag) existing.status_tag = user.status_tag;
      if (user.mentor_notes) existing.mentor_notes = user.mentor_notes;

      const isTrackerUpdate = options.source === 'tracker';
      const prevMetrics = existing.metrics || {};

      // Separate synced LeetCode slugs from manual tracker slugs so unchecking a manual problem removes it while preserving synced LeetCode slugs
      const prevLcSlugs = Array.isArray(prevMetrics.lc_solved_problems)
        ? prevMetrics.lc_solved_problems
        : (Array.isArray(prevMetrics.manual_solved_problems)
          ? (prevMetrics.solved_problems || []).filter(s => !prevMetrics.manual_solved_problems.includes(s))
          : (prevMetrics.lc_synced ? (prevMetrics.solved_problems || []) : []));

      const nextLcSlugs = isTrackerUpdate
        ? prevLcSlugs
        : (Array.isArray(metrics.lc_solved_problems)
          ? metrics.lc_solved_problems
          : (metrics.lc_synced ? (metrics.solved_problems || prevLcSlugs) : prevLcSlugs));

      const nextManualSlugs = isTrackerUpdate
        ? (Array.isArray(metrics.solved_problems) ? metrics.solved_problems : [])
        : (Array.isArray(metrics.manual_solved_problems)
          ? metrics.manual_solved_problems
          : (Array.isArray(prevMetrics.manual_solved_problems) ? prevMetrics.manual_solved_problems : []));

      const mergedSolvedProblems = isTrackerUpdate
        ? Array.from(new Set([...nextLcSlugs, ...nextManualSlugs]))
        : (metrics.solved_problems !== undefined
          ? metrics.solved_problems
          : Array.from(new Set([...nextLcSlugs, ...nextManualSlugs])));

      const lcTotalBaseline = isTrackerUpdate
        ? (prevMetrics.lc_total_solved ?? (prevMetrics.lc_synced ? (prevMetrics.total_solved || 0) : prevLcSlugs.length))
        : (metrics.lc_total_solved ?? (metrics.lc_synced ? (metrics.total_solved ?? nextLcSlugs.length) : (prevMetrics.lc_total_solved ?? 0)));

      // Protect synced LeetCode profile counts from being overwritten by a lower manual checkbox count in useUserTracker
      const preserveSyncedCounts = isTrackerUpdate && (
        Boolean(prevMetrics.lc_synced) ||
        Boolean(prevMetrics.lc_total_solved && prevMetrics.lc_total_solved > 0) ||
        nextLcSlugs.length > 0
      );

      const nextTotalSolved = preserveSyncedCounts
        ? Math.max(lcTotalBaseline, metrics.total_solved || 0, mergedSolvedProblems.length)
        : (metrics.total_solved !== undefined ? metrics.total_solved : (prevMetrics.total_solved || 0));

      const nextEasySolved = preserveSyncedCounts
        ? Math.max(prevMetrics.easy_solved || 0, metrics.easy_solved || 0)
        : (metrics.easy_solved !== undefined ? metrics.easy_solved : (prevMetrics.easy_solved || 0));

      const nextMediumSolved = preserveSyncedCounts
        ? Math.max(prevMetrics.medium_solved || 0, metrics.medium_solved || 0)
        : (metrics.medium_solved !== undefined ? metrics.medium_solved : (prevMetrics.medium_solved || 0));

      const nextHardSolved = preserveSyncedCounts
        ? Math.max(prevMetrics.hard_solved || 0, metrics.hard_solved || 0)
        : (metrics.hard_solved !== undefined ? metrics.hard_solved : (prevMetrics.hard_solved || 0));

      existing.metrics = {
        ...prevMetrics,
        ...metrics,
        lc_total_solved: lcTotalBaseline,
        lc_solved_problems: nextLcSlugs,
        manual_solved_problems: nextManualSlugs,
        total_solved: nextTotalSolved,
        easy_solved: nextEasySolved,
        medium_solved: nextMediumSolved,
        hard_solved: nextHardSolved,
        contest_rating: metrics.contest_rating ?? prevMetrics.contest_rating ?? 0,
        current_streak: metrics.current_streak !== undefined ? metrics.current_streak : (prevMetrics.current_streak || 0),
        submission_calendar: metrics.submission_calendar || prevMetrics.submission_calendar || {},
        github_calendar: metrics.github_calendar || prevMetrics.github_calendar || {},
        github_commits_year: metrics.github_commits_year !== undefined ? metrics.github_commits_year : (prevMetrics.github_commits_year || 0),
        recent_repositories: metrics.recent_repositories || prevMetrics.recent_repositories || [],
        top_languages: metrics.top_languages || prevMetrics.top_languages || [],
        solved_problems: mergedSolvedProblems
      };
      this._saveStudents();
      this._emitUpdate();
      if (!options.skipCloudPersist) {
        this._persistStudentToSupabase(existing);
      }
      return existing;
    } else {
      const newRank = this.students.length + 1;
      const fallbackRoll = `2028-AIML-0${newRank < 10 ? '0' + newRank : newRank}`;
      const assignedRoll = inputRoll || fallbackRoll;
      const totalSolved = metrics.total_solved || 0;

      const newStudent = {
        id: user.id || ('stu_' + Date.now() + '_' + newRank),
        user_id: (user.id && UUID_REGEX.test(user.id)) ? user.id : null,
        dept_rank: newRank,
        roll_number: assignedRoll,
        full_name: user.full_name || user.name || user.username || 'AI & ML Student',
        email: email,
        avatar: avatarPic,
        batch: user.batch || 'Batch 2028',
        batch_id: mapBatchToId(user.batch),
        department: user.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
        department_id: 'dept_aiml',
        role: 'student',
        leetcode_username: lcHandle,
        leetcode_verified: !!lcHandle,
        github_username: ghHandle,
        github_verified: !!ghHandle,
        linkedin_username: user.linkedin_username || '',
        verification_code: `DGI-AIML-${newRank}`,
        status_tag: user.status_tag || 'Active',
        mentor_notes: user.mentor_notes || 'Enrolled in AI & ML Department Cohort.',
        metrics: {
          lc_synced: Boolean(metrics.lc_synced),
          lc_total_solved: (lcHandle || metrics.lc_synced) ? totalSolved : 0,
          lc_solved_problems: (lcHandle || metrics.lc_synced) ? (metrics.solved_problems || []) : [],
          manual_solved_problems: (!lcHandle && !metrics.lc_synced) ? (metrics.solved_problems || []) : [],
          total_solved: totalSolved,
          easy_solved: metrics.easy_solved !== undefined ? metrics.easy_solved : 0,
          medium_solved: metrics.medium_solved !== undefined ? metrics.medium_solved : 0,
          hard_solved: metrics.hard_solved !== undefined ? metrics.hard_solved : 0,
          contest_rating: metrics.contest_rating ?? 0,
          current_streak: metrics.current_streak || 0,
          active_days_year: metrics.active_days_year || 0,
          submission_calendar: metrics.submission_calendar || {},
          github_calendar: metrics.github_calendar || {},
          github_commits_year: metrics.github_commits_year || 0,
          recent_repositories: metrics.recent_repositories || [],
          top_languages: Array.isArray(metrics.top_languages) ? metrics.top_languages : [],
          solved_problems: metrics.solved_problems || []
        }
      };
      this.students.push(newStudent);
      this._saveStudents();
      this._emitUpdate();
      if (!options.skipCloudPersist) {
        this._persistStudentToSupabase(newStudent);
      }
      return newStudent;
    }
  }

  updateStudentHandles(rollNumber, { new_roll_number, batch, leetcode_username, github_username, linkedin_username, avatar, user_id, email }) {
    const idx = this.students.findIndex(s =>
      (user_id && (s.user_id === user_id || s.id === user_id)) ||
      (rollNumber && s.roll_number?.toLowerCase() === rollNumber?.toLowerCase()) ||
      (email && s.email?.toLowerCase() === email?.toLowerCase())
    );
    if (idx !== -1) {
      const nextRoll = (new_roll_number && new_roll_number.trim()) ? new_roll_number.trim().toUpperCase() : this.students[idx].roll_number;
      const conflictingStudent = this.students.find((s, i) =>
        i !== idx && nextRoll && s.roll_number?.toLowerCase() === nextRoll.toLowerCase()
      );
      if (conflictingStudent) {
        return { error: `Roll number ${nextRoll} is already assigned to another student.` };
      }

      const nextLc = leetcode_username !== undefined ? leetcode_username : this.students[idx].leetcode_username;
      const nextGh = github_username !== undefined ? github_username : this.students[idx].github_username;
      const nextBatch = batch || this.students[idx].batch || 'Batch 2028';
      const nextBatchId = nextBatch.includes('2027')
        ? 'batch_aiml_2027'
        : nextBatch.includes('2029')
          ? 'batch_aiml_2029'
          : nextBatch.includes('2030')
            ? 'batch_aiml_2030'
            : 'batch_aiml_2028';

      this.students[idx] = {
        ...this.students[idx],
        roll_number: nextRoll,
        batch: nextBatch,
        batch_id: nextBatchId,
        avatar: avatar || this.students[idx].avatar || '',
        leetcode_username: nextLc,
        github_username: nextGh,
        linkedin_username: linkedin_username !== undefined ? linkedin_username : this.students[idx].linkedin_username,
        leetcode_verified: !!(nextLc && nextLc.trim()),
        github_verified: !!(nextGh && nextGh.trim())
      };
      this._saveStudents();
      this._emitUpdate();
      this._persistStudentToSupabase(this.students[idx]);
      return this.students[idx];
    }
    return null;
  }

  async updateStudentEvaluation(rollNumber, { mentor_notes, status_tag }) {
    const idx = this.students.findIndex(s => s.roll_number?.toLowerCase() === rollNumber?.toLowerCase());
    if (idx !== -1) {
      if (mentor_notes !== undefined) this.students[idx].mentor_notes = mentor_notes;
      if (status_tag !== undefined) this.students[idx].status_tag = status_tag;
      this._saveStudents();
      this._emitUpdate();

      const student = this.students[idx];
      const userId = student.user_id || (UUID_REGEX.test(student.id || '') ? student.id : null);
      if (isSupabaseConfigured && supabase && userId) {
        try {
          const { error } = await supabase
            .from('academic_profiles')
            .update({
              mentor_notes: student.mentor_notes || '',
              status_tag: student.status_tag || 'Active',
              updated_at: new Date().toISOString()
            })
            .eq('user_id', userId);
          if (error) {
            await this._persistStudentToSupabase(student);
          }
        } catch (e) {
          await this._persistStudentToSupabase(student);
        }
      }
      return this.students[idx];
    }
    return null;
  }

  async toggleAssignmentProblemForStudent(rollNumber, problemTitle) {
    const idx = this.students.findIndex(s => s.roll_number?.toLowerCase() === rollNumber?.toLowerCase());
    if (idx === -1 || !problemTitle) return null;

    const student = this.students[idx];
    const slug = slugifyProblemTitle(problemTitle);
    const prevMetrics = student.metrics || {};
    const currentSolved = new Set(prevMetrics.solved_problems || []);
    const wasSolved = currentSolved.has(slug) || currentSolved.has(problemTitle);

    if (wasSolved) {
      currentSolved.delete(slug);
      currentSolved.delete(problemTitle);
    } else {
      currentSolved.add(slug);
    }

    const updatedSolvedArr = Array.from(currentSolved);
    const hasSyncedLeetCodeBaseline = Boolean(prevMetrics.lc_synced || student.leetcode_username) && (prevMetrics.lc_total_solved || 0) > 0;
    const lcBaseline = hasSyncedLeetCodeBaseline ? (prevMetrics.lc_total_solved || 0) : 0;

    student.metrics = {
      ...prevMetrics,
      solved_problems: updatedSolvedArr,
      total_solved: Math.max(lcBaseline, updatedSolvedArr.length)
    };

    this._saveStudents();
    this._emitUpdate();
    await this._persistStudentToSupabase(student);
    return student;
  }

  async syncLiveStudentProfile(rollNumber, handles = {}, options = {}) {
    const lookupUserId = options.user_id || handles.user_id;
    const lookupEmail = options.email || handles.email;
    const idx = this.students.findIndex(s =>
      (lookupUserId && (s.user_id === lookupUserId || s.id === lookupUserId)) ||
      (lookupEmail && s.email?.toLowerCase() === lookupEmail.toLowerCase()) ||
      (rollNumber && s.roll_number?.toLowerCase() === rollNumber?.toLowerCase())
    );
    if (idx === -1) return null;

    const student = this.students[idx];
    const lcHandle = handles.leetcode_username !== undefined ? handles.leetcode_username : student.leetcode_username;
    const ghHandle = handles.github_username !== undefined ? handles.github_username : student.github_username;
    const liHandle = handles.linkedin_username !== undefined ? handles.linkedin_username : student.linkedin_username;

    student.leetcode_username = lcHandle || '';
    student.github_username = ghHandle || '';
    student.linkedin_username = liHandle || '';
    student.leetcode_verified = !!lcHandle;
    student.github_verified = !!ghHandle;

    try {
      const syncResult = await profileSyncService.fetchCompleteStudentProfile(lcHandle, ghHandle, options);
      const lcData = syncResult.leetcode;
      const ghData = syncResult.github;
      const nowIso = new Date().toISOString();

      if (lcData) {
        const nextLcSlugs = Array.from(new Set([
          ...(student.metrics?.lc_solved_problems || []),
          ...(lcData.recentAcSlugs || [])
        ]));
        const mergedSolvedSlugs = new Set([
          ...(student.metrics?.solved_problems || []),
          ...nextLcSlugs
        ]);
        student.metrics = {
          ...student.metrics,
          lc_synced: true,
          lc_total_solved: lcData.totalSolved || 0,
          lc_solved_problems: nextLcSlugs,
          last_synced_at: nowIso,
          total_solved: Math.max(lcData.totalSolved || 0, mergedSolvedSlugs.size),
          easy_solved: lcData.easySolved || 0,
          medium_solved: lcData.mediumSolved || 0,
          hard_solved: lcData.hardSolved || 0,
          ranking: lcData.ranking ?? null,
          contest_rating: lcData.contestRating || 0,
          current_streak: lcData.currentStreak !== undefined ? lcData.currentStreak : 0,
          active_days_year: lcData.activeDays || 0,
          submission_calendar: lcData.submissionCalendar || {},
          solved_problems: Array.from(mergedSolvedSlugs)
        };
      }

      if (ghData) {
        student.metrics = {
          ...student.metrics,
          last_synced_at: nowIso,
          github_calendar: ghData.githubCalendar && Object.keys(ghData.githubCalendar).length > 0
            ? ghData.githubCalendar
            : (student.metrics?.github_calendar || {}),
          github_years_total: ghData.githubYearsTotal && Object.keys(ghData.githubYearsTotal).length > 0
            ? ghData.githubYearsTotal
            : (student.metrics?.github_years_total || {}),
          github_commits_all_time: ghData.githubCommitsAllTime || ghData.githubCommitsYear || (student.metrics?.github_commits_all_time || 0),
          github_commits_year: ghData.githubCommitsYear !== undefined ? ghData.githubCommitsYear : (student.metrics?.github_commits_year || 0),
          recent_repositories: ghData.recentRepositories && ghData.recentRepositories.length > 0
            ? ghData.recentRepositories
            : (student.metrics?.recent_repositories || []),
          top_languages: ghData.topLanguages && ghData.topLanguages.length > 0
            ? ghData.topLanguages
            : (student.metrics?.top_languages || [])
        };
      }

      const leetcodeOk = !lcHandle || Boolean(lcData);
      const githubOk = !ghHandle || Boolean(ghData);
      const anySynced = Boolean(lcData || ghData);
      student.lastSyncStatus = {
        leetcodeOk,
        githubOk,
        anySynced,
        syncedAt: nowIso
      };

      this._saveStudents();
      this._emitUpdate();
      await this._persistStudentToSupabase(student);
      return student;
    } catch (e) {
      student.lastSyncStatus = {
        leetcodeOk: false,
        githubOk: false,
        anySynced: false,
        error: e?.message || 'Profile sync error'
      };
      return student;
    }
  }

  // 🔄 Sync all cohort students in controlled batches of 3 (prevents rate-limit spikes)
  async syncAllCohortProfiles(options = { forceRefresh: false }) {
    await this.syncFromSupabase();
    const targetStudents = this.students.filter(s => s.leetcode_username || s.github_username);
    const chunkSize = 3;
    let syncedCount = 0;
    let failedCount = 0;

    for (let i = 0; i < targetStudents.length; i += chunkSize) {
      const batch = targetStudents.slice(i, i + chunkSize);
      const results = await Promise.allSettled(
        batch.map(st =>
          this.syncLiveStudentProfile(
            st.roll_number,
            {
              leetcode_username: st.leetcode_username,
              github_username: st.github_username,
              linkedin_username: st.linkedin_username
            },
            options
          )
        )
      );
      results.forEach(r => {
        if (r.status === 'fulfilled' && r.value && r.value.lastSyncStatus?.anySynced !== false) {
          syncedCount++;
        } else {
          failedCount++;
        }
      });
      if (typeof options.onProgress === 'function') {
        options.onProgress(syncedCount + failedCount, targetStudents.length);
      }
      // Pace batch requests slightly when syncing large cohorts (e.g. 60 students) to prevent upstream 429 burst blocks
      if (i + chunkSize < targetStudents.length && typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 180));
      }
    }

    this._recalculateRanks();
    this._emitUpdate();
    return { students: this.students, syncedCount, failedCount, total: targetStudents.length };
  }

  async createAssignment(assignmentData) {
    const titles = Array.isArray(assignmentData.problem_titles) ? assignmentData.problem_titles : [];
    const localId = 'asg_' + Date.now();
    const targetBatchId = assignmentData.batch_id || 'batch_aiml_2028';
    const newAsg = {
      id: localId,
      ...assignmentData,
      batch_id: targetBatchId,
      problem_titles: titles,
      problem_ids: titles.map(slugifyProblemTitle),
      created_by_name: assignmentData.created_by_name || 'AI & ML Faculty Mentor',
      created_at: new Date().toISOString()
    };
    this.assignments.unshift(newAsg);
    this._saveAssignments();
    this._emitUpdate();

    if (isSupabaseConfigured && supabase) {
      try {
        const dueIso = newAsg.due_date || new Date(Date.now() + 7 * 86400000).toISOString();
        let { data, error } = await supabase.from('batch_assignments').insert({
          title: newAsg.title,
          description: newAsg.description || '',
          batch_key: targetBatchId,
          created_by_name: newAsg.created_by_name,
          problem_ids: titles,
          due_date: dueIso
        }).select().single();

        if (error) {
          // Fallback if remote schema has not yet added batch_key / created_by_name columns
          const fallbackRes = await supabase.from('batch_assignments').insert({
            title: newAsg.title,
            description: `[batch:${targetBatchId}] ${newAsg.description || ''}`.trim(),
            problem_ids: titles,
            due_date: dueIso
          }).select().single();
          data = fallbackRes.data;
          error = fallbackRes.error;
        }

        if (!error && data?.id) {
          const item = this.assignments.find(a => a.id === localId);
          if (item) item.id = data.id;
          this._saveAssignments();
          this._emitUpdate();
        }
      } catch (err) {}
    }

    return newAsg;
  }

  async deleteAssignment(assignmentId) {
    if (!assignmentId) return false;
    const previousAssignments = [...this.assignments];
    this.assignments = this.assignments.filter(a => a.id !== assignmentId);
    this._saveAssignments();
    this._emitUpdate();

    if (isSupabaseConfigured && supabase && UUID_REGEX.test(String(assignmentId))) {
      try {
        const { error } = await supabase.from('batch_assignments').delete().eq('id', assignmentId);
        if (error) {
          this.assignments = previousAssignments;
          this._saveAssignments();
          this._emitUpdate();
          return false;
        }
      } catch (e) {
        this.assignments = previousAssignments;
        this._saveAssignments();
        this._emitUpdate();
        return false;
      }
    }
    return true;
  }

  exportBatchToCSV(batchId = 'all') {
    try {
      this._recalculateRanks();
      const dataToExport = batchId === 'all' ? this.students : this.getStudentsByBatch(batchId);
      const headers = [
        'Roll Number',
        'Full Name',
        'Batch',
        'Email',
        'LeetCode Handle',
        'GitHub Handle',
        'LinkedIn Handle',
        'Rank',
        'Total Solved',
        'Easy Solved',
        'Medium Solved',
        'Hard Solved',
        'Daily Streak',
        'Contest Rating',
        'GitHub Commits (Year)',
        'Status',
        'Mentor Notes'
      ];
      const rows = dataToExport.map(s => [
        sanitizeCsvCell(s.roll_number),
        sanitizeCsvCell(s.full_name),
        sanitizeCsvCell(s.batch || 'Batch 2028'),
        sanitizeCsvCell(s.email),
        sanitizeCsvCell(s.leetcode_username || 'N/A'),
        sanitizeCsvCell(s.github_username || 'N/A'),
        sanitizeCsvCell(s.linkedin_username || 'N/A'),
        sanitizeCsvCell(`#${s.dept_rank || 1}`),
        s.metrics?.total_solved || 0,
        s.metrics?.easy_solved || 0,
        s.metrics?.medium_solved || 0,
        s.metrics?.hard_solved || 0,
        s.metrics?.current_streak || 0,
        s.metrics?.contest_rating || 0,
        s.metrics?.github_commits_year || 0,
        sanitizeCsvCell(s.status_tag || 'Active'),
        sanitizeCsvCell(s.mentor_notes || '')
      ]);

      const csvBody = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `AIML_Department_Roster_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return csvBody;
    } catch (e) {
      console.error('Failed to export CSV');
      return '';
    }
  }

  // Client-side preset credential login is disabled; Faculty/H.O.D. authentication requires Supabase Auth email/password.
  authenticateAcademicUser() {
    return null;
  }
}

export const academicDataService = new AcademicDataService();
