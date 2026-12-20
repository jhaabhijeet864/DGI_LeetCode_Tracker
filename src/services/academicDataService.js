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

const DEFAULT_PASSCODE =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_ACADEMIC_PORTAL_PASSCODE)
    ? import.meta.env.VITE_ACADEMIC_PORTAL_PASSCODE
    : 'Dgign@123';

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

// 🔒 Official Institutional Authorized Accounts
export const PRESET_ACADEMIC_CREDENTIALS = [
  {
    username: 'mukesh_bhardwaj',
    aliases: ['mukesh bhardwaj', 'mukesh.bhardwaj', 'mukesh'],
    password: DEFAULT_PASSCODE,
    name: 'Mukesh Bhardwaj',
    role: 'faculty',
    title: 'Faculty Mentor — AI & ML Department',
    department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)'
  },
  {
    username: 'ankita_sharma',
    aliases: ['ankita sharma', 'ankita.sharma', 'ankita'],
    password: DEFAULT_PASSCODE,
    name: 'Ankita Sharma',
    role: 'faculty',
    title: 'Faculty Mentor — AI & ML Department',
    department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)'
  },
  {
    username: 'priyanka_asthana',
    aliases: ['priyanka asthana', 'priyanka.asthana', 'priyanka'],
    password: DEFAULT_PASSCODE,
    name: 'Priyanka Asthana',
    role: 'hod',
    title: 'Head of Department — AI & ML',
    department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)'
  }
];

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
      const storedProfileStr = localStorage.getItem('dgi_user_profile_data');
      if (storedProfileStr) {
        const storedProfile = JSON.parse(storedProfileStr);
        if (storedProfile && storedProfile.avatar) {
          const matchRoll = (storedProfile.rollNumber || '').trim().toLowerCase();
          const matchName = (storedProfile.name || '').trim().toLowerCase();

          if (matchRoll || matchName) {
            this.students.forEach(s => {
              const isRollMatch = matchRoll && s.roll_number?.toLowerCase() === matchRoll;
              const isNameMatch = matchName && s.full_name?.toLowerCase() === matchName;

              if (isRollMatch || isNameMatch) {
                s.avatar = storedProfile.avatar;
                if (storedProfile.leetcodeHandle || storedProfile.leetcode) {
                  s.leetcode_username = storedProfile.leetcodeHandle || storedProfile.leetcode;
                  s.leetcode_verified = true;
                }
                if (storedProfile.githubHandle || storedProfile.github) {
                  s.github_username = storedProfile.githubHandle || storedProfile.github;
                  s.github_verified = true;
                }
              }
            });
          }
        }
      }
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
    if (!isSupabaseConfigured || !supabase || !student) return;
    const userId = student.user_id || (UUID_REGEX.test(student.id || '') ? student.id : null);
    if (!userId) return;

    try {
      await supabase.from('academic_profiles').upsert({
        user_id: userId,
        role: student.role || 'student',
        roll_number: student.roll_number || '',
        full_name: student.full_name || 'AI & ML Student',
        email: student.email || '',
        leetcode_username: student.leetcode_username || '',
        leetcode_verified: !!(student.leetcode_username && student.leetcode_username.trim()),
        github_username: student.github_username || '',
        github_verified: !!(student.github_username && student.github_username.trim()),
        linkedin_username: student.linkedin_username || '',
        avatar_url: (student.avatar && student.avatar.length < 35000) ? student.avatar : '',
        batch_name: student.batch || 'Batch 2028',
        department_name: student.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
        status_tag: student.status_tag || 'Active',
        mentor_notes: student.mentor_notes || '',
        verification_code: student.verification_code || 'DGI-AIML-01',
        updated_at: new Date().toISOString()
      });

      const m = student.metrics || {};
      await supabase.from('synced_coding_metrics').upsert({
        user_id: userId,
        total_solved: m.total_solved || 0,
        easy_solved: m.easy_solved || 0,
        medium_solved: m.medium_solved || 0,
        hard_solved: m.hard_solved || 0,
        contest_rating: m.contest_rating || 1500,
        current_streak: m.current_streak || 0,
        active_days_year: m.active_days_year || 0,
        submission_calendar: m.submission_calendar || {},
        github_calendar: m.github_calendar || {},
        github_commits_year: m.github_commits_year || 0,
        top_languages: m.top_languages || ['Python', 'C++'],
        recent_repositories: m.recent_repositories || [],
        solved_problems: Array.isArray(m.solved_problems) ? m.solved_problems : [],
        last_synced_at: new Date().toISOString()
      });
    } catch (e) {
      // Non-fatal if migration hasn't been applied on remote DB yet
    }
  }

  // ☁️ Pull live cohort roster, coding metrics & assignments from Supabase
  async syncFromSupabase() {
    if (!isSupabaseConfigured || !supabase || this._isSyncingSupabase) {
      return this.students;
    }

    this._isSyncingSupabase = true;
    try {
      const [profilesRes, metricsRes, progressRes, assignmentsRes] = await Promise.allSettled([
        supabase.from('academic_profiles').select('*').eq('role', 'student'),
        supabase.from('synced_coding_metrics').select('*'),
        supabase.from('user_progress').select('user_id, solved_problems'),
        supabase.from('batch_assignments').select('*').order('created_at', { ascending: false })
      ]);

      const metricsByUserId = new Map();
      if (metricsRes.status === 'fulfilled' && Array.isArray(metricsRes.value?.data)) {
        metricsRes.value.data.forEach(row => {
          metricsByUserId.set(row.user_id, row);
        });
      }

      const progressByUserId = new Map();
      if (progressRes.status === 'fulfilled' && Array.isArray(progressRes.value?.data)) {
        progressRes.value.data.forEach(row => {
          progressByUserId.set(row.user_id, row.solved_problems || []);
        });
      }

      if (profilesRes.status === 'fulfilled' && Array.isArray(profilesRes.value?.data) && profilesRes.value.data.length > 0) {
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
              total_solved: totalSolved,
              easy_solved: mRow.easy_solved || 0,
              medium_solved: mRow.medium_solved || 0,
              hard_solved: mRow.hard_solved || 0,
              contest_rating: mRow.contest_rating || 1500,
              current_streak: mRow.current_streak || 0,
              active_days_year: mRow.active_days_year || 0,
              submission_calendar: mRow.submission_calendar || {},
              github_calendar: mRow.github_calendar || {},
              github_commits_year: mRow.github_commits_year || 0,
              recent_repositories: mRow.recent_repositories || [],
              top_languages: mRow.top_languages || ['Python', 'C++'],
              solved_problems: solvedArr
            },
            { skipCloudPersist: true }
          );
        });
      }

      if (assignmentsRes.status === 'fulfilled' && Array.isArray(assignmentsRes.value?.data) && assignmentsRes.value.data.length > 0) {
        const cloudAssignments = assignmentsRes.value.data.map(a => ({
          id: a.id,
          batch_id: a.batch_id || 'batch_aiml_2028',
          title: a.title,
          description: a.description || '',
          problem_titles: Array.isArray(a.problem_ids) ? a.problem_ids : [],
          problem_ids: Array.isArray(a.problem_ids) ? a.problem_ids.map(slugifyProblemTitle) : [],
          due_date: a.due_date,
          created_by_name: 'AI & ML Faculty Mentor',
          created_at: a.created_at
        }));
        const existingIds = new Set(this.assignments.map(x => x.id));
        cloudAssignments.forEach(ca => {
          if (!existingIds.has(ca.id)) {
            this.assignments.push(ca);
          }
        });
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
    return (
      this.students.find(
        s =>
          (user.id && (s.id === user.id || s.user_id === user.id)) ||
          (user.roll_number && s.roll_number?.toLowerCase() === user.roll_number.toLowerCase()) ||
          (user.email && s.email?.toLowerCase() === user.email.toLowerCase())
      ) || null
    );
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
    return this.assignments.filter(a => !batchId || batchId === 'all' || a.batch_id === batchId);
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
    let avatarPic = user.avatar || '';
    let lcHandle = user.leetcode_username || user.leetcodeHandle || '';
    let ghHandle = user.github_username || user.githubHandle || '';

    try {
      const storedProfileStr = localStorage.getItem('dgi_user_profile_data');
      if (storedProfileStr) {
        const storedProfile = JSON.parse(storedProfileStr);
        const matchRoll = (storedProfile?.rollNumber || '').trim().toLowerCase();
        const matchName = (storedProfile?.name || '').trim().toLowerCase();

        const userRoll = (user.roll_number || '').trim().toLowerCase();
        const userName = (user.full_name || user.name || user.username || '').trim().toLowerCase();

        if (storedProfile?.avatar && ((matchRoll && userRoll === matchRoll) || (matchName && userName === matchName))) {
          avatarPic = storedProfile.avatar;
          if (storedProfile.leetcodeHandle || storedProfile.leetcode) lcHandle = storedProfile.leetcodeHandle || storedProfile.leetcode;
          if (storedProfile.githubHandle || storedProfile.github) ghHandle = storedProfile.githubHandle || storedProfile.github;
        }
      }
    } catch (e) {}

    const inputRoll = (user.roll_number || user.rollNumber || '').trim();
    let existing = this.students.find(s =>
      (email && s.email?.toLowerCase() === email.toLowerCase()) ||
      (user.id && (s.id === user.id || s.user_id === user.id)) ||
      (inputRoll && s.roll_number?.toLowerCase() === inputRoll.toLowerCase())
    );

    const mapBatchToId = (batchLabel) => {
      if (!batchLabel) return 'batch_aiml_2028';
      if (batchLabel.includes('2027')) return 'batch_aiml_2027';
      if (batchLabel.includes('2029')) return 'batch_aiml_2029';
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
      if (lcHandle) {
        existing.leetcode_username = lcHandle;
        existing.leetcode_verified = true;
      }
      if (ghHandle) {
        existing.github_username = ghHandle;
        existing.github_verified = true;
      }
      if (user.linkedin_username) existing.linkedin_username = user.linkedin_username;
      if (user.status_tag) existing.status_tag = user.status_tag;
      if (user.mentor_notes) existing.mentor_notes = user.mentor_notes;

      existing.metrics = {
        ...existing.metrics,
        ...metrics,
        total_solved: metrics.total_solved !== undefined ? metrics.total_solved : (existing.metrics?.total_solved || 0),
        easy_solved: metrics.easy_solved !== undefined ? metrics.easy_solved : (existing.metrics?.easy_solved || 0),
        medium_solved: metrics.medium_solved !== undefined ? metrics.medium_solved : (existing.metrics?.medium_solved || 0),
        hard_solved: metrics.hard_solved !== undefined ? metrics.hard_solved : (existing.metrics?.hard_solved || 0),
        contest_rating: metrics.contest_rating || existing.metrics?.contest_rating || 1500,
        current_streak: metrics.current_streak !== undefined ? metrics.current_streak : (existing.metrics?.current_streak || 0),
        submission_calendar: metrics.submission_calendar || existing.metrics?.submission_calendar || {},
        github_calendar: metrics.github_calendar || existing.metrics?.github_calendar || {},
        github_commits_year: metrics.github_commits_year !== undefined ? metrics.github_commits_year : (existing.metrics?.github_commits_year || 0),
        recent_repositories: metrics.recent_repositories || existing.metrics?.recent_repositories || [],
        top_languages: metrics.top_languages || existing.metrics?.top_languages || ['Python', 'C++'],
        solved_problems: metrics.solved_problems || existing.metrics?.solved_problems || []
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
          total_solved: totalSolved,
          easy_solved: metrics.easy_solved !== undefined ? metrics.easy_solved : Math.round(totalSolved * 0.4),
          medium_solved: metrics.medium_solved !== undefined ? metrics.medium_solved : Math.round(totalSolved * 0.5),
          hard_solved: metrics.hard_solved !== undefined ? metrics.hard_solved : Math.round(totalSolved * 0.1),
          contest_rating: metrics.contest_rating || 1500,
          current_streak: metrics.current_streak || 0,
          active_days_year: metrics.active_days_year || 0,
          submission_calendar: metrics.submission_calendar || {},
          github_calendar: metrics.github_calendar || {},
          github_commits_year: metrics.github_commits_year || 0,
          recent_repositories: metrics.recent_repositories || [],
          top_languages: metrics.top_languages || ['Python', 'C++'],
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

  updateStudentHandles(rollNumber, { leetcode_username, github_username, linkedin_username, avatar }) {
    const idx = this.students.findIndex(s => s.roll_number?.toLowerCase() === rollNumber?.toLowerCase());
    if (idx !== -1) {
      this.students[idx] = {
        ...this.students[idx],
        avatar: avatar || this.students[idx].avatar || '',
        leetcode_username: leetcode_username !== undefined ? leetcode_username : this.students[idx].leetcode_username,
        github_username: github_username !== undefined ? github_username : this.students[idx].github_username,
        linkedin_username: linkedin_username !== undefined ? linkedin_username : this.students[idx].linkedin_username,
        leetcode_verified: !!(leetcode_username || this.students[idx].leetcode_username),
        github_verified: !!(github_username || this.students[idx].github_username)
      };
      this._saveStudents();
      this._emitUpdate();
      this._persistStudentToSupabase(this.students[idx]);
      return this.students[idx];
    }
    return null;
  }

  updateStudentEvaluation(rollNumber, { mentor_notes, status_tag }) {
    const idx = this.students.findIndex(s => s.roll_number?.toLowerCase() === rollNumber?.toLowerCase());
    if (idx !== -1) {
      if (mentor_notes !== undefined) this.students[idx].mentor_notes = mentor_notes;
      if (status_tag !== undefined) this.students[idx].status_tag = status_tag;
      this._saveStudents();
      this._emitUpdate();
      this._persistStudentToSupabase(this.students[idx]);
      return this.students[idx];
    }
    return null;
  }

  async syncLiveStudentProfile(rollNumber, handles = {}, options = {}) {
    const idx = this.students.findIndex(s => s.roll_number?.toLowerCase() === rollNumber?.toLowerCase());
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

      if (lcData) {
        const mergedSolvedSlugs = new Set([
          ...(student.metrics?.solved_problems || []),
          ...(lcData.recentAcSlugs || [])
        ]);
        student.metrics = {
          ...student.metrics,
          total_solved: Math.max(lcData.totalSolved || 0, mergedSolvedSlugs.size),
          easy_solved: lcData.easySolved || 0,
          medium_solved: lcData.mediumSolved || 0,
          hard_solved: lcData.hardSolved || 0,
          ranking: lcData.ranking || 100000,
          contest_rating: lcData.contestRating || 1500,
          current_streak: lcData.currentStreak !== undefined ? lcData.currentStreak : 0,
          active_days_year: lcData.activeDays || 0,
          submission_calendar: lcData.submissionCalendar || {},
          solved_problems: Array.from(mergedSolvedSlugs)
        };
      }

      if (ghData) {
        student.metrics = {
          ...student.metrics,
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
            : (student.metrics?.top_languages || ['Python', 'TypeScript'])
        };
      }

      this._saveStudents();
      this._emitUpdate();
      await this._persistStudentToSupabase(student);
      return student;
    } catch (e) {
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
        if (r.status === 'fulfilled' && r.value) syncedCount++;
        else failedCount++;
      });
    }

    this._recalculateRanks();
    this._emitUpdate();
    return { students: this.students, syncedCount, failedCount, total: targetStudents.length };
  }

  async createAssignment(assignmentData) {
    const titles = Array.isArray(assignmentData.problem_titles) ? assignmentData.problem_titles : [];
    const localId = 'asg_' + Date.now();
    const newAsg = {
      id: localId,
      ...assignmentData,
      problem_titles: titles,
      problem_ids: titles.map(slugifyProblemTitle),
      created_at: new Date().toISOString()
    };
    this.assignments.unshift(newAsg);
    this._saveAssignments();
    this._emitUpdate();

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.from('batch_assignments').insert({
          title: newAsg.title,
          description: newAsg.description || '',
          problem_ids: titles,
          due_date: newAsg.due_date || new Date(Date.now() + 7 * 86400000).toISOString()
        }).select().single();

        if (!error && data?.id) {
          const item = this.assignments.find(a => a.id === localId);
          if (item) item.id = data.id;
          this._saveAssignments();
        }
      } catch (err) {}
    }

    return newAsg;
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

  // 🔒 Institutional Credential Authenticator (Mukesh Bhardwaj, Ankita Sharma, Priyanka Asthana)
  authenticateAcademicUser(inputUsername, inputPassword) {
    if (!inputUsername || !inputPassword) return null;

    const trimmedInput = inputUsername.trim().toLowerCase();

    const match = PRESET_ACADEMIC_CREDENTIALS.find(c => {
      const mainMatch = c.username.toLowerCase() === trimmedInput;
      const aliasMatch = c.aliases && c.aliases.some(a => a.toLowerCase() === trimmedInput);
      return (mainMatch || aliasMatch) && inputPassword === c.password;
    });

    if (match) {
      return {
        id: 'usr_' + match.username,
        name: match.name,
        username: match.username,
        email: `${match.username}@dgi.edu.in`,
        role: match.role,
        title: match.title,
        designation: match.title,
        department: match.department,
        createdAt: new Date().toISOString()
      };
    }

    return null;
  }
}

export const academicDataService = new AcademicDataService();
