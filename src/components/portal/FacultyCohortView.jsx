import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Flame, Trophy, GitBranch,
  Eye, Plus, BookOpen,
  Download, ChevronDown, ChevronUp, Code2, X, RefreshCw, Trash2
} from 'lucide-react';
import { academicDataService, DEFAULT_BATCHES } from '../../services/academicDataService';
import { useAuth } from '../../context/AuthContext';

export function FacultyCohortView({ initialBatchId = 'batch_aiml_2028' }) {
  const navigate = useNavigate();
  const { user, showToast } = useAuth();
  const [selectedBatchId, setSelectedBatchId] = useState(initialBatchId);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('RANK_ASC');
  const [isExpandedBeyondTen, setIsExpandedBeyondTen] = useState(false);
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [newAssignmentTitle, setNewAssignmentTitle] = useState('');
  const [newAssignmentDesc, setNewAssignmentDesc] = useState('');
  const [newAssignmentProblems, setNewAssignmentProblems] = useState('Clone Graph, Course Schedule II, Edit Distance, Word Break');
  const [assignmentSuccess, setAssignmentSuccess] = useState(false);
  const [dataTick, setDataTick] = useState(0);
  const [isSyncingCohort, setIsSyncingCohort] = useState(false);

  useEffect(() => {
    const onUpdate = () => setDataTick(t => t + 1);
    academicDataService.syncFromSupabase().then(onUpdate);
    window.addEventListener('dgi_academic_data_updated', onUpdate);
    return () => window.removeEventListener('dgi_academic_data_updated', onUpdate);
  }, []);

  const students = useMemo(() => {
    return academicDataService.getStudentsByBatch(selectedBatchId);
  }, [selectedBatchId, dataTick]);

  const assignments = useMemo(() => {
    return academicDataService.getAssignments(selectedBatchId);
  }, [selectedBatchId, assignmentSuccess, dataTick]);

  const sortedStudents = useMemo(() => {
    return [...students].sort((a, b) => {
      if (sortBy === 'RANK_ASC') return (a.dept_rank || 99) - (b.dept_rank || 99);
      if (sortBy === 'SOLVED_DESC') return (b.metrics?.total_solved || 0) - (a.metrics?.total_solved || 0);
      if (sortBy === 'STREAK_DESC') return (b.metrics?.current_streak || 0) - (a.metrics?.current_streak || 0);
      if (sortBy === 'RATING_DESC') return (b.metrics?.contest_rating || 0) - (a.metrics?.contest_rating || 0);
      return 0;
    });
  }, [students, sortBy]);

  const topThree = useMemo(() => sortedStudents.slice(0, 3), [sortedStudents]);
  const ranksFourToTen = useMemo(() => sortedStudents.slice(3, 10), [sortedStudents]);
  const ranksElevenPlus = useMemo(() => sortedStudents.slice(10), [sortedStudents]);

  const filteredStudents = useMemo(() => {
    return sortedStudents.filter(s => {
      const matchSearch = s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.roll_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.leetcode_username || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || s.status_tag === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [sortedStudents, searchQuery, statusFilter]);

  const handleSyncAllProfiles = async () => {
    setIsSyncingCohort(true);
    try {
      const summary = await academicDataService.syncAllCohortProfiles({ forceRefresh: true });
      setDataTick(t => t + 1);
      if (showToast) {
        if (summary) {
          showToast(`Synced ${summary.syncedCount} of ${summary.total} profiles (${summary.failedCount} failed/skipped)`);
        } else {
          showToast('Synced live LeetCode & GitHub stats for all enrolled students!');
        }
      }
    } catch (e) {
      if (showToast) showToast('Failed to sync cohort profiles.', 'error');
    } finally {
      setIsSyncingCohort(false);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!newAssignmentTitle.trim()) return;

    try {
      const titlesArray = newAssignmentProblems.split(',').map(p => p.trim()).filter(Boolean);
      await academicDataService.createAssignment({
        batch_id: selectedBatchId,
        title: newAssignmentTitle,
        description: newAssignmentDesc,
        problem_titles: titlesArray,
        due_date: new Date(Date.now() + 7 * 86400000).toISOString(),
        created_by_name: user?.name || 'Prof. Mukesh Bhardwaj'
      });

      setNewAssignmentTitle('');
      setNewAssignmentDesc('');
      setNewAssignmentProblems('');
      setAssignmentSuccess(true);
      setDataTick(t => t + 1);
      setTimeout(() => {
        setAssignmentSuccess(false);
        setIsAssignmentModalOpen(false);
      }, 1200);
    } catch (err) {
      if (showToast) showToast('Failed to create assignment: ' + err.message, 'error');
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    await academicDataService.deleteAssignment(assignmentId);
    setDataTick(t => t + 1);
    if (showToast) showToast('Assignment removed from cohort.');
  };

  const handleOpenInspectorPage = (student) => {
    navigate(`/portal/inspector/${encodeURIComponent(student.roll_number)}`);
  };

  const currentBatch = selectedBatchId === 'all'
    ? { name: 'AI & ML Department — All Batches' }
    : (DEFAULT_BATCHES.find(b => b.id === selectedBatchId) || { name: 'AI & ML Department — Batch 2028' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Banner & Batch Info */}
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
            <span className="badge badge-accent" style={{ fontSize: '0.725rem', color: '#3b82f6', borderColor: '#3b82f6' }}>
              Faculty Mentor Dashboard
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Department of Artificial Intelligence & Machine Learning (AI & ML)
            </span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            {currentBatch.name}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.2rem' }}>
            Academic Cohort Tracking, Batch Assignments & Dossier Export ({students.length} Students)
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              padding: '0.55rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <option value="all">All AIML Batches (Department-Wide)</option>
            {DEFAULT_BATCHES.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          <button
            onClick={handleSyncAllProfiles}
            disabled={isSyncingCohort}
            className="btn btn-secondary"
            style={{ padding: '0.55rem 0.9rem', fontSize: '0.8rem' }}
          >
            <RefreshCw size={14} className={isSyncingCohort ? 'animate-spin' : ''} />
            {isSyncingCohort ? 'Syncing...' : 'Sync Cohort'}
          </button>

          <button
            onClick={() => academicDataService.exportBatchToCSV(selectedBatchId)}
            className="btn btn-secondary"
            style={{ padding: '0.55rem 0.9rem', fontSize: '0.8rem' }}
          >
            <Download size={14} /> Export CSV
          </button>

          <button
            onClick={() => setIsAssignmentModalOpen(true)}
            className="btn btn-primary"
            style={{ padding: '0.55rem 1rem', fontSize: '0.825rem' }}
          >
            <Plus size={15} /> Create Assignment
          </button>
        </div>
      </div>

      {/* 📚 ACTIVE BATCH ASSIGNMENTS & COMPLETION OVERVIEW */}
      <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BookOpen size={18} color="#f97316" />
            Published Department Assignments ({assignments.length})
          </h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Matched against student tracked & recent 25 synced LeetCode problem slugs
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          {assignments.map(asg => {
            const cohort = asg.batch_id === 'all' ? students : academicDataService.getStudentsByBatch(asg.batch_id);
            const completedStudents = cohort.filter(
              st => academicDataService.getAssignmentCompletionForStudent(asg, st).pct === 100
            ).length;
            const cohortTotal = cohort.length || students.length || 1;
            return (
              <div
                key={asg.id}
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>{asg.title}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                      {completedStudents}/{cohortTotal} Completed
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteAssignment(asg.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-dim)',
                        cursor: 'pointer',
                        padding: '0.2rem',
                        display: 'inline-flex',
                        alignItems: 'center'
                      }}
                      title="Delete Assignment"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>{asg.description}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {(asg.problem_titles || []).map((t, i) => (
                    <span key={i} className="badge badge-accent" style={{ fontSize: '0.675rem' }}>{t}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 🏆 UPPER LEVEL LEADERBOARD — TOP 3 PODIUM */}
      {topThree.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Trophy size={18} color="var(--medium-color)" />
              AI & ML Department Leaderboard
            </h2>
            <span style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
              Ranked by LeetCode Solved & Contest Velocity
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.1rem' }}>
            {topThree.map((st, i) => {
              const isGold = i === 0;
              const isSilver = i === 1;
              const rankBadgeColor = isGold ? '#fbbf24' : isSilver ? '#94a3b8' : '#cd7f32';

              return (
                <div
                  key={st.id}
                  className="glass-card"
                  onClick={() => handleOpenInspectorPage(st)}
                  style={{
                    padding: '1.5rem',
                    borderRadius: 'var(--radius-lg)',
                    border: `1px solid ${rankBadgeColor}`,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        background: 'var(--bg-secondary)',
                        border: `2px solid ${rankBadgeColor}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        color: 'var(--text-main)',
                        fontSize: '1rem'
                      }}>
                        {st.full_name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-main)' }}>
                          {st.full_name}
                        </div>
                        <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
                          {st.roll_number}
                        </div>
                      </div>
                    </div>

                    <span className="badge" style={{ background: 'rgba(251, 191, 36, 0.1)', color: rankBadgeColor, borderColor: rankBadgeColor, fontSize: '0.85rem', fontWeight: 800, padding: '0.3rem 0.65rem' }}>
                      #{st.dept_rank}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', background: 'var(--bg-secondary)', padding: '0.75rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.675rem', color: 'var(--text-muted)' }}>Solved</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--easy-color)' }}>{st.metrics?.total_solved || 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.675rem', color: 'var(--text-muted)' }}>Streak</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--medium-color)' }}>{st.metrics?.current_streak || 0}d</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.675rem', color: 'var(--text-muted)' }}>Rating</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>{st.metrics?.contest_rating || 0}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 📊 RANKS #4 TO #10 LIST & "SEE MORE" DROPDOWN */}
      {ranksFourToTen.length > 0 && (
        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Department Ranks #4 to #10
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Click any student row to open candidate portfolio page
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {ranksFourToTen.map((st) => (
              <div
                key={st.id}
                onClick={() => handleOpenInspectorPage(st)}
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--text-muted)', width: '28px' }}>
                    #{st.dept_rank}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>{st.full_name}</div>
                    <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)' }}>{st.roll_number}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--easy-color)' }}>{st.metrics?.total_solved || 0} Solved</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{st.metrics?.current_streak || 0} Day Streak</div>
                  </div>
                  <button className="btn btn-secondary" style={{ padding: '0.35rem 0.65rem', fontSize: '0.725rem' }}>
                    <Eye size={12} /> View Page
                  </button>
                </div>
              </div>
            ))}
          </div>

          {ranksElevenPlus.length > 0 && (
            <>
              {isExpandedBeyondTen && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginTop: '0.55rem' }}>
                  {ranksElevenPlus.map((st) => (
                    <div
                      key={st.id}
                      onClick={() => handleOpenInspectorPage(st)}
                      style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.75rem 1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--text-muted)', width: '28px' }}>
                          #{st.dept_rank}
                        </span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>{st.full_name}</div>
                          <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)' }}>{st.roll_number}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--easy-color)' }}>{st.metrics?.total_solved || 0} Solved</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{st.metrics?.current_streak || 0} Day Streak</div>
                        </div>
                        <button className="btn btn-secondary" style={{ padding: '0.35rem 0.65rem', fontSize: '0.725rem' }}>
                          <Eye size={12} /> View Page
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                <button
                  onClick={() => setIsExpandedBeyondTen(prev => !prev)}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.6rem', fontSize: '0.825rem' }}
                >
                  {isExpandedBeyondTen ? (
                    <> <ChevronUp size={16} /> Hide Students (#11+) </>
                  ) : (
                    <> <ChevronDown size={16} /> See More Students (#11 to #{students.length}) </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* FULL STUDENT ROSTER TABLE */}
      <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
              AI & ML Complete Student Directory
            </h3>
            <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
              Filter by academic standing, search by roll number or handle, and inspect student portfolios
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '210px' }}>
              <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student or roll no..."
                className="input-search"
                style={{ padding: '0.4rem 0.75rem 0.4rem 2.2rem', fontSize: '0.775rem' }}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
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
              <option value="ALL">All Statuses</option>
              <option value="Exceptional">Exceptional</option>
              <option value="Active">Active</option>
              <option value="Needs Attention">Needs Attention</option>
              <option value="At-Risk">At-Risk</option>
            </select>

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
              <option value="RANK_ASC">Rank (#1, #2...)</option>
              <option value="SOLVED_DESC">Solved (High to Low)</option>
              <option value="STREAK_DESC">Daily Streak</option>
              <option value="RATING_DESC">Contest Rating</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.725rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Rank</th>
                <th style={{ padding: '0.75rem 1rem' }}>Roll No</th>
                <th style={{ padding: '0.75rem 1rem' }}>Student Name</th>
                <th style={{ padding: '0.75rem 1rem' }}>Coding Profiles</th>
                <th style={{ padding: '0.75rem 1rem' }}>LeetCode Solved</th>
                <th style={{ padding: '0.75rem 1rem' }}>Streak</th>
                <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => {
                const m = student.metrics || {};
                return (
                  <tr
                    key={student.id}
                    onClick={() => handleOpenInspectorPage(student)}
                    style={{ borderBottom: '1px solid var(--border-color)', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      #{student.dept_rank}
                    </td>

                    <td style={{ padding: '1rem', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {student.roll_number}
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{student.full_name}</div>
                      <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)' }}>{student.email}</div>
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {student.leetcode_username && (
                          <span className="badge" style={{ background: 'rgba(249, 115, 22, 0.1)', color: '#f97316', borderColor: 'rgba(249, 115, 22, 0.25)', fontSize: '0.675rem' }}>
                            <Code2 size={11} /> @{student.leetcode_username}
                          </span>
                        )}
                        {student.github_username && (
                          <span className="badge" style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.25)', fontSize: '0.675rem' }}>
                            <GitBranch size={11} /> @{student.github_username}
                          </span>
                        )}
                      </div>
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <span style={{ fontWeight: 800, color: 'var(--easy-color)' }}>{m.total_solved || 0}</span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginLeft: '0.35rem' }}>problems</span>
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: m.current_streak > 0 ? '#f97316' : 'var(--text-dim)', fontWeight: 700 }}>
                        <Flame size={14} color={m.current_streak > 0 ? '#f97316' : 'var(--text-dim)'} />
                        {m.current_streak || 0}d
                      </div>
                    </td>

                    <td style={{ padding: '1rem' }}>
                      <span className={`badge ${student.status_tag === 'Exceptional' ? 'badge-success' :
                          student.status_tag === 'At-Risk' ? 'badge-danger' :
                            student.status_tag === 'Needs Attention' ? 'badge-warning' : 'badge-neutral'
                        }`} style={{ fontSize: '0.725rem' }}>
                        {student.status_tag}
                      </span>
                    </td>

                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleOpenInspectorPage(student); }}
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                      >
                        <Eye size={13} /> View Page
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No enrolled students match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE ASSIGNMENT MODAL */}
      {isAssignmentModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(12px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem'
        }}>
          <div className="glass-card animate-fade-in" style={{
            width: '100%',
            maxWidth: '520px',
            padding: '2rem',
            borderRadius: 'var(--radius-lg)',
            position: 'relative'
          }}>
            <button
              onClick={() => setIsAssignmentModalOpen(false)}
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>

            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
              Create AI & ML Department Assignment
            </h3>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Assign required DSA problem sets to the {currentBatch.name} cohort.
            </p>

            {assignmentSuccess && (
              <div style={{ padding: '0.6rem 0.85rem', background: 'var(--easy-bg)', color: 'var(--easy-color)', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', marginBottom: '1rem' }}>
                Assignment created and published to cohort!
              </div>
            )}

            <form onSubmit={handleCreateAssignment} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Assignment Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Graph Neural Networks Pre-Requisites"
                  value={newAssignmentTitle}
                  onChange={(e) => setNewAssignmentTitle(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '1rem' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Description & Context
                </label>
                <textarea
                  placeholder="Explain why these DSA problems are assigned..."
                  value={newAssignmentDesc}
                  onChange={(e) => setNewAssignmentDesc(e.target.value)}
                  className="input-search"
                  rows={3}
                  style={{ paddingLeft: '1rem', resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Target Problem Titles (Comma separated)
                </label>
                <input
                  type="text"
                  value={newAssignmentProblems}
                  onChange={(e) => setNewAssignmentProblems(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '1rem' }}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ padding: '0.65rem', marginTop: '0.5rem' }}>
                Publish Assignment to Cohort
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
