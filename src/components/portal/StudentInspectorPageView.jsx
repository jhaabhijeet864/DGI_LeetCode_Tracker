import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ExternalLink, ShieldCheck, Flame, Trophy, GitBranch, 
  Code2, Linkedin, BookOpen, AlertCircle, CheckCircle2, Calendar, 
  Award, Star, ArrowUpRight, BarChart2, TrendingUp, Cpu, Save,
  Clock, Check, Layers, User, FileText, Download, Sparkles, RefreshCw
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, 
  AreaChart, Area 
} from 'recharts';
import { academicDataService } from '../../services/academicDataService';
import { profileSyncService } from '../../services/profileSyncService';
import { loadProblemsDataset } from '../../services/problemsLoaderService';

export function StudentInspectorPageView({ rollNumber: propRollNumber }) {
  const params = useParams();
  const navigate = useNavigate();

  const rawRoll = propRollNumber || params.rollNumber || '2028-AIML-001';
  const rollNumber = decodeURIComponent(rawRoll);
  const [dataTick, setDataTick] = useState(0);
  const student = useMemo(() => academicDataService.getStudentByRoll(rollNumber), [rollNumber, dataTick]);

  useEffect(() => {
    const onUpdate = () => setDataTick(t => t + 1);
    academicDataService.syncFromSupabase().then(onUpdate);
    window.addEventListener('dgi_academic_data_updated', onUpdate);
    return () => window.removeEventListener('dgi_academic_data_updated', onUpdate);
  }, []);

  if (!student) {
    return (
      <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
        <AlertCircle size={48} color="var(--hard-color)" style={{ marginBottom: '1rem' }} />
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>Student Profile Not Found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>No student found with Roll Number: {rollNumber}</p>
        <button onClick={() => navigate('/portal/faculty')} className="btn btn-primary">
          Return to Cohort Roster
        </button>
      </div>
    );
  }

  return (
    <LoadedStudentInspector 
      student={student} 
      rollNumber={rollNumber} 
      dataTick={dataTick}
      onDataTick={() => setDataTick(t => t + 1)} 
    />
  );
}

function LoadedStudentInspector({ student, rollNumber, dataTick, onDataTick }) {
  const navigate = useNavigate();
  const [notes, setNotes] = useState(student?.mentor_notes || '');
  const [statusTag, setStatusTag] = useState(student?.status_tag || 'Exceptional');
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState('');
  const [problemsDataset, setProblemsDataset] = useState(null);

  useEffect(() => {
    let active = true;
    loadProblemsDataset()
      .then(data => {
        if (active && data) setProblemsDataset(data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Hydrate draft notes and status tag if student updates from cloud sync and user hasn't typed edits
  useEffect(() => {
    if (!isDirty && student) {
      setNotes(student.mentor_notes || '');
      setStatusTag(student.status_tag || 'Exceptional');
    }
  }, [student?.roll_number, student?.mentor_notes, student?.status_tag, isDirty]);

  useEffect(() => {
    if (student && (student.leetcode_username || student.github_username)) {
      const lcHandle = (student.leetcode_username || '').trim().toLowerCase();
      const ghHandle = (student.github_username || '').trim().toLowerCase();

      const lastLcSynced = student.metrics?.last_synced_at;
      const lastGhSynced = student.github_metrics?.last_synced_at || student.metrics?.last_synced_at;

      const lcSyncedHandle = (student.metrics?.synced_leetcode_handle || (student.metrics?.total_solved !== undefined ? lcHandle : '')).trim().toLowerCase();
      const ghSyncedHandle = (student.github_metrics?.username || student.metrics?.synced_github_handle || '').trim().toLowerCase();

      const isLcFresh = !lcHandle || (lcHandle === lcSyncedHandle && Boolean(lastLcSynced && (Date.now() - Date.parse(lastLcSynced)) < 15 * 60 * 1000));
      const isGhFresh = !ghHandle || (ghHandle === ghSyncedHandle && Boolean(lastGhSynced && (Date.now() - Date.parse(lastGhSynced)) < 15 * 60 * 1000));

      if (!isLcFresh || !isGhFresh) {
        handleSyncLiveData({ forceRefresh: false });
      }
    }
  }, [student?.roll_number, student?.leetcode_username, student?.github_username]);

  const handleSyncLiveData = async (syncOpts = { forceRefresh: false }) => {
    if (!student) return;
    setIsSyncingLive(true);
    setSyncFeedback('Fetching live LeetCode & GitHub profile events...');
    try {
      const updated = await academicDataService.syncLiveStudentProfile(
        student.roll_number,
        {
          user_id: student.user_id || student.id,
          email: student.email,
          leetcode_username: student.leetcode_username,
          github_username: student.github_username,
          linkedin_username: student.linkedin_username
        },
        {
          forceRefresh: Boolean(syncOpts?.forceRefresh),
          user_id: student.user_id || student.id,
          email: student.email
        }
      );
      onDataTick?.();
      if (updated?.lastSyncStatus?.anySynced === false) {
        setSyncFeedback('Could not reach upstream profile API; displaying last cached snapshot.');
      } else {
        setSyncFeedback('Live metrics & heatmaps synced on demand!');
      }
    } catch (e) {
      setSyncFeedback('Sync encountered an error; displaying cached record.');
    } finally {
      setIsSyncingLive(false);
      setTimeout(() => setSyncFeedback(''), 3500);
    }
  };

  const metrics = student.metrics || {};
  const recentRepos = metrics.recent_repositories || [];

  // LeetCode Progress calculations
  const totalSolved = metrics.total_solved || 0;
  const easySolved = metrics.easy_solved || 0;
  const mediumSolved = metrics.medium_solved || 0;
  const hardSolved = metrics.hard_solved || 0;

  const COLLEGE_TARGET = 200;
  const targetPct = Math.min(Math.round((totalSolved / COLLEGE_TARGET) * 100), 100);

  // Difficulty calculations
  const totalDiff = easySolved + mediumSolved + hardSolved || 1;
  const easyPct = Math.round((easySolved / totalDiff) * 100);
  const medPct = Math.round((mediumSolved / totalDiff) * 100);
  const hardPct = Math.round((hardSolved / totalDiff) * 100);

  // Recharts Comparison Data (Computed dynamically from enrolled cohort averages)
  const comparisonData = useMemo(() => {
    const cohort = academicDataService.getStudents();
    const n = cohort.length;
    const avgEasy = n > 0 ? Math.round(cohort.reduce((acc, s) => acc + (s.metrics?.easy_solved || 0), 0) / n) : 80;
    const avgMed = n > 0 ? Math.round(cohort.reduce((acc, s) => acc + (s.metrics?.medium_solved || 0), 0) / n) : 90;
    const avgHard = n > 0 ? Math.round(cohort.reduce((acc, s) => acc + (s.metrics?.hard_solved || 0), 0) / n) : 20;
    const avgTotal = n > 0 ? Math.round(cohort.reduce((acc, s) => acc + (s.metrics?.total_solved || 0), 0) / n) : 190;

    return [
      { name: 'Easy', Student: easySolved, BatchAvg: avgEasy },
      { name: 'Medium', Student: mediumSolved, BatchAvg: avgMed },
      { name: 'Hard', Student: hardSolved, BatchAvg: avgHard },
      { name: 'Total / 5', Student: Math.round(totalSolved / 5), BatchAvg: Math.round(avgTotal / 5) }
    ];
  }, [easySolved, mediumSolved, hardSolved, totalSolved, dataTick]);

  // LeetCode 52-week 365-day Submission Heatmap
  const calendar = metrics.submission_calendar || {};
  const ghCalendar = metrics.github_calendar || {};
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 363);
  const dayOfWeek = startDate.getDay();
  startDate.setDate(startDate.getDate() - dayOfWeek);

  const leetcodeDaysList = [];
  const dateIter = new Date(startDate);
  const lcMonthHeaders = [];
  let lastLcMonth = -1;
  let lcSubmissionsTotal = 0;
  let lcActiveDays = 0;

  for (let i = 0; i < 364; i++) {
    const dateStr = dateIter.toISOString().slice(0, 10);
    const monthIdx = dateIter.getMonth();
    const weekIdx = Math.floor(i / 7);

    if (monthIdx !== lastLcMonth && dateIter.getDate() <= 7) {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      lcMonthHeaders.push({ name: monthNames[monthIdx], weekIdx });
      lastLcMonth = monthIdx;
    }

    const lcCount = calendar[dateStr] || 0;
    if (lcCount > 0) {
      lcSubmissionsTotal += lcCount;
      lcActiveDays++;
    }

    leetcodeDaysList.push({
      date: dateStr,
      count: lcCount,
      formattedDate: dateIter.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    });

    dateIter.setDate(dateIter.getDate() + 1);
  }

  const lcWeeks = [];
  for (let i = 0; i < 364; i += 7) {
    lcWeeks.push(leetcodeDaysList.slice(i, i + 7));
  }

  // GitHub 52-week 365-day Contribution Heatmap
  const githubHeatmap = useMemo(() => {
    const months = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    let lastMonth = -1;
    let totalCommits = 0;
    let activeDays = 0;
    const daysList = [];

    const dateIterGh = new Date(startDate);
    for (let i = 0; i < 364; i++) {
      const dateStr = dateIterGh.toISOString().slice(0, 10);
      const monthIdx = dateIterGh.getMonth();
      const weekIdx = Math.floor(i / 7);

      if (monthIdx !== lastMonth && dateIterGh.getDate() <= 7) {
        months.push({ name: monthNames[monthIdx], weekIdx });
        lastMonth = monthIdx;
      }

      const count = Number(ghCalendar[dateStr] || 0);
      if (count > 0) {
        totalCommits += count;
        activeDays++;
      }

      daysList.push({
        date: dateStr,
        count,
        formattedDate: dateIterGh.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      });

      dateIterGh.setDate(dateIterGh.getDate() + 1);
    }

    const weekChunks = [];
    for (let i = 0; i < daysList.length; i += 7) {
      weekChunks.push(daysList.slice(i, i + 7));
    }

    return {
      weeks: weekChunks,
      monthHeaders: months,
      totalCommits: totalCommits,
      activeDays: activeDays
    };
  }, [ghCalendar]);

  // 📈 COMPUTE 6-MONTH DSA & GIT PROGRESSION VELOCITY 100% DYNAMICALLY FROM ACTUAL HEATMAPS
  const velocityData = useMemo(() => {
    const monthsMap = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    const currDate = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currDate.getFullYear(), currDate.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthNames[d.getMonth()]}${i === 0 ? ' (Current)' : ''}`;
      monthsMap[key] = { month: label, key, Solved: 0, Commits: 0 };
    }

    Object.entries(calendar).forEach(([dateStr, count]) => {
      const key = dateStr.slice(0, 7);
      if (monthsMap[key]) {
        monthsMap[key].Solved += Number(count);
      }
    });

    Object.entries(ghCalendar).forEach(([dateStr, count]) => {
      const key = dateStr.slice(0, 7);
      if (monthsMap[key]) {
        monthsMap[key].Commits += Number(count);
      }
    });

    return Object.values(monthsMap);
  }, [calendar, ghCalendar]);

  // 🎯 VERIFIED TOPIC MASTERY (Computed strictly from student's actual solved problem slugs & dataset topic tags — no synthetic difficulty percentages)
  const topicMastery = useMemo(() => {
    const solvedSlugs = Array.isArray(metrics.solved_problems) ? metrics.solved_problems : [];
    const problemTopicsById = new Map();

    if (problemsDataset && typeof problemsDataset === 'object') {
      for (const periodsObj of Object.values(problemsDataset)) {
        const list = periodsObj?.all || periodsObj?.more_6m || periodsObj?.['30d'] || [];
        for (const p of list) {
          if (p && p.id && !problemTopicsById.has(p.id) && Array.isArray(p.topics)) {
            problemTopicsById.set(p.id, p.topics);
          }
        }
      }
    }

    const bucketDefs = [
      { name: 'Dynamic Programming', target: 50, tags: new Set(['Dynamic Programming']) },
      { name: 'Binary Trees & Graphs', target: 60, tags: new Set(['Tree', 'Binary Tree', 'Binary Search Tree', 'Graph', 'Breadth-First Search', 'Depth-First Search', 'Topological Sort']) },
      { name: 'Two Pointers & Sliding Window', target: 45, tags: new Set(['Two Pointers', 'Sliding Window']) },
      { name: 'Greedy & Backtracking', target: 40, tags: new Set(['Greedy', 'Backtracking']) },
      { name: 'Trie & Segment Trees', target: 30, tags: new Set(['Trie', 'Segment Tree', 'Binary Indexed Tree']) }
    ];

    const counts = new Map(bucketDefs.map(b => [b.name, 0]));
    for (const slug of solvedSlugs) {
      const pTopics = problemTopicsById.get(slug);
      if (!pTopics) continue;
      for (const bucket of bucketDefs) {
        if (pTopics.some(t => bucket.tags.has(t))) {
          counts.set(bucket.name, (counts.get(bucket.name) || 0) + 1);
        }
      }
    }

    const hasSlugInventory = solvedSlugs.length > 0;
    return bucketDefs.map(b => {
      const solvedInBucket = counts.get(b.name) || 0;
      const pct = b.target > 0 ? Math.min(Math.round((solvedInBucket / b.target) * 100), 100) : 0;
      return {
        topic: b.name,
        score: pct,
        count: hasSlugInventory ? `${solvedInBucket} / ${b.target} Verified Slugs` : `0 / ${b.target} (Sync Slugs)`
      };
    });
  }, [metrics.solved_problems, problemsDataset]);

  // Authentic Official Heatmap Tile Color Mappings
  const getLeetCodeColor = (count) => {
    if (count === 0) return '#161616';
    if (count === 1) return '#451a03';
    if (count === 2) return '#ea580c';
    if (count <= 4) return '#f97316';
    return '#fbbf24';
  };

  const getGitHubColor = (count) => {
    if (count === 0) return '#161b22';
    if (count === 1) return '#0e4429';
    if (count <= 3) return '#006d32';
    if (count <= 6) return '#26a641';
    return '#39d353';
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await academicDataService.updateStudentEvaluation(student.roll_number, {
        mentor_notes: notes,
        status_tag: statusTag
      });
      setIsDirty(false);
      setSaveSuccess(true);
      onDataTick?.();
    } catch (err) {
      console.error('Failed to save student evaluation:', err);
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveSuccess(false), 2500);
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '2rem',
      position: 'relative',
      paddingBottom: '3rem'
    }}>
      {/* Ambient background warm orange glow tint */}
      <div style={{
        position: 'absolute',
        top: '-100px',
        right: '-50px',
        width: '650px',
        height: '600px',
        background: 'radial-gradient(circle at 80% 20%, rgba(249, 115, 22, 0.16) 0%, rgba(234, 88, 12, 0.05) 50%, transparent 80%)',
        pointerEvents: 'none',
        filter: 'blur(30px)'
      }} />

      {/* TOP NAVIGATION BACK BAR */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <button
          onClick={() => navigate(-1)}
          className="btn btn-secondary"
          style={{ padding: '0.55rem 1rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <ArrowLeft size={16} /> Back to Cohort Directory
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          {isSyncingLive ? (
            <span className="badge badge-neutral" style={{ fontSize: '0.75rem', color: '#f97316', borderColor: 'rgba(249, 115, 22, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <RefreshCw size={12} className="animate-spin" /> Live Syncing...
            </span>
          ) : syncFeedback ? (
            <span style={{ fontSize: '0.75rem', color: 'var(--easy-color)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <CheckCircle2 size={13} /> {syncFeedback}
            </span>
          ) : null}
        </div>
      </div>

      {/* MAIN CANDIDATE HEADER BANNER */}
      <div className="glass-card" style={{
        padding: '2rem 2.25rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          {/* Avatar frame */}
          <div style={{
            width: '76px',
            height: '76px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '1.85rem',
            boxShadow: '0 8px 24px rgba(249, 115, 22, 0.3)',
            overflow: 'hidden',
            flexShrink: 0
          }}>
            {student.avatar ? (
              <img src={student.avatar} alt={student.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              student.full_name.split(' ').map(n => n[0]).join('')
            )}
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
                {student.full_name}
              </h1>
              <span className="badge badge-accent" style={{ fontSize: '0.85rem', fontWeight: 800, color: '#f97316', borderColor: 'rgba(249, 115, 22, 0.4)' }}>
                Department Rank #{student.dept_rank || 1}
              </span>
              <span className="badge badge-neutral" style={{ fontSize: '0.775rem', fontWeight: 700 }}>
                Roll: {student.roll_number}
              </span>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.4rem' }}>
              Department of Artificial Intelligence & Machine Learning (AI & ML) • Batch 2028
            </p>
          </div>
        </div>
      </div>

      {/* CONNECTED HANDLES STRIP */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--bg-secondary)',
        padding: '1rem 1.35rem',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-color)',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <ShieldCheck size={20} color="var(--easy-color)" />
          <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Platforms
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {student.leetcode_username ? (
            <a 
              href={`https://leetcode.com/u/${student.leetcode_username}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', textDecoration: 'none', color: '#f97316', borderColor: 'rgba(249, 115, 22, 0.4)', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
            >
              <Code2 size={15} color="#f97316" />
              LeetCode: <strong>@{student.leetcode_username}</strong>
              <ExternalLink size={12} />
            </a>
          ) : (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>LeetCode Unlinked</span>
          )}

          {student.github_username ? (
            <a 
              href={`https://github.com/${student.github_username}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', textDecoration: 'none', color: '#22c55e', borderColor: 'rgba(34, 197, 94, 0.4)', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
            >
              <GitBranch size={15} color="#22c55e" />
              GitHub: <strong>@{student.github_username}</strong>
              <ExternalLink size={12} />
            </a>
          ) : (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>GitHub Unlinked</span>
          )}

          <a 
            href={`https://linkedin.com/in/${student.linkedin_username || student.full_name.toLowerCase().replace(/\s+/g, '-')}`} 
            target="_blank" 
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', textDecoration: 'none', color: '#0a66c2', borderColor: 'rgba(10, 102, 194, 0.4)', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <Linkedin size={15} color="#0a66c2" />
            LinkedIn Profile
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {/* SECTION 1: LEETCODE BENCHMARK & TOPIC MASTERY (CLEAN PASTEL DARK THEME) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* Card A: LeetCode Solve Target Meter */}
        <div className="glass-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Code2 size={18} color="#f97316" />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                LeetCode Progress & Benchmark Meter
              </h3>
            </div>
            <span className="badge badge-neutral" style={{ fontSize: '0.725rem', fontWeight: 600 }}>
              Target: {COLLEGE_TARGET} Solved
            </span>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.55rem' }}>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                {totalSolved} <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)', fontWeight: 600 }}>/ {COLLEGE_TARGET} Solved</span>
              </div>
              <span style={{ fontSize: '1rem', fontWeight: 800, color: '#f97316' }}>
                {targetPct}% Target Met
              </span>
            </div>

            <div style={{ width: '100%', height: '10px', background: 'var(--bg-secondary)', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
              <div style={{
                width: `${targetPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #ea580c 0%, #f97316 100%)'
              }} />
            </div>
          </div>

          {/* Clean Muted Difficulty Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '0.8rem 0.65rem', textAlign: 'center' }}>
              <span style={{ fontSize: '0.7rem', color: '#22c55e', fontWeight: 700, display: 'block', letterSpacing: '0.05em' }}>EASY</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem', display: 'block' }}>{easySolved}</span>
              <span style={{ fontSize: '0.675rem', color: 'var(--text-dim)', display: 'block', marginTop: '0.1rem' }}>{easyPct}% of total</span>
            </div>

            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '0.8rem 0.65rem', textAlign: 'center' }}>
              <span style={{ fontSize: '0.7rem', color: '#f97316', fontWeight: 700, display: 'block', letterSpacing: '0.05em' }}>MEDIUM</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem', display: 'block' }}>{mediumSolved}</span>
              <span style={{ fontSize: '0.675rem', color: 'var(--text-dim)', display: 'block', marginTop: '0.1rem' }}>{medPct}% of total</span>
            </div>

            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '0.8rem 0.65rem', textAlign: 'center' }}>
              <span style={{ fontSize: '0.7rem', color: '#ef4444', fontWeight: 700, display: 'block', letterSpacing: '0.05em' }}>HARD</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem', display: 'block' }}>{hardSolved}</span>
              <span style={{ fontSize: '0.675rem', color: 'var(--text-dim)', display: 'block', marginTop: '0.1rem' }}>{hardPct}% of total</span>
            </div>
          </div>

          {/* Footer Metrics */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.85rem', borderTop: '1px solid var(--border-color)', fontSize: '0.825rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#f97316', fontWeight: 700 }}>
              <Flame size={16} color="#f97316" />
              {metrics.current_streak || 0} Day Active Streak
            </span>

            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              <Trophy size={16} color="var(--text-muted)" />
              Contest Rating: {metrics.contest_rating && metrics.contest_rating !== 1500 && metrics.contest_rating > 0 ? metrics.contest_rating : 'Unrated'}
            </span>
          </div>
        </div>

        {/* Card B: Core DSA Topic Mastery Radar */}
        <div className="glass-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <TrendingUp size={18} color="#f97316" />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Core DSA Topic Mastery Radar
              </h3>
            </div>
            <span className="badge badge-neutral" style={{ fontSize: '0.725rem', fontWeight: 700 }}>
              {targetPct}% Placement Readiness
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: 1, justifyContent: 'center' }}>
            {topicMastery.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.topic}</span>
                  <span style={{ color: 'var(--text-dim)', fontSize: '0.775rem' }}>
                    {item.count} • <strong style={{ color: item.score > 0 ? '#f97316' : 'var(--text-dim)' }}>{item.score}%</strong>
                  </span>
                </div>
                <div style={{ width: '100%', height: '6px', background: 'var(--bg-secondary)', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                  <div style={{
                    width: `${item.score}%`,
                    height: '100%',
                    background: item.score > 0 ? '#f97316' : 'transparent',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 2: DUAL HEATMAPS (AUTHENTIC TILE COLORS & SIZES) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Heatmap 1: LeetCode 365-Day Submission Heatmap */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.35rem' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Code2 size={20} color="#f97316" />
                LeetCode 365-Day Submission Heatmap
              </h3>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                {lcSubmissionsTotal} submissions logged in the past year {student.leetcode_username ? `for @${student.leetcode_username}` : '(Unlinked)'}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="badge badge-neutral" style={{ color: '#f97316', borderColor: 'rgba(249, 115, 22, 0.4)', fontWeight: 700 }}>
                <Flame size={14} color="#f97316" /> {metrics.current_streak || 0}d Current Streak
              </span>
              <span className="badge badge-neutral" style={{ fontWeight: 600 }}>
                <Calendar size={14} color="var(--text-muted)" /> {lcActiveDays} Active Days
              </span>
            </div>
          </div>

          <div style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
            <div style={{ minWidth: '880px', width: '100%' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '36px repeat(52, 1fr)', gap: '3px', marginBottom: '0.45rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                <div />
                {lcWeeks.map((_, wIdx) => {
                  const header = lcMonthHeaders.find(m => m.weekIdx === wIdx);
                  return <div key={wIdx} style={{ whiteSpace: 'nowrap' }}>{header ? header.name : ''}</div>;
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '36px repeat(52, 1fr)', gap: '3px', alignItems: 'center' }}>
                <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 11px)', gap: '3px', fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                  <span style={{ lineHeight: '11px' }}></span>
                  <span style={{ lineHeight: '11px' }}>Mon</span>
                  <span style={{ lineHeight: '11px' }}></span>
                  <span style={{ lineHeight: '11px' }}>Wed</span>
                  <span style={{ lineHeight: '11px' }}></span>
                  <span style={{ lineHeight: '11px' }}>Fri</span>
                  <span style={{ lineHeight: '11px' }}></span>
                </div>

                {lcWeeks.map((week, wIdx) => (
                  <div key={wIdx} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 11px)', gap: '3px' }}>
                    {week.map((day, dIdx) => (
                      <div
                        key={dIdx}
                        title={`${day.formattedDate}: ${day.count} LeetCode submission${day.count === 1 ? '' : 's'}`}
                        style={{
                          width: '100%',
                          height: '11px',
                          borderRadius: '2px',
                          background: getLeetCodeColor(day.count),
                          border: day.count > 0 ? '1px solid rgba(249, 115, 22, 0.4)' : '1px solid rgba(255, 255, 255, 0.05)',
                          transition: 'transform 0.15s ease',
                          cursor: 'pointer'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.4)'}
                        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Heatmap 2: GitHub 365-Day Contribution Heatmap */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.35rem' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <GitBranch size={20} color="#39d353" />
                GitHub 365-Day Contribution Heatmap
              </h3>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                {githubHeatmap.totalCommits} commits logged in past year {student.github_username ? `for @${student.github_username}` : '(Unlinked)'}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="badge badge-neutral" style={{ color: '#39d353', borderColor: 'rgba(57, 211, 83, 0.4)', fontWeight: 700 }}>
                <GitBranch size={14} color="#39d353" /> {githubHeatmap.totalCommits} Total Commits
              </span>
              <span className="badge badge-neutral" style={{ fontWeight: 600 }}>
                <Calendar size={14} color="var(--text-muted)" /> {githubHeatmap.activeDays} Active Days
              </span>
            </div>
          </div>

          <div style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
            <div style={{ minWidth: '880px', width: '100%' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '36px repeat(52, 1fr)', gap: '3px', marginBottom: '0.45rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                <div />
                {githubHeatmap.weeks.map((_, wIdx) => {
                  const header = githubHeatmap.monthHeaders.find(m => m.weekIdx === wIdx);
                  return <div key={wIdx} style={{ whiteSpace: 'nowrap' }}>{header ? header.name : ''}</div>;
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '36px repeat(52, 1fr)', gap: '3px', alignItems: 'center' }}>
                <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 11px)', gap: '3px', fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                  <span style={{ lineHeight: '11px' }}></span>
                  <span style={{ lineHeight: '11px' }}>Mon</span>
                  <span style={{ lineHeight: '11px' }}></span>
                  <span style={{ lineHeight: '11px' }}>Wed</span>
                  <span style={{ lineHeight: '11px' }}></span>
                  <span style={{ lineHeight: '11px' }}>Fri</span>
                  <span style={{ lineHeight: '11px' }}></span>
                </div>

                {githubHeatmap.weeks.map((week, wIdx) => (
                  <div key={wIdx} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 11px)', gap: '3px' }}>
                    {week.map((day, dIdx) => (
                      <div
                        key={dIdx}
                        title={`${day.formattedDate}: ${day.count} GitHub commit${day.count === 1 ? '' : 's'}`}
                        style={{
                          width: '100%',
                          height: '11px',
                          borderRadius: '2px',
                          background: getGitHubColor(day.count),
                          border: day.count > 0 ? '1px solid rgba(57, 211, 83, 0.4)' : '1px solid rgba(255, 255, 255, 0.05)',
                          transition: 'transform 0.15s ease',
                          cursor: 'pointer'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.4)'}
                        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: 100% DYNAMIC RECHARTS */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* Chart 1 */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <BarChart2 size={18} color="#3b82f6" />
            Student vs. AI & ML Department Batch Benchmark
          </h4>

          <div style={{ width: '100%', height: '240px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="var(--text-dim)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--text-dim)" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: '8px', color: 'var(--text-main)', fontSize: '12px' }} />
                <Bar dataKey="Student" fill="#ea580c" radius={[4, 4, 0, 0]} name="This Candidate" />
                <Bar dataKey="BatchAvg" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Department Average" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: 100% REAL DYNAMIC 6-MONTH PROGRESSION VELOCITY */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <TrendingUp size={18} color="var(--easy-color)" />
            6-Month DSA & Git Progression Velocity (Computed Live)
          </h4>

          <div style={{ width: '100%', height: '240px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={velocityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSolvedPage" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ea580c" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#ea580c" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCommitsPage" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#39d353" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#39d353" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="var(--text-dim)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--text-dim)" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: '8px', color: 'var(--text-main)', fontSize: '12px' }} />
                <Area type="monotone" dataKey="Solved" stroke="#ea580c" strokeWidth={2} fillOpacity={1} fill="url(#colorSolvedPage)" name="LeetCode Solved" />
                <Area type="monotone" dataKey="Commits" stroke="#39d353" strokeWidth={2} fillOpacity={1} fill="url(#colorCommitsPage)" name="GitHub Commits" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 4: GITHUB ENGINEERING PROJECTS (REAL REPOS) */}
      <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.35rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Cpu size={20} color="#38bdf8" />
              GitHub Engineering Projects & Technical Architecture
            </h3>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Verified public software projects, AI/ML repositories, and stack distribution
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            {(metrics.top_languages || ['Python', 'PyTorch', 'C++']).map((lang, idx) => (
              <span key={idx} className="badge badge-neutral" style={{ fontSize: '0.75rem' }}>
                {lang}
              </span>
            ))}
          </div>
        </div>

        {recentRepos.length === 0 ? (
          <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No public GitHub repositories fetched yet. Enter a valid GitHub username to sync live projects.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.1rem' }}>
            {recentRepos.map((repo, idx) => (
              <div key={idx} style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>{repo.name}</span>
                  <span style={{ fontSize: '0.725rem', color: 'var(--text-dim)' }}>{repo.updatedAt}</span>
                </div>

                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45, flex: 1 }}>
                  {repo.description}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border-color)', fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>{repo.lang}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--medium-color)' }}>
                      <Star size={12} color="var(--medium-color)" /> {repo.stars}
                    </span>
                    <span style={{ color: 'var(--text-dim)' }}>{repo.commits} commits</span>
                  </div>

                  <a 
                    href={`https://github.com/${student.github_username || 'dgi-student'}/${repo.name}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#38bdf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}
                  >
                    Inspect <ArrowUpRight size={13} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 5: FACULTY EVALUATION LEDGER */}
      <form onSubmit={handleSaveNotes} className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)', background: 'var(--bg-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} color="var(--accent-btn-bg)" />
            Faculty Placement & Academic Evaluation Ledger
          </h4>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Academic Standing:</span>
            <select 
              value={statusTag} 
              onChange={(e) => {
                setStatusTag(e.target.value);
                setIsDirty(true);
              }}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                padding: '0.45rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.825rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="Exceptional">Exceptional (Tier-1 Placement Ready)</option>
              <option value="Active">Active & Consistent</option>
              <option value="Needs Attention">Needs Attention (Low Sprint Velocity)</option>
              <option value="At-Risk">At-Risk (Inactive in Recent Sprints)</option>
            </select>
          </div>
        </div>

        <textarea
          rows={3}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setIsDirty(true);
          }}
          placeholder="Write faculty feedback, interview readiness evaluation, strengths in deep learning/DSA, and TPO recommendations..."
          style={{
            width: '100%',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: '1rem',
            color: 'var(--text-main)',
            fontSize: '0.875rem',
            outline: 'none',
            fontFamily: 'var(--font-sans)',
            resize: 'vertical'
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem', flexWrap: 'wrap', gap: '0.85rem' }}>
          <button 
            type="submit" 
            disabled={isSaving}
            className="btn btn-primary"
            style={{ padding: '0.6rem 1.5rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <Save size={15} /> {isSaving ? 'Saving...' : 'Save Faculty Ledger Entry'}
          </button>

          {saveSuccess && (
            <span style={{ fontSize: '0.85rem', color: 'var(--easy-color)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
              <CheckCircle2 size={16} /> Saved to institutional academic database!
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
