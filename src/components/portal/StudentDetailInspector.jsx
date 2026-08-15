import React, { useState, useMemo } from 'react';
import { 
  X, ExternalLink, Flame, Trophy, GitBranch, Star, Code2, 
  CheckCircle2, AlertTriangle, ShieldCheck, FileText, Save,
  Calendar, Layers, Sparkles
} from 'lucide-react';
import { academicDataService } from '../../services/academicDataService';

export function StudentDetailInspector({ student, onClose, onUpdateStudent }) {
  if (!student) return null;

  const [notes, setNotes] = useState(student.mentor_notes || '');
  const [statusTag, setStatusTag] = useState(student.status_tag || 'Active');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Compute 52-week heatmap from student's authentic submission_calendar
  const heatmapData = useMemo(() => {
    const calendar = student.metrics?.submission_calendar || {};
    const today = new Date();
    const totalDays = 364;
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - (totalDays - 1));
    const dayOfWeek = startDate.getDay();
    startDate.setDate(startDate.getDate() - dayOfWeek);

    const daysList = [];
    const dateIter = new Date(startDate);
    const months = [];
    let lastMonth = -1;

    for (let i = 0; i < 364; i++) {
      const dateStr = dateIter.toISOString().slice(0, 10);
      const monthIdx = dateIter.getMonth();
      const weekIdx = Math.floor(i / 7);

      if (monthIdx !== lastMonth && dateIter.getDate() <= 7) {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        months.push({ name: monthNames[monthIdx], weekIdx });
        lastMonth = monthIdx;
      }

      const count = calendar[dateStr] || 0;
      daysList.push({
        date: dateStr,
        count,
        formattedDate: dateIter.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      });

      dateIter.setDate(dateIter.getDate() + 1);
    }

    const weekChunks = [];
    for (let i = 0; i < daysList.length; i += 7) {
      weekChunks.push(daysList.slice(i, i + 7));
    }

    return {
      weeks: weekChunks,
      monthHeaders: months
    };
  }, [student]);

  const getColorLevel = (count) => {
    if (count === 0) return 'var(--bg-secondary)';
    if (count === 1) return 'rgba(249, 115, 22, 0.45)';
    if (count === 2) return 'rgba(249, 115, 22, 0.75)';
    if (count >= 3) return '#f97316';
    return 'var(--bg-secondary)';
  };

  const handleSaveNotes = (e) => {
    e.preventDefault();
    setIsSaving(true);
    const updated = academicDataService.updateStudentNote(student.id, notes, statusTag);
    setIsSaving(false);
    setSaveSuccess(true);
    if (onUpdateStudent && updated) onUpdateStudent(updated);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const m = student.metrics || {};
  const easyPct = m.total_solved ? Math.round((m.easy_solved / m.total_solved) * 100) : 0;
  const medPct = m.total_solved ? Math.round((m.medium_solved / m.total_solved) * 100) : 0;
  const hardPct = m.total_solved ? Math.round((m.hard_solved / m.total_solved) * 100) : 0;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem',
      overflowY: 'auto'
    }}>
      <div className="glass-card animate-fade-in" style={{
        maxWidth: '1000px',
        width: '100%',
        maxHeight: '92vh',
        overflowY: 'auto',
        borderRadius: 'var(--radius-lg)',
        background: 'var(--bg-primary)',
        border: '1px solid var(--border-highlight)',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        padding: '2rem'
      }}>
        {/* Top Bar with Student Identity & Close Button */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                {student.full_name}
              </h2>
              <span className="badge badge-neutral" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                Roll: {student.roll_number}
              </span>
              <span className={`badge ${
                statusTag === 'Exceptional' ? 'badge-success' :
                statusTag === 'At-Risk' ? 'badge-danger' :
                statusTag === 'Needs Attention' ? 'badge-warning' : 'badge-neutral'
              }`} style={{ fontSize: '0.75rem' }}>
                {statusTag}
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              {student.email} • Computer Science & Engineering (Batch 2026)
            </p>
          </div>

          <button 
            onClick={onClose}
            className="btn btn-secondary"
            style={{ padding: '0.45rem', borderRadius: '50%' }}
            title="Close Inspector"
          >
            <X size={18} />
          </button>
        </div>

        {/* Verified External Profile Action Links */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          background: 'var(--bg-secondary)',
          padding: '0.85rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)'
        }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShieldCheck size={16} color="var(--easy-color)" />
            Verified External Profiles:
          </span>

          {student.leetcode_username ? (
            <a 
              href={`https://leetcode.com/u/${student.leetcode_username}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="badge badge-neutral"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#f97316', borderColor: 'rgba(249, 115, 22, 0.4)' }}
            >
              <Code2 size={13} color="#f97316" />
              LeetCode: @{student.leetcode_username}
              <ExternalLink size={11} />
            </a>
          ) : (
            <span style={{ fontSize: '0.75rem', color: 'var(--hard-color)' }}>LeetCode Not Linked</span>
          )}

          {student.github_username ? (
            <a 
              href={`https://github.com/${student.github_username}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="badge badge-neutral"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
            >
              <GitBranch size={13} color="#38bdf8" />
              GitHub: @{student.github_username}
              <ExternalLink size={11} />
            </a>
          ) : (
            <span style={{ fontSize: '0.75rem', color: 'var(--hard-color)' }}>GitHub Not Linked</span>
          )}
        </div>

        {/* Macro KPI Strip */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '0.85rem'
        }}>
          <div className="glass-card" style={{ padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>Total Solved</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>{m.total_solved || 0}</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', display: 'block', marginTop: '0.2rem' }}>problems practice</span>
          </div>

          <div className="glass-card" style={{ padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>Current Streak</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f97316', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Flame size={20} color="#f97316" /> {m.current_streak || 0} Days
            </span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', display: 'block', marginTop: '0.2rem' }}>{m.active_days_year || 0} active days / yr</span>
          </div>

          <div className="glass-card" style={{ padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>Contest Rating</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--medium-color)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Trophy size={18} color="var(--medium-color)" /> {m.contest_rating || 0}
            </span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', display: 'block', marginTop: '0.2rem' }}>global percentile</span>
          </div>

          <div className="glass-card" style={{ padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>GitHub Commits</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#38bdf8' }}>{m.github_commits_year || 0}</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', display: 'block', marginTop: '0.2rem' }}>past 365 days</span>
          </div>
        </div>

        {/* Problem Breakdown Difficulty Meter */}
        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Difficulty Distribution Breakdown
            </h4>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Easy: <strong style={{ color: 'var(--easy-color)' }}>{m.easy_solved}</strong> | 
              Med: <strong style={{ color: 'var(--medium-color)' }}> {m.medium_solved}</strong> | 
              Hard: <strong style={{ color: 'var(--hard-color)' }}> {m.hard_solved}</strong>
            </span>
          </div>

          <div style={{ width: '100%', height: '10px', background: 'var(--bg-secondary)', borderRadius: '999px', display: 'flex', overflow: 'hidden' }}>
            <div style={{ width: `${easyPct}%`, background: 'var(--easy-color)' }} title={`Easy: ${m.easy_solved}`} />
            <div style={{ width: `${medPct}%`, background: 'var(--medium-color)' }} title={`Medium: ${m.medium_solved}`} />
            <div style={{ width: `${hardPct}%`, background: 'var(--hard-color)' }} title={`Hard: ${m.hard_solved}`} />
          </div>
        </div>

        {/* 365-Day Authentic LeetCode Heatmap */}
        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <h4 style={{ fontSize: '0.925rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Calendar size={16} color="#f97316" />
            LeetCode 365-Day Authentic Submission Heatmap
          </h4>

          <div style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
            <div style={{ minWidth: '800px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(52, 1fr)', gap: '3px' }}>
                {heatmapData.weeks.map((week, wIdx) => (
                  <div key={wIdx} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 12px)', gap: '3px' }}>
                    {week.map((day, dIdx) => (
                      <div
                        key={dIdx}
                        title={`${day.formattedDate}: ${day.count} submissions`}
                        style={{
                          width: '100%',
                          height: '12px',
                          borderRadius: '2px',
                          background: getColorLevel(day.count),
                          border: day.count > 0 ? '1px solid rgba(249, 115, 22, 0.4)' : '1px solid var(--border-color)',
                          boxShadow: day.count >= 3 ? '0 0 6px rgba(249, 115, 22, 0.6)' : 'none'
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* GitHub Project Velocity & Public Repositories */}
        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <h4 style={{ fontSize: '0.925rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <GitBranch size={16} color="#38bdf8" />
            GitHub Projects & Engineering Velocity
          </h4>

          {m.recent_repositories && m.recent_repositories.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem' }}>
              {m.recent_repositories.map((repo, idx) => (
                <div key={idx} style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.85rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>{repo.name}</span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{repo.updatedAt}</span>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.35, flex: 1 }}>
                    {repo.description}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.35rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <span className="badge badge-neutral" style={{ padding: '0.15rem 0.45rem', fontSize: '0.65rem' }}>{repo.lang}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      <Star size={11} color="var(--medium-color)" /> {repo.stars}
                    </span>
                    <span>{repo.commits} commits</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontStyle: 'italic' }}>
              No public repository activity indexed for this candidate.
            </p>
          )}
        </div>

        {/* Professor Internal Grading & Assessment Notes */}
        <form onSubmit={handleSaveNotes} className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h4 style={{ fontSize: '0.925rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={16} color="var(--accent-btn-bg)" />
              Faculty Assessment & Status Flag
            </h4>

            {/* Status Tag Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status Flag:</span>
              <select 
                value={statusTag} 
                onChange={(e) => setStatusTag(e.target.value)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-main)',
                  padding: '0.35rem 0.65rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.8rem',
                  outline: 'none'
                }}
              >
                <option value="Exceptional">Exceptional (Tier-1 Ready)</option>
                <option value="Active">Active & Consistent</option>
                <option value="Needs Attention">Needs Attention (Low Velocity)</option>
                <option value="At-Risk">At-Risk (Inactive)</option>
              </select>
            </div>
          </div>

          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write internal faculty notes on this candidate's interview preparation, DSA strengths, project quality..."
            style={{
              width: '100%',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem',
              color: 'var(--text-main)',
              fontSize: '0.85rem',
              outline: 'none',
              fontFamily: 'var(--font-sans)',
              resize: 'vertical'
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.75rem' }}>
            <button 
              type="submit" 
              disabled={isSaving}
              className="btn btn-primary"
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.825rem' }}
            >
              <Save size={14} /> {isSaving ? 'Saving...' : 'Save Faculty Evaluation'}
            </button>

            {saveSuccess && (
              <span style={{ fontSize: '0.8rem', color: 'var(--easy-color)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={15} /> Notes updated in institutional ledger!
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
