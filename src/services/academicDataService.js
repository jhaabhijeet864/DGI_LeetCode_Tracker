/**
 * 🏛️ Academic Data Service — Department of Artificial Intelligence & Machine Learning (AI & ML)
 * Provides local storage + Supabase synchronization for DGI AI & ML Department.
 * Clean production deployment configuration (No fake stub student profiles).
 */

const STORAGE_KEY_ACADEMIC_STUDENTS = 'dgi_academic_students_store';
const STORAGE_KEY_ACADEMIC_ASSIGNMENTS = 'dgi_academic_assignments_store';

import { profileSyncService } from './profileSyncService.js';

// 🔒 Exclusive Official Institutional Authorized Accounts
export const PRESET_ACADEMIC_CREDENTIALS = [
  {
    username: 'mukesh_bhardwaj',
    aliases: ['mukesh bhardwaj', 'mukesh.bhardwaj', 'mukesh'],
    password: 'Dgign@123',
    name: 'Mukesh Bhardwaj',
    role: 'faculty',
    title: 'Faculty Mentor — AI & ML Department',
    department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)'
  },
  {
    username: 'ankita_sharma',
    aliases: ['ankita sharma', 'ankita.sharma', 'ankita'],
    password: 'Dgign@123',
    name: 'Ankita Sharma',
    role: 'faculty',
    title: 'Faculty Mentor — AI & ML Department',
    department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)'
  },
  {
    username: 'priyanka_asthana',
    aliases: ['priyanka asthana', 'priyanka.asthana', 'priyanka'],
    password: 'Dgign@123',
    name: 'Priyanka Asthana',
    role: 'hod',
    title: 'Head of Department — AI & ML',
    department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)'
  }
];

// Default Organization & Department Data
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

// Unified Cohort for Batch 2028 (No Sections)
export const DEFAULT_BATCHES = [
  {
    id: 'batch_aiml_2028',
    department_id: 'dept_aiml',
    name: 'AI & ML Department — Batch 2028',
    graduation_year: 2028,
    academic_year: '3rd Year',
    mentor_name: 'Prof. Mukesh Bhardwaj & Prof. Ankita Sharma',
    student_count: 0
  }
];

// 🚀 Production Clean Initial Roster (Empty by default for deployment so real student sign-ins populate dynamically)
const INITIAL_STUDENTS = [];

const INITIAL_ASSIGNMENTS = [
  {
    id: 'asg_01',
    batch_id: 'batch_aiml_2028',
    title: 'Graph Neural Network Pre-Requisites & Traversal',
    description: 'Solve 4 core Graph DSA problems required for understanding Message Passing in Graph Neural Networks.',
    problem_titles: ['Clone Graph', 'Course Schedule II', 'Number of Islands', 'Pacific Atlantic Water Flow'],
    due_date: '2026-08-25T23:59:59Z',
    created_by_name: 'Prof. Mukesh Bhardwaj',
    created_at: new Date().toISOString()
  },
  {
    id: 'asg_02',
    batch_id: 'batch_aiml_2028',
    title: 'Dynamic Programming for Sequence Models (NLP)',
    description: 'Implement String & Array DP algorithms for sequence alignment and token edit distances.',
    problem_titles: ['Edit Distance', 'Longest Common Subsequence', 'Word Break', 'Decode Ways'],
    due_date: '2026-08-30T23:59:59Z',
    created_by_name: 'Prof. Ankita Sharma',
    created_at: new Date().toISOString()
  }
];

class AcademicDataService {
  constructor() {
    this.students = this._loadStudents();
    this.assignments = this._loadAssignments();
    this._recalculateRanks();
  }

  _sanitizeStudents(students) {
    if (!students || !Array.isArray(students)) return [];
    students.forEach(s => {
      // Purge legacy fake/simulated calendars if present
      if (s.metrics) {
        const cal = s.metrics.submission_calendar;
        if (cal) {
          const keys = Object.keys(cal);
          // If keys are YYYY-MM-DD from legacy fake generator with 200+ items without real timestamp keys, reset to {}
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
      console.error('Failed to save academic students', e);
    }
  }

  _saveAssignments() {
    try {
      localStorage.setItem(STORAGE_KEY_ACADEMIC_ASSIGNMENTS, JSON.stringify(this.assignments));
    } catch (e) {
      console.error('Failed to save academic assignments', e);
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
                if (storedProfile.leetcodeHandle) {
                  s.leetcode_username = storedProfile.leetcodeHandle;
                  s.leetcode_verified = true;
                }
                if (storedProfile.githubHandle) {
                  s.github_username = storedProfile.githubHandle;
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

  // API Methods
  getStudents() {
    this._recalculateRanks();
    return this.students;
  }

  getStudentsByBatch(batchId = 'batch_aiml_2028') {
    this._recalculateRanks();
    return this.students.filter(s => !batchId || s.batch_id === batchId || s.department_id === 'dept_aiml');
  }

  getStudentByRoll(rollNumber) {
    this._recalculateRanks();
    if (!rollNumber || this.students.length === 0) return null;
    return this.students.find(s => s.roll_number?.toLowerCase() === rollNumber?.toLowerCase()) || null;
  }

  // ⚡ 100% Dynamic Department Analytics (No Hardcoded Stub Data)
  getDepartmentSummary(deptId = 'dept_aiml') {
    this._recalculateRanks();
    const totalEnrolled = this.students.length;
    const totalSolvedSum = this.students.reduce((acc, s) => acc + (s.metrics?.total_solved || 0), 0);
    const avgSolved = totalEnrolled > 0 ? Math.round(totalSolvedSum / totalEnrolled) : 0;
    const activeStreakCount = this.students.filter(s => (s.metrics?.current_streak || 0) > 0).length;
    const streakRate = totalEnrolled > 0 ? Math.round((activeStreakCount / totalEnrolled) * 100) : 0;
    
    // Tier-1 Ready: Solved 200+ problems
    const tier1ReadyCount = this.students.filter(s => (s.metrics?.total_solved || 0) >= 200).length;

    // Top Performer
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
    return this.assignments.filter(a => !batchId || a.batch_id === batchId);
  }

  // 🔄 Automatic Dynamic Registration & Live Sync
  registerOrSyncStudent(user, metrics = {}) {
    if (!user) return null;
    const email = user.email || `${user.username || 'student'}@dgi.edu.in`;
    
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
          if (storedProfile.leetcodeHandle) lcHandle = storedProfile.leetcodeHandle;
          if (storedProfile.githubHandle) ghHandle = storedProfile.githubHandle;
        }
      }
    } catch (e) {}

    let existing = this.students.find(s => 
      s.email?.toLowerCase() === email.toLowerCase() || 
      s.id === user.id ||
      s.roll_number?.toLowerCase() === (user.roll_number || '').toLowerCase()
    );

    if (existing) {
      existing.avatar = avatarPic || existing.avatar || '';
      if (lcHandle) existing.leetcode_username = lcHandle;
      if (ghHandle) existing.github_username = ghHandle;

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
        top_languages: metrics.top_languages || existing.metrics?.top_languages || ['Python', 'C++']
      };
      this._saveStudents();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dgi_academic_data_updated'));
      }
      return existing;
    } else {
      const newRank = this.students.length + 1;
      const newStudent = {
        id: 'stu_' + Date.now(),
        dept_rank: newRank,
        roll_number: user.roll_number || `2028-AIML-0${newRank < 10 ? '0' + newRank : newRank}`,
        full_name: user.name || user.username || 'AI & ML Student',
        email: email,
        avatar: avatarPic,
        batch_id: 'batch_aiml_2028',
        department_id: 'dept_aiml',
        role: 'student',
        leetcode_username: lcHandle,
        leetcode_verified: !!lcHandle,
        github_username: ghHandle,
        github_verified: !!ghHandle,
        linkedin_username: user.linkedin_username || '',
        verification_code: `DGI-AIML-${newRank}`,
        status_tag: 'Active',
        mentor_notes: 'Newly registered student in AI & ML Department Batch 2028.',
        metrics: {
          total_solved: metrics.total_solved || 0,
          easy_solved: metrics.easy_solved || Math.round((metrics.total_solved || 0) * 0.4),
          medium_solved: metrics.medium_solved || Math.round((metrics.total_solved || 0) * 0.5),
          hard_solved: metrics.hard_solved || Math.round((metrics.total_solved || 0) * 0.1),
          contest_rating: metrics.contest_rating || 1500,
          current_streak: metrics.current_streak || 0,
          active_days_year: metrics.active_days_year || 0,
          submission_calendar: metrics.submission_calendar || {},
          github_calendar: metrics.github_calendar || {},
          github_commits_year: metrics.github_commits_year || 0,
          recent_repositories: metrics.recent_repositories || [],
          top_languages: metrics.top_languages || ['Python', 'C++']
        }
      };
      this.students.push(newStudent);
      this._saveStudents();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dgi_academic_data_updated'));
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
        leetcode_username: leetcode_username || this.students[idx].leetcode_username,
        github_username: github_username || this.students[idx].github_username,
        linkedin_username: linkedin_username || this.students[idx].linkedin_username,
        leetcode_verified: !!leetcode_username,
        github_verified: !!github_username
      };
      this._saveStudents();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dgi_academic_data_updated'));
      }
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
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dgi_academic_data_updated'));
      }
      return this.students[idx];
    }
    return null;
  }

  async syncLiveStudentProfile(rollNumber, handles = {}) {
    const idx = this.students.findIndex(s => s.roll_number?.toLowerCase() === rollNumber?.toLowerCase());
    if (idx === -1) return null;

    const student = this.students[idx];
    const lcHandle = handles.leetcode_username !== undefined ? handles.leetcode_username : student.leetcode_username;
    const ghHandle = handles.github_username !== undefined ? handles.github_username : student.github_username;

    student.leetcode_username = lcHandle || '';
    student.github_username = ghHandle || '';
    student.leetcode_verified = !!lcHandle;
    student.github_verified = !!ghHandle;

    try {
      const syncResult = await profileSyncService.fetchCompleteStudentProfile(lcHandle, ghHandle);
      const lcData = syncResult.leetcode;
      const ghData = syncResult.github;

      if (lcData) {
        student.metrics = {
          ...student.metrics,
          total_solved: lcData.totalSolved || 0,
          easy_solved: lcData.easySolved || 0,
          medium_solved: lcData.mediumSolved || 0,
          hard_solved: lcData.hardSolved || 0,
          ranking: lcData.ranking || 100000,
          contest_rating: lcData.contestRating || 1500,
          current_streak: lcData.currentStreak !== undefined ? lcData.currentStreak : 0,
          active_days_year: lcData.activeDays || 0,
          submission_calendar: lcData.submissionCalendar || {}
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
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dgi_academic_data_updated'));
      }
      return student;
    } catch (e) {
      console.error('Failed to sync live student profile', e);
      return student;
    }
  }

  createAssignment(assignmentData) {
    const newAsg = {
      id: 'asg_' + Date.now(),
      ...assignmentData,
      created_at: new Date().toISOString()
    };
    this.assignments.unshift(newAsg);
    this._saveAssignments();
    return newAsg;
  }

  exportBatchToCSV(batchId = 'all') {
    try {
      this._recalculateRanks();
      const dataToExport = batchId === 'all' ? this.students : this.getStudentsByBatch(batchId);
      const headers = ['Roll Number', 'Full Name', 'Email', 'LeetCode Handle', 'GitHub Handle', 'LinkedIn Handle', 'Rank', 'Total Solved', 'Daily Streak', 'Contest Rating', 'Status'];
      const rows = dataToExport.map(s => [
        s.roll_number,
        `"${s.full_name}"`,
        s.email,
        s.leetcode_username || 'N/A',
        s.github_username || 'N/A',
        s.linkedin_username || 'N/A',
        `#${s.dept_rank || 1}`,
        s.metrics?.total_solved || 0,
        s.metrics?.current_streak || 0,
        s.metrics?.contest_rating || 0,
        s.status_tag || 'Active'
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `AIML_Department_Roster_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error('Failed to export CSV', e);
    }
  }

  // 🔒 Exclusive Institutional Credential Authenticator (Mukesh Bhardwaj, Ankita Sharma, Priyanka Asthana ONLY)
  authenticateAcademicUser(inputUsername, inputPassword) {
    if (!inputUsername || !inputPassword) return null;

    const trimmedInput = inputUsername.trim().toLowerCase();
    
    // Strictly verify against the 3 official authorized institutional accounts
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
        department: match.department,
        createdAt: new Date().toISOString()
      };
    }
    
    return null;
  }
}

export const academicDataService = new AcademicDataService();
