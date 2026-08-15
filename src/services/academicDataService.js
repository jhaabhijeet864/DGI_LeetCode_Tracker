/**
 * 🏛️ Academic Data Service
 * Provides local mock storage + Supabase synchronization for DGI and multi-college portal.
 */

const STORAGE_KEY_ACADEMIC_STUDENTS = 'dgi_academic_students_store';
const STORAGE_KEY_ACADEMIC_ASSIGNMENTS = 'dgi_academic_assignments_store';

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
    id: 'dept_cse',
    org_id: 'org_dgi_01',
    name: 'Computer Science & Engineering',
    code: 'CSE',
    hod_name: 'Dr. B.P. Sharma (H.O.D.)',
    total_students: 187,
    faculty_count: 14
  },
  {
    id: 'dept_it',
    org_id: 'org_dgi_01',
    name: 'Information Technology',
    code: 'IT',
    hod_name: 'Dr. Neha Verma (H.O.D.)',
    total_students: 120,
    faculty_count: 9
  },
  {
    id: 'dept_ece',
    org_id: 'org_dgi_01',
    name: 'Electronics & Communication',
    code: 'ECE',
    hod_name: 'Dr. V.K. Singh (H.O.D.)',
    total_students: 95,
    faculty_count: 8
  }
];

export const DEFAULT_BATCHES = [
  {
    id: 'batch_cse_2026_a',
    department_id: 'dept_cse',
    name: 'CSE 2026 — Section A',
    graduation_year: 2026,
    mentor_name: 'Prof. Ananya Gupta',
    student_count: 62
  },
  {
    id: 'batch_cse_2026_b',
    department_id: 'dept_cse',
    name: 'CSE 2026 — Section B',
    graduation_year: 2026,
    mentor_name: 'Prof. Rajesh Kumar',
    student_count: 60
  },
  {
    id: 'batch_cse_2027_a',
    department_id: 'dept_cse',
    name: 'CSE 2027 — Section A',
    graduation_year: 2027,
    mentor_name: 'Prof. Sangeeta Rao',
    student_count: 65
  },
  {
    id: 'batch_it_2026_a',
    department_id: 'dept_it',
    name: 'IT 2026 — Section A',
    graduation_year: 2026,
    mentor_name: 'Prof. Vikram Joshi',
    student_count: 58
  }
];

// Helper to generate a realistic 365-day submission calendar
function generateSubmissionCalendar(activeRate = 0.65, baseIntensity = 3) {
  const calendar = {};
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    if (Math.random() < activeRate) {
      calendar[dateStr] = Math.floor(Math.random() * baseIntensity) + 1;
    }
  }
  return calendar;
}

// Initial Seed Students for DGI
const INITIAL_STUDENTS = [
  {
    id: 'stu_01',
    roll_number: '22001010',
    full_name: 'Abhijeet Jha',
    email: 'abhijeet.22cse@dgi.edu.in',
    batch_id: 'batch_cse_2026_a',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'jhaabhijeet864',
    leetcode_verified: true,
    github_username: 'jhaabhijeet864',
    github_verified: true,
    verification_code: 'DGI-7821',
    status_tag: 'Exceptional',
    mentor_notes: 'Consistently ranks in top 1% of batch. Actively building open-source developer tooling.',
    metrics: {
      total_solved: 428,
      easy_solved: 142,
      medium_solved: 224,
      hard_solved: 62,
      contest_rating: 1845,
      current_streak: 34,
      active_days_year: 248,
      github_commits_year: 512,
      top_languages: ['TypeScript', 'React', 'Go', 'Python', 'C++'],
      recent_repositories: [
        { name: 'LeetCode-Company-Wise-Questions', description: 'Curated 470+ company DSA problem tracker with analytics', stars: 48, commits: 120, lang: 'React / JavaScript', updatedAt: '2 hours ago' },
        { name: 'Distributed-Cache-Go', description: 'In-memory distributed LRU caching server with Raft consensus', stars: 32, commits: 84, lang: 'Go', updatedAt: '3 days ago' },
        { name: 'SmartCampus-Backend', description: 'Microservices architecture for university event tracking', stars: 15, commits: 45, lang: 'Node.js', updatedAt: '1 week ago' }
      ],
      submission_calendar: generateSubmissionCalendar(0.85, 4)
    }
  },
  {
    id: 'stu_02',
    roll_number: '22001024',
    full_name: 'Priya Sharma',
    email: 'priya.22cse@dgi.edu.in',
    batch_id: 'batch_cse_2026_a',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'priyacodes_22',
    leetcode_verified: true,
    github_username: 'priyasharma-dev',
    github_verified: true,
    verification_code: 'DGI-4412',
    status_tag: 'Exceptional',
    mentor_notes: 'Strong in Dynamic Programming and Graph algorithms. Ready for Tier-1 placements.',
    metrics: {
      total_solved: 385,
      easy_solved: 120,
      medium_solved: 215,
      hard_solved: 50,
      contest_rating: 1760,
      current_streak: 21,
      active_days_year: 215,
      github_commits_year: 390,
      top_languages: ['Java', 'Spring Boot', 'Python', 'C++'],
      recent_repositories: [
        { name: 'AlgoVisualizer-Web', description: 'Interactive algorithm pathfinding & sorting visualizer', stars: 27, commits: 95, lang: 'JavaScript', updatedAt: '1 day ago' },
        { name: 'E-Commerce-Microservices', description: 'Scalable backend with Kafka and Redis caching', stars: 19, commits: 62, lang: 'Java', updatedAt: '5 days ago' }
      ],
      submission_calendar: generateSubmissionCalendar(0.78, 3)
    }
  },
  {
    id: 'stu_03',
    roll_number: '22001035',
    full_name: 'Rohan Verma',
    email: 'rohan.22cse@dgi.edu.in',
    batch_id: 'batch_cse_2026_a',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'rohan_v99',
    leetcode_verified: true,
    github_username: 'rohan-verma',
    github_verified: true,
    verification_code: 'DGI-3190',
    status_tag: 'Active',
    mentor_notes: 'Good steady progress on Medium difficulty array & tree problems.',
    metrics: {
      total_solved: 210,
      easy_solved: 95,
      medium_solved: 105,
      hard_solved: 10,
      contest_rating: 1540,
      current_streak: 8,
      active_days_year: 140,
      github_commits_year: 185,
      top_languages: ['Python', 'C++', 'SQL'],
      recent_repositories: [
        { name: 'FastAPI-Hospital-System', description: 'REST API backend for patient triage', stars: 8, commits: 35, lang: 'Python', updatedAt: '4 days ago' }
      ],
      submission_calendar: generateSubmissionCalendar(0.55, 2)
    }
  },
  {
    id: 'stu_04',
    roll_number: '22001048',
    full_name: 'Sneha Patel',
    email: 'sneha.22cse@dgi.edu.in',
    batch_id: 'batch_cse_2026_a',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'sneha_p',
    leetcode_verified: true,
    github_username: 'snehapatel-tech',
    github_verified: true,
    verification_code: 'DGI-8902',
    status_tag: 'Active',
    mentor_notes: 'Working steadily through recursion and backtracking interview sets.',
    metrics: {
      total_solved: 175,
      easy_solved: 80,
      medium_solved: 85,
      hard_solved: 10,
      contest_rating: 1490,
      current_streak: 12,
      active_days_year: 110,
      github_commits_year: 140,
      top_languages: ['C++', 'JavaScript', 'HTML/CSS'],
      recent_repositories: [
        { name: 'Portfolio-V2', description: 'Personal developer showcase site', stars: 5, commits: 28, lang: 'JavaScript', updatedAt: '1 week ago' }
      ],
      submission_calendar: generateSubmissionCalendar(0.48, 2)
    }
  },
  {
    id: 'stu_05',
    roll_number: '22001052',
    full_name: 'Aditya Singh',
    email: 'aditya.22cse@dgi.edu.in',
    batch_id: 'batch_cse_2026_a',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'aditya_singh_07',
    leetcode_verified: true,
    github_username: 'aditya-singh-07',
    github_verified: false,
    verification_code: 'DGI-1142',
    status_tag: 'Needs Attention',
    mentor_notes: 'Streak broken. Needs assistance in graphs and sliding window techniques.',
    metrics: {
      total_solved: 92,
      easy_solved: 65,
      medium_solved: 25,
      hard_solved: 2,
      contest_rating: 1380,
      current_streak: 2,
      active_days_year: 65,
      github_commits_year: 45,
      top_languages: ['C++', 'Python'],
      recent_repositories: [
        { name: 'Cpp-DSA-Lab', description: 'Semester 4 lab code repository', stars: 2, commits: 15, lang: 'C++', updatedAt: '2 weeks ago' }
      ],
      submission_calendar: generateSubmissionCalendar(0.30, 1)
    }
  },
  {
    id: 'stu_06',
    roll_number: '22001066',
    full_name: 'Karan Mehra',
    email: 'karan.22cse@dgi.edu.in',
    batch_id: 'batch_cse_2026_a',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'karan_m_inactive',
    leetcode_verified: false,
    github_username: 'karan-mehra',
    github_verified: false,
    verification_code: 'DGI-9923',
    status_tag: 'At-Risk',
    mentor_notes: 'Zero coding activity logged in past 18 days. Flagged for mentor counseling.',
    metrics: {
      total_solved: 24,
      easy_solved: 20,
      medium_solved: 4,
      hard_solved: 0,
      contest_rating: 1200,
      current_streak: 0,
      active_days_year: 14,
      github_commits_year: 8,
      top_languages: ['C'],
      recent_repositories: [],
      submission_calendar: generateSubmissionCalendar(0.08, 1)
    }
  },
  // Section B Students
  {
    id: 'stu_07',
    roll_number: '22002011',
    full_name: 'Aniket Deshmukh',
    email: 'aniket.22cseb@dgi.edu.in',
    batch_id: 'batch_cse_2026_b',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'aniket_d',
    leetcode_verified: true,
    github_username: 'aniket-deshmukh',
    github_verified: true,
    verification_code: 'DGI-6045',
    status_tag: 'Exceptional',
    mentor_notes: 'Leading Section B in solved volume. Exceptional in Trees and Graphs.',
    metrics: {
      total_solved: 340,
      easy_solved: 110,
      medium_solved: 190,
      hard_solved: 40,
      contest_rating: 1710,
      current_streak: 18,
      active_days_year: 195,
      github_commits_year: 310,
      top_languages: ['C++', 'Rust', 'JavaScript'],
      recent_repositories: [
        { name: 'Rust-KV-Database', description: 'Persistent key-value store with LSM trees', stars: 22, commits: 70, lang: 'Rust', updatedAt: '2 days ago' }
      ],
      submission_calendar: generateSubmissionCalendar(0.72, 3)
    }
  },
  {
    id: 'stu_08',
    roll_number: '22002029',
    full_name: 'Deepika Nair',
    email: 'deepika.22cseb@dgi.edu.in',
    batch_id: 'batch_cse_2026_b',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'deepika_n',
    leetcode_verified: true,
    github_username: 'deepikanair',
    github_verified: true,
    verification_code: 'DGI-5521',
    status_tag: 'Active',
    mentor_notes: 'Consistent daily problem solver.',
    metrics: {
      total_solved: 195,
      easy_solved: 90,
      medium_solved: 95,
      hard_solved: 10,
      contest_rating: 1510,
      current_streak: 14,
      active_days_year: 125,
      github_commits_year: 160,
      top_languages: ['Java', 'SQL'],
      recent_repositories: [
        { name: 'Banking-API-Spring', description: 'Secure transaction banking system', stars: 9, commits: 40, lang: 'Java', updatedAt: '1 week ago' }
      ],
      submission_calendar: generateSubmissionCalendar(0.50, 2)
    }
  },
  {
    id: 'stu_09',
    roll_number: '22002041',
    full_name: 'Vikas Dubey',
    email: 'vikas.22cseb@dgi.edu.in',
    batch_id: 'batch_cse_2026_b',
    department_id: 'dept_cse',
    role: 'student',
    leetcode_username: 'vikas_d_99',
    leetcode_verified: false,
    github_username: 'vikas-dubey',
    github_verified: false,
    verification_code: 'DGI-1930',
    status_tag: 'At-Risk',
    mentor_notes: 'Unverified LeetCode profile and inactive during weekly coding sprints.',
    metrics: {
      total_solved: 18,
      easy_solved: 15,
      medium_solved: 3,
      hard_solved: 0,
      contest_rating: 1150,
      current_streak: 0,
      active_days_year: 10,
      github_commits_year: 5,
      top_languages: ['C'],
      recent_repositories: [],
      submission_calendar: generateSubmissionCalendar(0.05, 1)
    }
  }
];

const INITIAL_ASSIGNMENTS = [
  {
    id: 'asgn_01',
    batch_id: 'batch_cse_2026_a',
    title: 'Sprint 4: Two Pointers & Sliding Window Mastery',
    description: 'Solve the top 5 high-frequency questions asked in Google and Amazon interviews.',
    problem_titles: ['Two Sum', 'Container With Most Water', 'Longest Substring Without Repeating Characters', '3Sum', 'Minimum Window Substring'],
    due_date: '2026-08-25T23:59:59Z',
    created_by_name: 'Prof. Ananya Gupta',
    completion_rate: 68
  },
  {
    id: 'asgn_02',
    batch_id: 'batch_cse_2026_a',
    title: 'Sprint 5: Binary Tree Traversals & Depth Calculation',
    description: 'Master recursion and tree-based Dynamic Programming.',
    problem_titles: ['Maximum Depth of Binary Tree', 'Binary Tree Level Order Traversal', 'Lowest Common Ancestor', 'Diameter of Binary Tree'],
    due_date: '2026-08-30T23:59:59Z',
    created_by_name: 'Prof. Ananya Gupta',
    completion_rate: 45
  },
  {
    id: 'asgn_03',
    batch_id: 'batch_cse_2026_b',
    title: 'Section B: Graph BFS/DFS Fundamentals',
    description: 'Implement connected components, cycle detection, and topological sorting.',
    problem_titles: ['Number of Islands', 'Course Schedule', 'Word Ladder', 'Rotting Oranges'],
    due_date: '2026-08-28T23:59:59Z',
    created_by_name: 'Prof. Rajesh Kumar',
    completion_rate: 52
  }
];

export const academicDataService = {
  // Get all students
  getStudents() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACADEMIC_STUDENTS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse students store', e);
    }
    this.saveStudents(INITIAL_STUDENTS);
    return INITIAL_STUDENTS;
  },

  saveStudents(students) {
    try {
      localStorage.setItem(STORAGE_KEY_ACADEMIC_STUDENTS, JSON.stringify(students));
    } catch (e) {
      console.error('Failed to save students store', e);
    }
  },

  // Get students filtered by Batch
  getStudentsByBatch(batchId) {
    const all = this.getStudents();
    if (!batchId || batchId === 'all') return all;
    return all.filter(s => s.batch_id === batchId);
  },

  // Get student by ID
  getStudentById(studentId) {
    const all = this.getStudents();
    return all.find(s => s.id === studentId) || null;
  },

  // Update professor assessment note & status tag
  updateStudentNote(studentId, notes, statusTag) {
    const all = this.getStudents();
    const idx = all.findIndex(s => s.id === studentId);
    if (idx !== -1) {
      all[idx].mentor_notes = notes;
      all[idx].status_tag = statusTag;
      this.saveStudents(all);
      return all[idx];
    }
    return null;
  },

  // Verify and link handles
  verifyHandles(studentId, { leetcode_username, github_username }) {
    const all = this.getStudents();
    const idx = all.findIndex(s => s.id === studentId);
    if (idx !== -1) {
      if (leetcode_username) {
        all[idx].leetcode_username = leetcode_username;
        all[idx].leetcode_verified = true;
      }
      if (github_username) {
        all[idx].github_username = github_username;
        all[idx].github_verified = true;
      }
      this.saveStudents(all);
      return all[idx];
    }
    return null;
  },

  // Get Assignments
  getAssignments(batchId) {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACADEMIC_ASSIGNMENTS);
      let assignments = saved ? JSON.parse(saved) : INITIAL_ASSIGNMENTS;
      if (!saved) localStorage.setItem(STORAGE_KEY_ACADEMIC_ASSIGNMENTS, JSON.stringify(INITIAL_ASSIGNMENTS));
      if (batchId && batchId !== 'all') {
        return assignments.filter(a => a.batch_id === batchId);
      }
      return assignments;
    } catch (e) {
      return INITIAL_ASSIGNMENTS;
    }
  },

  createAssignment(newAssignment) {
    try {
      const existing = this.getAssignments();
      const assignmentWithId = {
        id: 'asgn_' + Date.now(),
        completion_rate: 0,
        ...newAssignment
      };
      const updated = [assignmentWithId, ...existing];
      localStorage.setItem(STORAGE_KEY_ACADEMIC_ASSIGNMENTS, JSON.stringify(updated));
      return assignmentWithId;
    } catch (e) {
      console.error('Failed to create assignment', e);
      return null;
    }
  },

  // Department Macro Metrics for H.O.D.
  getDepartmentSummary(deptId = 'dept_cse') {
    const students = this.getStudents().filter(s => s.department_id === deptId);
    const totalStudents = students.length;
    const activeCoders = students.filter(s => s.metrics.current_streak > 0 || s.metrics.active_days_year > 30).length;
    const totalSolvedSum = students.reduce((acc, s) => acc + (s.metrics.total_solved || 0), 0);
    const avgSolved = totalStudents ? Math.round(totalSolvedSum / totalStudents) : 0;
    const tier1Ready = students.filter(s => (s.metrics.total_solved || 0) >= 250 && (s.metrics.medium_solved || 0) + (s.metrics.hard_solved || 0) >= 100).length;
    const atRiskCount = students.filter(s => s.status_tag === 'At-Risk' || s.metrics.current_streak === 0).length;
    const avgContestRating = students.filter(s => s.metrics.contest_rating > 0).length 
      ? Math.round(students.reduce((acc, s) => acc + s.metrics.contest_rating, 0) / students.filter(s => s.metrics.contest_rating > 0).length) 
      : 0;

    return {
      totalStudents,
      activeCoders,
      activeRate: totalStudents ? Math.round((activeCoders / totalStudents) * 100) : 0,
      totalSolvedSum,
      avgSolved,
      tier1Ready,
      tier1ReadyRate: totalStudents ? Math.round((tier1Ready / totalStudents) * 100) : 0,
      atRiskCount,
      avgContestRating
    };
  },

  // Export batch roster to CSV format
  exportBatchToCSV(batchId) {
    const students = this.getStudentsByBatch(batchId);
    const batchInfo = DEFAULT_BATCHES.find(b => b.id === batchId) || { name: 'All Batches' };

    const headers = [
      'Roll Number',
      'Student Name',
      'Email',
      'Status Tag',
      'LeetCode Handle',
      'LC Verified',
      'Total Solved',
      'Easy Solved',
      'Medium Solved',
      'Hard Solved',
      'Contest Rating',
      'Current Streak (Days)',
      'Active Days (Year)',
      'GitHub Handle',
      'GitHub Verified',
      'GitHub Commits (Year)',
      'Mentor Notes'
    ];

    const rows = students.map(s => [
      `"${s.roll_number}"`,
      `"${s.full_name}"`,
      `"${s.email}"`,
      `"${s.status_tag}"`,
      `"${s.leetcode_username || ''}"`,
      s.leetcode_verified ? 'YES' : 'NO',
      s.metrics.total_solved,
      s.metrics.easy_solved,
      s.metrics.medium_solved,
      s.metrics.hard_solved,
      s.metrics.contest_rating,
      s.metrics.current_streak,
      s.metrics.active_days_year,
      `"${s.github_username || ''}"`,
      s.github_verified ? 'YES' : 'NO',
      s.metrics.github_commits_year,
      `"${(s.mentor_notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `DGI_${batchInfo.name.replace(/\s+/g, '_')}_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};
