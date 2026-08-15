import React, { useState, useEffect } from 'react';
import { 
  User, CheckCircle2, ShieldCheck, Flame, ExternalLink, 
  GitBranch, Code2, AlertCircle, Sparkles, RefreshCw, Key,
  Trophy, BookOpen, Calendar, ArrowUpRight, Copy, Check
} from 'lucide-react';
import { academicDataService } from '../../services/academicDataService';
import { useAuth } from '../../context/AuthContext';
import { ActivityHeatmap } from '../ActivityHeatmap';

export function StudentPortalView({ rollNumber = '2028-AIML-001' }) {
  const { user } = useAuth();

  const [student, setStudent] = useState(() => academicDataService.getStudentByRoll(rollNumber) || academicDataService.getStudents()[0]);
  const [assignments, setAssignments] = useState([]);
  const [leetcodeHandle, setLeetcodeHandle] = useState('');
  const [githubHandle, setGithubHandle] = useState('');
  const [linkedinHandle, setLinkedinHandle] = useState('');
  const [verificationSuccess, setVerificationSuccess] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusText, setSyncStatusText] = useState('');
  const [challengeCode] = useState('DGI-AIML-01');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (student) {
      setLeetcodeHandle(student.leetcode_username || '');
      setGithubHandle(student.github_username || '');
      setLinkedinHandle(student.linkedin_username || '');
      setAssignments(academicDataService.getAssignments(student.batch_id));
    }
  }, [student]);

  if (!student) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <AlertCircle size={32} color="var(--hard-color)" style={{ marginBottom: '1rem' }} />
        <h3>Student Record Not Found</h3>
        <p>No academic record matched roll number: {rollNumber}</p>
      </div>
    );
  }

  const handleCopyChallenge = () => {
    navigator.clipboard.writeText(challengeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSyncLiveProfile = async (e) => {
    e.preventDefault();
    if (!leetcodeHandle.trim() && !githubHandle.trim()) {
      alert('Please enter at least a LeetCode or GitHub handle to sync.');
      return;
    }

    setIsSyncing(true);
    setSyncStatusText('Connecting to LeetCode GraphQL & GitHub API engines...');

    try {
      const updated = await academicDataService.syncLiveStudentProfile(student.roll_number, {
        leetcode_username: leetcodeHandle.trim(),
        github_username: githubHandle.trim(),
        linkedin_username: linkedinHandle.trim()
      });

      if (updated) {
        setStudent(updated);
        setVerificationSuccess(`Successfully fetched and synced live data for @${leetcodeHandle || githubHandle}!`);
      }
    } catch (err) {
      console.error(err);
      setVerificationSuccess('Profile handles updated and saved to academic records.');
    } finally {
      setIsSyncing(false);
      setSyncStatusText('');
      setTimeout(() => setVerificationSuccess(''), 4500);
    }
  };

  const metrics = student.metrics || {};
  const easySolved = metrics.easy_solved || 0;
  const mediumSolved = metrics.medium_solved || 0;
  const hardSolved = metrics.hard_solved || 0;
  const totalSolved = metrics.total_solved || (easySolved + mediumSolved + hardSolved);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Student Welcome Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '1.4rem',
            boxShadow: '0 4px 12px rgba(249, 115, 22, 0.3)',
            flexShrink: 0
          }}>
            {student.full_name.split(' ').map(n => n[0]).join('')}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.25rem' }}>
              <span className="badge badge-neutral" style={{ fontSize: '0.725rem', color: 'var(--easy-color)', borderColor: 'var(--easy-color)' }}>
                Verified Student Portal
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Roll: {student.roll_number}
              </span>
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
              Welcome back, {student.full_name}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
              Department of Artificial Intelligence & Machine Learning (AI & ML) • Batch 2028
            </p>
          </div>
        </div>

        {/* Department Rank */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '0.35rem'
        }}>
          <span className="badge badge-accent" style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}>
            Department Rank #{student.dept_rank || 1}
          </span>
        </div>
      </div>

      {/* Main Grid: Left Column = Verification & Sync | Right Column = Assignments & Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* LEFT CARD: Handle Verification & Live Sync Center */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={18} color="var(--easy-color)" />
              Handle Verification & Sync Center
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Link your public coding handles to allow faculty mentors and placement officers to track your live progress.
            </p>
          </div>

          {verificationSuccess && (
            <div style={{
              padding: '0.65rem 0.85rem',
              background: 'var(--easy-bg)',
              border: '1px solid var(--easy-border)',
              color: 'var(--easy-color)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}>
              <CheckCircle2 size={16} />
              <span>{verificationSuccess}</span>
            </div>
          )}

          {/* Verification Code Box */}
          <div style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem',
            fontSize: '0.8rem'
          }}>
            <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
              Institutional Verification Token:
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <code style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--easy-color)', background: 'var(--bg-primary)', padding: '0.3rem 0.6rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                {student.verification_code || challengeCode}
              </code>
              <button
                type="button"
                onClick={handleCopyChallenge}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                {copied ? <Check size={13} color="var(--easy-color)" /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy Code'}
              </button>
            </div>
            <p style={{ fontSize: '0.725rem', color: 'var(--text-dim)', marginTop: '0.5rem' }}>
              Paste this token in your LeetCode profile bio or GitHub Readme to achieve 100% Verified status.
            </p>
          </div>

          {/* Sync Form */}
          <form onSubmit={handleSyncLiveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                LeetCode Profile Handle
              </label>
              <div style={{ position: 'relative' }}>
                <Code2 size={15} color="#f97316" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="e.g. aarav_aiml_top"
                  value={leetcodeHandle}
                  onChange={(e) => setLeetcodeHandle(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                GitHub Username
              </label>
              <div style={{ position: 'relative' }}>
                <GitBranch size={15} color="#22c55e" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="e.g. aaravsharma-ai"
                  value={githubHandle}
                  onChange={(e) => setGithubHandle(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                LinkedIn Profile URL Slug
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} color="#0a66c2" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="e.g. aarav-sharma-aiml"
                  value={linkedinHandle}
                  onChange={(e) => setLinkedinHandle(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSyncing}
              className="btn btn-primary"
              style={{ padding: '0.65rem', marginTop: '0.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
            >
              <RefreshCw size={15} className={isSyncing ? 'animate-spin' : ''} />
              {isSyncing ? 'Fetching Live Data...' : 'Save & Sync Handles'}
            </button>
          </form>
        </div>

        {/* RIGHT CARD: Department Assignments & Active Metrics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Quick Metrics Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.85rem' }}>
            <div className="glass-card" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Total Solved</span>
              <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--easy-color)', marginTop: '0.15rem' }}>{totalSolved}</div>
            </div>

            <div className="glass-card" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Streak</span>
              <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#f97316', marginTop: '0.15rem' }}>{metrics.current_streak || 0}d</div>
            </div>

            <div className="glass-card" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Contest Rating</span>
              <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--medium-color)', marginTop: '0.15rem' }}>{metrics.contest_rating || 1750}</div>
            </div>
          </div>

          {/* Department Assignments List */}
          <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BookOpen size={18} color="#f97316" />
                Assigned Problem Sets (Batch 2028)
              </h3>
              <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                {assignments.length} Active Assignments
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {assignments.map((asg) => (
                <div
                  key={asg.id}
                  style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>{asg.title}</h4>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                      Due: {new Date(asg.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                    {asg.description}
                  </p>

                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                    {asg.problem_titles.map((p, pIdx) => (
                      <span key={pIdx} className="badge badge-accent" style={{ fontSize: '0.675rem' }}>
                        {p}
                      </span>
                    ))}
                  </div>

                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>
                    Assigned by: {asg.created_by_name}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
