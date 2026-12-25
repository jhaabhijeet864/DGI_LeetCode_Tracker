import React, { useState, useEffect } from 'react';
import {
  User, CheckCircle2, ShieldCheck, ExternalLink,
  GitBranch, Code2, AlertCircle, RefreshCw,
  BookOpen, Copy, Check, Hash, Circle
} from 'lucide-react';
import { academicDataService } from '../../services/academicDataService';
import { useAuth } from '../../context/AuthContext';

function slugifyProblemTitle(title) {
  return (title || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function StudentPortalView({ rollNumber: propRollNumber }) {
  const { user, updateUserProfile } = useAuth();

  const resolveActiveStudent = () => {
    if (propRollNumber) {
      const byProp = academicDataService.getStudentByRoll(propRollNumber);
      if (byProp) return byProp;
    }
    if (user) {
      const byUser = academicDataService.getStudentForUser(user);
      if (byUser) return byUser;
      if (!['faculty', 'professor', 'hod', 'org_admin', 'superadmin'].includes(user.role)) {
        return academicDataService.registerOrSyncStudent(user);
      }
    }
    return null;
  };

  const [student, setStudent] = useState(resolveActiveStudent);
  const [assignments, setAssignments] = useState([]);
  const [rollNumberInput, setRollNumberInput] = useState('');
  const [batchInput, setBatchInput] = useState('Batch 2028');
  const [leetcodeHandle, setLeetcodeHandle] = useState('');
  const [githubHandle, setGithubHandle] = useState('');
  const [linkedinHandle, setLinkedinHandle] = useState('');
  const [isFormDirty, setIsFormDirty] = useState(false);
  const [hydratedStudentKey, setHydratedStudentKey] = useState(null);
  const [verificationSuccess, setVerificationSuccess] = useState('');
  const [syncError, setSyncError] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [copied, setCopied] = useState(false);

  const challengeCode = student?.verification_code || (
    student?.roll_number
      ? `DGI-AIML-${String(student.roll_number).replace(/[^A-Z0-9]/gi, '').slice(-4).toUpperCase() || '0000'}`
      : 'DGI-AIML-PENDING'
  );

  useEffect(() => {
    academicDataService.syncFromSupabase();

    const handleUpdate = () => {
      const active = resolveActiveStudent();
      setStudent(active);
    };

    window.addEventListener('dgi_academic_data_updated', handleUpdate);
    return () => {
      window.removeEventListener('dgi_academic_data_updated', handleUpdate);
    };
  }, []);

  useEffect(() => {
    const active = resolveActiveStudent();
    setStudent(active);
  }, [user, propRollNumber]);

  useEffect(() => {
    if (student) {
      const studentIdentityKey = student.user_id || student.id || student.email || student.roll_number;
      if (!isFormDirty || studentIdentityKey !== hydratedStudentKey) {
        setRollNumberInput(student.roll_number || '');
        setBatchInput(student.batch ? student.batch.replace(/\s*\([^)]*\)/g, '').trim() : 'Batch 2028');
        setLeetcodeHandle(student.leetcode_username || '');
        setGithubHandle(student.github_username || '');
        setLinkedinHandle(student.linkedin_username || '');
        setHydratedStudentKey(studentIdentityKey);
        setIsFormDirty(false);
      }
      setAssignments(academicDataService.getAssignments(student.batch_id));
    } else {
      setAssignments(academicDataService.getAssignments('batch_aiml_2028'));
    }
  }, [student, isFormDirty, hydratedStudentKey]);

  if (!student) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <AlertCircle size={32} color="var(--hard-color)" style={{ marginBottom: '1rem' }} />
        <h3>No Enrolled Student Selected</h3>
        <p>Sign up or log in with a student account to verify your handles and track assigned problem sets.</p>
      </div>
    );
  }

  const handleCopyChallenge = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(student.verification_code || challengeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSyncLiveProfile = async (e) => {
    e.preventDefault();
    setSyncError('');
    setVerificationSuccess('');

    const cleanRoll = (rollNumberInput || student.roll_number || '').trim().toUpperCase();
    const cleanBatch = batchInput || student.batch || 'Batch 2028';
    const cleanLc = leetcodeHandle.trim().replace(/^https?:\/\/(www\.)?leetcode\.com\/(u\/)?/i, '').replace(/\/$/, '');
    const cleanGh = githubHandle.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/$/, '');
    const cleanLi = linkedinHandle.trim();

    if (!cleanRoll || !/^\d{10,15}$/.test(cleanRoll)) {
      setSyncError('Please enter a valid 10 to 15-digit numeric University Roll Number.');
      return;
    }

    if (!cleanLc && !cleanGh) {
      setSyncError('Please enter at least a LeetCode or GitHub username to sync.');
      return;
    }

    setIsSyncing(true);

    try {
      const handleUpdateRes = academicDataService.updateStudentHandles(student.roll_number, {
        user_id: user?.id || student.user_id,
        email: user?.email || student.email,
        new_roll_number: cleanRoll,
        batch: cleanBatch,
        leetcode_username: cleanLc,
        github_username: cleanGh,
        linkedin_username: cleanLi
      });

      if (handleUpdateRes?.error) {
        setSyncError(handleUpdateRes.error);
        setIsSyncing(false);
        return;
      }

      const updated = await academicDataService.syncLiveStudentProfile(
        cleanRoll,
        {
          user_id: user?.id || student.user_id,
          email: user?.email || student.email,
          leetcode_username: cleanLc,
          github_username: cleanGh,
          linkedin_username: cleanLi
        },
        {
          forceRefresh: true,
          user_id: user?.id || student.user_id,
          email: user?.email || student.email
        }
      );

      if (updateUserProfile && user && user.role === 'student') {
        await updateUserProfile({
          roll_number: cleanRoll,
          rollNumber: cleanRoll,
          batch: cleanBatch,
          leetcode_username: cleanLc,
          github_username: cleanGh,
          linkedin_username: cleanLi
        });
      }

      if (
        rollNumberInput.trim() === cleanRoll &&
        batchInput === cleanBatch &&
        leetcodeHandle.trim() === cleanLc &&
        githubHandle.trim() === cleanGh &&
        linkedinHandle.trim() === cleanLi
      ) {
        setIsFormDirty(false);
      }
      if (updated) {
        setStudent({ ...updated });
        setAssignments(academicDataService.getAssignments(updated.batch_id));
        const syncStatus = updated.lastSyncStatus;
        if (syncStatus && syncStatus.anySynced === false) {
          setSyncError(`Handles saved locally, but live profile fetch failed for @${cleanLc || cleanGh}. Please verify the username exists.`);
        } else {
          setVerificationSuccess(`Handles saved and live metrics synced for @${cleanLc || cleanGh}!`);
        }
      }
    } catch (err) {
      setSyncError('Handles saved locally, but live metric synchronization encountered an error.');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setVerificationSuccess(''), 4500);
    }
  };

  const handleToggleAssignedProblem = async (problemTitle) => {
    if (!student) return;
    const updated = await academicDataService.toggleAssignmentProblemForStudent(student.roll_number, problemTitle);
    if (updated) {
      setStudent({ ...updated });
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
            {student.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
              <span
                className="badge badge-neutral"
                style={{
                  fontSize: '0.725rem',
                  color: (student.leetcode_username || student.github_username) ? 'var(--easy-color)' : 'var(--medium-color)',
                  borderColor: (student.leetcode_username || student.github_username) ? 'var(--easy-color)' : 'var(--medium-color)'
                }}
              >
                {(student.leetcode_username || student.github_username)
                  ? (metrics.last_synced_at ? 'Handles Linked • Synced' : 'Handles Linked')
                  : 'Student Cohort Portal'}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'monospace', fontWeight: 700 }}>
                Roll: {student.roll_number}
              </span>
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
              Welcome, {student.full_name}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
              {student.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)'} • {student.batch || 'Batch 2028'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
          <span className="badge badge-accent" style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}>
            Department Rank #{student.dept_rank || 1}
          </span>
        </div>
      </div>

      {/* Main Grid */}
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
              Link your public coding handles so your H.O.D. and faculty mentors can track your live progress automatically.
            </p>
          </div>

          {syncError && (
            <div style={{
              padding: '0.65rem 0.85rem',
              background: 'var(--hard-bg)',
              border: '1px solid var(--hard-border)',
              color: 'var(--hard-color)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}>
              <AlertCircle size={16} />
              <span>{syncError}</span>
            </div>
          )}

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
              Paste this token in your LeetCode profile bio or GitHub Readme for verified status.
            </p>
          </div>

          <form onSubmit={handleSyncLiveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  University Roll Number
                </label>
                <div style={{ position: 'relative' }}>
                  <Hash size={15} color="#f97316" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    placeholder="13-digit University Roll No."
                    value={rollNumberInput}
                    disabled={isSyncing}
                    onChange={(e) => { setRollNumberInput(e.target.value); setIsFormDirty(true); }}
                    className="input-search"
                    style={{ paddingLeft: '2.5rem', fontFamily: 'monospace', fontWeight: 700 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                  Batch Cohort
                </label>
                <select
                  value={batchInput}
                  disabled={isSyncing}
                  onChange={(e) => { setBatchInput(e.target.value); setIsFormDirty(true); }}
                  className="input-search"
                  style={{ paddingLeft: '0.75rem', cursor: isSyncing ? 'not-allowed' : 'pointer' }}
                >
                  <option value="Batch 2027">Batch 2027</option>
                  <option value="Batch 2028">Batch 2028</option>
                  <option value="Batch 2029">Batch 2029</option>
                  <option value="Batch 2030">Batch 2030</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                LeetCode Profile Handle
              </label>
              <div style={{ position: 'relative' }}>
                <Code2 size={15} color="#f97316" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="e.g. aarav_aiml"
                  value={leetcodeHandle}
                  disabled={isSyncing}
                  onChange={(e) => { setLeetcodeHandle(e.target.value); setIsFormDirty(true); }}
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
                  disabled={isSyncing}
                  onChange={(e) => { setGithubHandle(e.target.value); setIsFormDirty(true); }}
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
                  disabled={isSyncing}
                  onChange={(e) => { setLinkedinHandle(e.target.value); setIsFormDirty(true); }}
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
              <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--medium-color)', marginTop: '0.15rem' }}>
                {metrics.contest_rating && metrics.contest_rating > 0 && metrics.contest_rating !== 1500
                  ? metrics.contest_rating
                  : '—'}
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BookOpen size={18} color="#f97316" />
                Assigned Problem Sets
              </h3>
              <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                {assignments.length} Active Assignments
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {assignments.map((asg) => {
                const progress = academicDataService.getAssignmentCompletionForStudent(asg, student);
                return (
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
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>{asg.title}</h4>
                      <span className={`badge ${progress.pct === 100 ? 'badge-easy' : 'badge-neutral'}`} style={{ fontSize: '0.675rem' }}>
                        {progress.solvedCount}/{progress.totalCount} Solved ({progress.pct}%)
                      </span>
                    </div>

                    <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', lineHeight: 1.4, margin: 0 }}>
                      {asg.description}
                    </p>

                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                      {(asg.problem_titles || []).map((p, pIdx) => {
                        const slug = slugifyProblemTitle(p);
                        const isDone = progress.solvedMap[p];
                        return (
                          <div
                            key={pIdx}
                            className={`badge ${isDone ? 'badge-easy' : 'badge-accent'}`}
                            style={{ fontSize: '0.675rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.55rem' }}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleAssignedProblem(p)}
                              style={{
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer',
                                color: 'inherit',
                                display: 'inline-flex',
                                alignItems: 'center'
                              }}
                              title={isDone ? 'Mark as unsolved' : 'Mark as solved'}
                            >
                              {isDone ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                            </button>
                            <a
                              href={`https://leetcode.com/problems/${slug}/`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'inherit', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                            >
                              <span>{p}</span>
                              <ExternalLink size={10} />
                            </a>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>
                      Assigned by: {asg.created_by_name} • Due: {new Date(asg.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
