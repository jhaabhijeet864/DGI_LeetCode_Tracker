import React, { useState, useMemo } from 'react';
import { 
  Users, Search, Filter, Flame, Trophy, GitBranch, 
  ExternalLink, Eye, Plus, BookOpen, CheckCircle2,
  Calendar, Download, ArrowUpDown, ShieldCheck, AlertCircle
} from 'lucide-react';
import { academicDataService, DEFAULT_BATCHES } from '../../services/academicDataService';
import { StudentDetailInspector } from './StudentDetailInspector';

export function FacultyCohortView({ initialBatchId = 'batch_cse_2026_a' }) {
  const [selectedBatchId, setSelectedBatchId] = useState(initialBatchId);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('SOLVED_DESC'); // 'SOLVED_DESC', 'STREAK_DESC', 'RATING_DESC', 'COMMITS_DESC'
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [newAssignmentTitle, setNewAssignmentTitle] = useState('');
  const [newAssignmentDesc, setNewAssignmentDesc] = useState('');
  const [newAssignmentProblems, setNewAssignmentProblems] = useState('Two Sum, Best Time to Buy and Sell Stock, 3Sum, Trapping Rain Water');
  const [assignmentSuccess, setAssignmentSuccess] = useState(false);

  const students = useMemo(() => {
    return academicDataService.getStudentsByBatch(selectedBatchId);
  }, [selectedBatchId]);

  const assignments = useMemo(() => {
    return academicDataService.getAssignments(selectedBatchId);
  }, [selectedBatchId, assignmentSuccess]);

  // Filter and Sort Students
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchSearch = s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.roll_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (s.leetcode_username || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || s.status_tag === statusFilter;
      return matchSearch && matchStatus;
    }).sort((a, b) => {
      if (sortBy === 'SOLVED_DESC') return (b.metrics?.total_solved || 0) - (a.metrics?.total_solved || 0);
      if (sortBy === 'STREAK_DESC') return (b.metrics?.current_streak || 0) - (a.metrics?.current_streak || 0);
      if (sortBy === 'RATING_DESC') return (b.metrics?.contest_rating || 0) - (a.metrics?.contest_rating || 0);
      if (sortBy === 'COMMITS_DESC') return (b.metrics?.github_commits_year || 0) - (a.metrics?.github_commits_year || 0);
      return 0;
    });
  }, [students, searchQuery, statusFilter, sortBy]);

  const handleCreateAssignment = (e) => {
    e.preventDefault();
    if (!newAssignmentTitle.trim()) return;

    const titlesArray = newAssignmentProblems.split(',').map(p => p.trim()).filter(Boolean);
    academicDataService.createAssignment({
      batch_id: selectedBatchId,
      title: newAssignmentTitle,
      description: newAssignmentDesc,
      problem_titles: titlesArray,
      due_date: new Date(Date.now() + 7 * 86400000).toISOString(),
      created_by_name: 'Faculty Mentor'
    });

    setNewAssignmentTitle('');
    setNewAssignmentDesc('');
    setAssignmentSuccess(true);
    setTimeout(() => {
      setAssignmentSuccess(false);
      setIsAssignmentModalOpen(false);
    }, 1500);
  };

  const currentBatch = DEFAULT_BATCHES.find(b => b.id === selectedBatchId) || { name: 'Selected Cohort' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Banner & Batch Switcher */}
      <div className="glass-card" style={{
        padding: '1.75rem 2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.25rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <span className="badge badge-neutral" style={{ fontSize: '0.725rem', color: '#3b82f6', borderColor: '#3b82f6' }}>
              Faculty Mentor Dashboard
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Batch Progress & Assignment Command
            </span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            {currentBatch.name}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.2rem' }}>
            Mentored by {currentBatch.mentor_name} • {filteredStudents.length} Students Active
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Batch Selector Dropdown */}
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              padding: '0.55rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.85rem',
              fontWeight: 600,
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            {DEFAULT_BATCHES.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          {/* Create Assignment Button */}
          <button
            onClick={() => setIsAssignmentModalOpen(true)}
            className="btn btn-secondary"
            style={{ padding: '0.55rem 1rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Plus size={15} /> Assign Problems
          </button>

          {/* Export Batch CSV */}
          <button
            onClick={() => academicDataService.exportBatchToCSV(selectedBatchId)}
            className="btn btn-primary"
            style={{ padding: '0.55rem 1rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* Active Batch Assignments Strip */}
      {assignments.length > 0 && (
        <div className="glass-card" style={{ padding: '1.25rem 1.5rem', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BookOpen size={16} color="var(--accent-btn-bg)" />
              Active Weekly Coding Sprints ({assignments.length})
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Assigned from 470+ Company Question Bank
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem' }}>
            {assignments.map((asgn, idx) => (
              <div key={idx} style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.85rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--text-main)' }}>{asgn.title}</strong>
                  <span className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>{asgn.problem_titles.length} Problems</span>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.35 }}>
                  {asgn.description}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.35rem', fontSize: '0.725rem' }}>
                  <span style={{ color: 'var(--text-dim)' }}>Due: {new Date(asgn.due_date).toLocaleDateString()}</span>
                  <span style={{ color: 'var(--easy-color)', fontWeight: 700 }}>{asgn.completion_rate}% Batch Complete</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="glass-card" style={{
        padding: '1rem 1.25rem',
        borderRadius: 'var(--radius-lg)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        {/* Search Input */}
        <div style={{ position: 'relative', flex: '1', minWidth: '240px' }}>
          <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student by name, roll number, or LeetCode handle..."
            className="input-search"
            style={{ paddingLeft: '2.4rem' }}
          />
        </div>

        {/* Status Filter Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          {['ALL', 'Exceptional', 'Active', 'Needs Attention', 'At-Risk'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`btn ${statusFilter === status ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Sort Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <ArrowUpDown size={14} color="var(--text-muted)" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              padding: '0.4rem 0.65rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.775rem',
              outline: 'none'
            }}
          >
            <option value="SOLVED_DESC">Solved (High to Low)</option>
            <option value="STREAK_DESC">Daily Streak (Highest)</option>
            <option value="RATING_DESC">Contest Rating</option>
            <option value="COMMITS_DESC">GitHub Commits (Year)</option>
          </select>
        </div>
      </div>

      {/* Student Roster Table */}
      <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.725rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Roll No</th>
                <th style={{ padding: '0.75rem 1rem' }}>Student Name</th>
                <th style={{ padding: '0.75rem 1rem' }}>Handles</th>
                <th style={{ padding: '0.75rem 1rem' }}>LeetCode Solved</th>
                <th style={{ padding: '0.75rem 1rem' }}>Streak</th>
                <th style={{ padding: '0.75rem 1rem' }}>GitHub Velocity</th>
                <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student, idx) => {
                  const m = student.metrics || {};
                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.15s ease' }}>
                      <td style={{ padding: '1rem', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-muted)' }}>
                        {student.roll_number}
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{student.full_name}</div>
                        <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)' }}>{student.email}</div>
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <span style={{ fontSize: '0.725rem', color: student.leetcode_verified ? '#f97316' : 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <ShieldCheck size={12} color={student.leetcode_verified ? 'var(--easy-color)' : 'var(--text-dim)'} />
                            LC: {student.leetcode_username || 'Unlinked'}
                          </span>
                          <span style={{ fontSize: '0.725rem', color: student.github_verified ? '#38bdf8' : 'var(--text-dim)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <ShieldCheck size={12} color={student.github_verified ? 'var(--easy-color)' : 'var(--text-dim)'} />
                            GH: {student.github_username || 'Unlinked'}
                          </span>
                        </div>
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontSize: '0.925rem', fontWeight: 800, color: 'var(--text-main)' }}>
                          {m.total_solved || 0}
                        </div>
                        <div style={{ fontSize: '0.675rem', color: 'var(--text-muted)' }}>
                          <span style={{ color: 'var(--easy-color)' }}>E:{m.easy_solved}</span> • 
                          <span style={{ color: 'var(--medium-color)' }}> M:{m.medium_solved}</span> • 
                          <span style={{ color: 'var(--hard-color)' }}> H:{m.hard_solved}</span>
                        </div>
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: m.current_streak > 0 ? '#f97316' : 'var(--text-dim)', fontWeight: 700 }}>
                          <Flame size={14} color={m.current_streak > 0 ? '#f97316' : 'var(--text-dim)'} />
                          {m.current_streak || 0} Days
                        </div>
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 700, color: '#38bdf8' }}>
                          {m.github_commits_year || 0} commits
                        </div>
                        <div style={{ fontSize: '0.675rem', color: 'var(--text-dim)' }}>
                          {(m.top_languages || []).slice(0, 2).join(', ')}
                        </div>
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <span className={`badge ${
                          student.status_tag === 'Exceptional' ? 'badge-success' :
                          student.status_tag === 'At-Risk' ? 'badge-danger' :
                          student.status_tag === 'Needs Attention' ? 'badge-warning' : 'badge-neutral'
                        }`} style={{ fontSize: '0.675rem' }}>
                          {student.status_tag}
                        </span>
                      </td>

                      <td style={{ padding: '1rem', textAlign: 'right' }}>
                        <button
                          onClick={() => setSelectedStudent(student)}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                        >
                          <Eye size={13} /> Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No students matched your search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Assignment Modal */}
      {isAssignmentModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem'
        }}>
          <form onSubmit={handleCreateAssignment} className="glass-card animate-fade-in" style={{
            maxWidth: '550px',
            width: '100%',
            padding: '2rem',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--bg-primary)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Create Coding Sprint Assignment
            </h3>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Assignment Title
              </label>
              <input
                type="text"
                required
                value={newAssignmentTitle}
                onChange={(e) => setNewAssignmentTitle(e.target.value)}
                placeholder="e.g., Sprint 6: Dynamic Programming Top 5"
                className="input-search"
                style={{ paddingLeft: '1rem' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Description & Instructions
              </label>
              <textarea
                rows={2}
                value={newAssignmentDesc}
                onChange={(e) => setNewAssignmentDesc(e.target.value)}
                placeholder="Targeting Google and Amazon interview questions..."
                className="input-search"
                style={{ paddingLeft: '1rem', height: '60px' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Problem Titles (Comma separated)
              </label>
              <input
                type="text"
                value={newAssignmentProblems}
                onChange={(e) => setNewAssignmentProblems(e.target.value)}
                placeholder="Two Sum, 3Sum, Container With Most Water"
                className="input-search"
                style={{ paddingLeft: '1rem' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setIsAssignmentModalOpen(false)}
                className="btn btn-secondary"
                style={{ padding: '0.5rem 1rem', fontSize: '0.825rem' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ padding: '0.5rem 1.25rem', fontSize: '0.825rem' }}
              >
                Publish Assignment
              </button>
            </div>

            {assignmentSuccess && (
              <span style={{ fontSize: '0.8rem', color: 'var(--easy-color)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={15} /> Assignment assigned to {currentBatch.name}!
              </span>
            )}
          </form>
        </div>
      )}

      {/* Student Inspector Modal */}
      {selectedStudent && (
        <StudentDetailInspector
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onUpdateStudent={(updated) => {
            setSelectedStudent(updated);
          }}
        />
      )}
    </div>
  );
}
