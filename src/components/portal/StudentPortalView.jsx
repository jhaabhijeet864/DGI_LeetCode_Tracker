import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, Code2, GitBranch, Flame, Trophy, CheckCircle2, 
  Clock, BookOpen, ExternalLink, Sparkles, AlertCircle, Copy, Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { academicDataService } from '../../services/academicDataService';
import { profileSyncService } from '../../services/profileSyncService';
import { ActivityHeatmap } from '../ActivityHeatmap';

export function StudentPortalView() {
  const { user } = useAuth();
  
  // Default to student 01 (Abhijeet Jha) for demonstration
  const [student, setStudent] = useState(() => {
    const all = academicDataService.getStudents();
    return all.find(s => s.email === user?.email) || all[0];
  });

  const [leetcodeInput, setLeetcodeInput] = useState(student?.leetcode_username || '');
  const [githubInput, setGithubInput] = useState(student?.github_username || '');
  const [challengeCode] = useState(student?.verification_code || 'DGI-7821');
  const [copied, setCopied] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);

  const assignments = useMemo(() => {
    return academicDataService.getAssignments(student?.batch_id || 'batch_cse_2026_a');
  }, [student]);

  const [completedProblems, setCompletedProblems] = useState({});

  const toggleProblem = (assignmentId, title) => {
    const key = `${assignmentId}_${title}`;
    setCompletedProblems(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleCopyChallenge = () => {
    navigator.clipboard.writeText(challengeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleVerifyHandles = (e) => {
    e.preventDefault();
    setIsVerifying(true);

    setTimeout(() => {
      const updated = academicDataService.verifyHandles(student.id, {
        leetcode_username: leetcodeInput,
        github_username: githubInput
      });
      if (updated) setStudent(updated);
      setIsVerifying(false);
      setVerifySuccess(true);
      setTimeout(() => setVerifySuccess(false), 3000);
    }, 1000);
  };

  const m = student.metrics || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Student Welcome Banner */}
      <div className="glass-card" style={{
        padding: '2rem',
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
            <span className="badge badge-success" style={{ fontSize: '0.725rem', fontWeight: 700 }}>
              Academic Portal Active
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Roll: {student.roll_number} • CSE 2026 — Section A
            </span>
          </div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            {student.full_name}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.2rem' }}>
            Dronacharya Group of Institutions • Computer Science & Engineering
          </p>
        </div>

        {/* Status Tag Pill */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '0.35rem'
        }}>
          <span className="badge badge-success" style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}>
            Status: {student.status_tag}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
            Batch Rank: <strong style={{ color: 'var(--medium-color)' }}>#1 in Section A</strong>
          </span>
        </div>
      </div>

      {/* Verified Handle Connection & Anti-Spoofing Manager */}
      <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={18} color="var(--easy-color)" />
              Official Coding Profile Verification
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Link and verify your handles to synchronize with department placement analytics
            </p>
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'var(--bg-secondary)',
            padding: '0.35rem 0.75rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-color)',
            fontSize: '0.775rem'
          }}>
            <span style={{ color: 'var(--text-dim)' }}>Verification Token:</span>
            <strong style={{ color: 'var(--text-main)', fontFamily: 'monospace' }}>{challengeCode}</strong>
            <button 
              onClick={handleCopyChallenge} 
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0 0.2rem' }}
              title="Copy Token"
            >
              {copied ? <Check size={12} color="var(--easy-color)" /> : <Copy size={12} />}
            </button>
          </div>
        </div>

        {/* Verification Instruction Note */}
        <div style={{
          background: 'rgba(59, 130, 246, 0.08)',
          border: '1px solid rgba(59, 130, 246, 0.2)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.85rem 1rem',
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
          lineHeight: 1.45,
          marginBottom: '1.25rem'
        }}>
          💡 <strong>Anti-Spoofing Requirement:</strong> To prevent handle hijacking, please paste your unique token <strong style={{ color: '#38bdf8' }}>{challengeCode}</strong> anywhere inside your public LeetCode profile bio for 60 seconds, then click <strong>Verify Handles</strong> below.
        </div>

        <form onSubmit={handleVerifyHandles} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', alignItems: 'flex-end' }}>
          <div>
            <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
              LeetCode Username
            </label>
            <div style={{ position: 'relative' }}>
              <Code2 size={16} color="#f97316" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={leetcodeInput}
                onChange={(e) => setLeetcodeInput(e.target.value)}
                placeholder="e.g., jhaabhijeet864"
                className="input-search"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
              GitHub Username
            </label>
            <div style={{ position: 'relative' }}>
              <GitBranch size={16} color="#38bdf8" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={githubInput}
                onChange={(e) => setGithubInput(e.target.value)}
                placeholder="e.g., jhaabhijeet864"
                className="input-search"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="btn btn-primary"
            style={{ padding: '0.65rem 1.25rem', fontSize: '0.85rem', height: '40px' }}
          >
            {isVerifying ? 'Validating Token...' : 'Verify & Lock Handles'}
          </button>
        </form>

        {verifySuccess && (
          <div style={{ marginTop: '0.85rem', color: 'var(--easy-color)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <CheckCircle2 size={15} /> Handles verified and synchronized with DGI academic registry!
          </div>
        )}
      </div>

      {/* Macro Scorecard Strip */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1rem'
      }}>
        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Verified Solved</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
            {m.total_solved}
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--easy-color)' }}>{m.easy_solved}E • {m.medium_solved}M • {m.hard_solved}H</span>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Current Streak</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f97316', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Flame size={20} color="#f97316" /> {m.current_streak} Days
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{m.active_days_year} active days this year</span>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Contest Rating</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--medium-color)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Trophy size={18} color="var(--medium-color)" /> {m.contest_rating}
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Top 3% of college</span>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>GitHub Commits</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#38bdf8', marginTop: '0.2rem' }}>
            {m.github_commits_year}
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Across 3 active repositories</span>
        </div>
      </div>

      {/* 365-Day Activity Heatmap */}
      <ActivityHeatmap solvedCount={m.total_solved} />

      {/* Assigned Coding Sprints Checklist */}
      <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BookOpen size={18} color="var(--accent-btn-bg)" />
              Assigned Department Coding Sprints
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Solve and mark problem completions for faculty review
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {assignments.map((asgn, aIdx) => (
            <div key={aIdx} style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <div>
                  <strong style={{ fontSize: '0.95rem', color: 'var(--text-main)' }}>{asgn.title}</strong>
                  <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    {asgn.description}
                  </p>
                </div>
                <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                  Due: {new Date(asgn.due_date).toLocaleDateString()}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.75rem' }}>
                {asgn.problem_titles.map((title, pIdx) => {
                  const isDone = completedProblems[`${asgn.id}_${title}`];
                  return (
                    <div 
                      key={pIdx}
                      onClick={() => toggleProblem(asgn.id, title)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: isDone ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-card)',
                        border: isDone ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-color)',
                        padding: '0.5rem 0.85rem',
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div style={{
                          width: '16px',
                          height: '16px',
                          borderRadius: '4px',
                          border: isDone ? 'none' : '1px solid var(--border-color)',
                          background: isDone ? 'var(--easy-color)' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {isDone && <Check size={12} color="#000" />}
                        </div>
                        <span style={{ fontSize: '0.825rem', color: isDone ? 'var(--text-main)' : 'var(--text-muted)', textDecoration: isDone ? 'line-through' : 'none' }}>
                          {title}
                        </span>
                      </div>

                      <a
                        href={`https://leetcode.com/problemset/all/?search=${encodeURIComponent(title)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{ fontSize: '0.725rem', color: '#f97316', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                      >
                        Open on LC <ExternalLink size={10} />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
