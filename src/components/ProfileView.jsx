import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Camera, User, Linkedin, Github, Code2, CheckCircle2, Save,
  ExternalLink, GitBranch, ShieldCheck, Edit3, Hash, Building2,
  GraduationCap, Terminal, Target, LogOut, Database, RefreshCw,
  Flame, BarChart3, Clock, ChevronRight, ArrowLeft, BookOpen, X, ArrowUpRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { academicDataService } from '../services/academicDataService';
import { profileSyncService } from '../services/profileSyncService';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/jpg']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB max raw input before canvas compression
const DEFAULT_TARGET_IDS = ['google', 'meta', 'amazon', 'citadel'];

function compressImageToDataUrl(file, maxSize = 160, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image content'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxSize) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            }
          } else if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas context unavailable'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          if (!compressedDataUrl || compressedDataUrl.length >= 35000) {
            reject(new Error('Compressed image exceeds 35 KB limit'));
            return;
          }
          resolve(compressedDataUrl);
        } catch (err) {
          reject(new Error('Failed to compress image: ' + err.message));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function HistoricalSyncModal({ isOpen, onClose, onSync }) {
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState('');
  const [successCount, setSuccessCount] = useState(null);

  if (!isOpen) return null;

  const handleParse = () => {
    try {
      setError('');
      setSuccessCount(null);

      const data = JSON.parse(jsonText);
      if (!data.stat_status_pairs || !Array.isArray(data.stat_status_pairs)) {
        throw new Error("Invalid format. Expected 'stat_status_pairs' array in JSON.");
      }

      const solvedProblems = data.stat_status_pairs.filter(p => p.status === 'ac');
      const slugs = solvedProblems.map(p => p.stat?.question__title_slug).filter(Boolean);

      if (slugs.length === 0) {
        throw new Error('No accepted (ac) problems found in the provided JSON.');
      }

      setSuccessCount(slugs.length);
      onSync(slugs);
    } catch (e) {
      setError('Failed to parse: ' + e.message);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '12px', maxWidth: '600px', width: '100%', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Database size={20} color="#f97316" />
          Sync Historical LeetCode Data
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.5 }}>
          To import your full historical solved problem slugs directly from your browser session:
          <br />1. Open <a href="https://leetcode.com/api/problems/algorithms/" target="_blank" rel="noopener noreferrer" style={{ color: '#f97316', textDecoration: 'underline' }}>this LeetCode API link</a> in a new tab (make sure you are logged in).
          <br />2. Select All (Ctrl+A), Copy, and Paste the raw JSON text below.
        </p>
        <textarea
          style={{ width: '100%', height: '160px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.75rem', color: 'var(--text-main)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}
          placeholder='{"user_name": "...", "stat_status_pairs": [...]}'
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
        />
        {error && <div style={{ padding: '0.75rem', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.85rem', borderRadius: '6px' }}>{error}</div>}
        {successCount !== null && <div style={{ padding: '0.75rem', backgroundColor: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', color: '#4ade80', fontSize: '0.85rem', borderRadius: '6px' }}>Successfully parsed {successCount} solved problems!</div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.825rem' }}>Cancel</button>
          <button type="button" onClick={handleParse} className="btn btn-primary" style={{ padding: '0.5rem 1.1rem', fontSize: '0.825rem' }}>Sync Data</button>
        </div>
      </div>
    </div>
  );
}

function LeetCodeIcon({ size = 16 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" fill="#FFA116" />
    </svg>
  );
}

const getProfileStorageKey = (u) => u?.id ? `dgi_user_profile_${u.id}` : (u?.email ? `dgi_user_profile_${u.email}` : 'dgi_user_profile_guest');
const getTargetCompaniesStorageKey = (u) => u?.id ? `dgi_target_companies_${u.id}` : (u?.email ? `dgi_target_companies_${u.email}` : 'dgi_target_companies_default');

function deriveUniqueRollNumber(user) {
  if (user?.roll_number && user.roll_number !== '2028-AIML-001') return user.roll_number;
  const batchMatch = (user?.batch || '').match(/\b(202[5-9]|203[0-9])\b/);
  const year = batchMatch ? batchMatch[1] : '2028';
  if (user?.id && /^[0-9a-f]{8}-/i.test(user.id)) {
    return `${year}-AIML-${user.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
  }
  const seed = user?.email || user?.id || String(Date.now());
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  }
  const suffix = String((Math.abs(hash) % 899) + 101).padStart(3, '0');
  return `${year}-AIML-${suffix}`;
}

export function extractCleanHandle(rawInput, domainKeyword) {
  if (!rawInput || typeof rawInput !== 'string') return '';
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  try {
    const isSchemeUrl = /^https?:\/\//i.test(trimmed);
    const isHostUrl = /^(?:www\.)?(?:leetcode\.com|github\.com|linkedin\.com)\//i.test(trimmed);
    if (isSchemeUrl || isHostUrl) {
      const urlObj = new URL(isSchemeUrl ? trimmed : `https://${trimmed}`);
      const segments = urlObj.pathname.split('/').filter(Boolean);
      if (domainKeyword === 'leetcode' && segments[0]?.toLowerCase() === 'u') {
        return (segments[1] || '').replace(/^@/, '').trim();
      }
      if (domainKeyword === 'linkedin' && segments[0]?.toLowerCase() === 'in') {
        return (segments[1] || '').replace(/^@/, '').trim();
      }
      return (segments[0] || '').replace(/^@/, '').trim();
    }
  } catch (e) {}
  return trimmed.replace(/^@/, '').split(/[/?#]/)[0].trim();
}

function getLeetCodeHandle(url) {
  return extractCleanHandle(url, 'leetcode');
}

function getGitHubHandle(url) {
  return extractCleanHandle(url, 'github');
}

function getLinkedInHref(raw) {
  if (!raw || !raw.trim()) return '';
  const clean = raw.trim();
  if (/^https?:\/\//i.test(clean)) return clean;
  const handle = extractCleanHandle(clean, 'linkedin');
  return handle ? `https://www.linkedin.com/in/${handle}` : '';
}

function formatBatchWithYear(batchStr) {
  const clean = (batchStr || 'Batch 2028').replace(/\s*\([^)]*\)/g, '').trim();
  if (clean.includes('2027')) return 'Batch 2027 • 4th Year';
  if (clean.includes('2028')) return 'Batch 2028 • 3rd Year';
  if (clean.includes('2029')) return 'Batch 2029 • 2nd Year';
  if (clean.includes('2030')) return 'Batch 2030 • 1st Year';
  return clean;
}

function formatRelativeUnixTime(unixSeconds) {
  const ts = Number(unixSeconds);
  if (!ts || Number.isNaN(ts)) return 'Recent';
  const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - ts);
  if (diffSec < 3600) return `${Math.max(1, Math.floor(diffSec / 60))}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  return new Date(ts * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function buildYearHeatmapGrid(calendarMap, year) {
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const startDate = new Date(jan1);
  startDate.setUTCDate(jan1.getUTCDate() - jan1.getUTCDay());

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthHeaders = [];
  let lastMonth = -1;
  const daysList = [];
  const dateIter = new Date(startDate);
  let totalYearCount = 0;

  for (let i = 0; i < 53 * 7; i++) {
    const dateStr = dateIter.toISOString().slice(0, 10);
    const inSelectedYear = dateIter.getUTCFullYear() === year;
    const monthIdx = dateIter.getUTCMonth();
    const weekIdx = Math.floor(i / 7);

    if (inSelectedYear && monthIdx !== lastMonth && dateIter.getUTCDate() <= 7) {
      if (!monthHeaders.some(m => m.name === monthNames[monthIdx])) {
        monthHeaders.push({ name: monthNames[monthIdx], weekIdx });
      }
      lastMonth = monthIdx;
    }

    const count = inSelectedYear ? (Number(calendarMap?.[dateStr]) || 0) : 0;
    if (inSelectedYear) totalYearCount += count;

    daysList.push({
      date: dateStr,
      count,
      inSelectedYear,
      formattedDate: dateIter.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    });

    dateIter.setUTCDate(dateIter.getUTCDate() + 1);
  }

  const weeks = [];
  for (let i = 0; i < daysList.length; i += 7) {
    weeks.push(daysList.slice(i, i + 7));
  }

  return { weeks, monthHeaders, totalYearCount };
}

export function ProfileView({
  companies = [],
  solvedSet = new Set(),
  problemsMap = {},
  syncLeetCodeData,
  activityHistory = null,
  mode = 'overview'
}) {
  const { user, updateUserProfile, completeLogout, showToast } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isEditRoute = mode === 'edit' || location.pathname.endsWith('/edit');

  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [confirmLogoutMode, setConfirmLogoutMode] = useState(false);
  const [isSyncingHandles, setIsSyncingHandles] = useState(false);
  const currentYearUtc = new Date().getUTCFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYearUtc);
  const [showAddCompanySelect, setShowAddCompanySelect] = useState(false);
  const [dataTick, setDataTick] = useState(0);
  const [liveLcStats, setLiveLcStats] = useState(null);
  const [liveGhStats, setLiveGhStats] = useState(null);
  const [isRefreshingPlatforms, setIsRefreshingPlatforms] = useState(false);
  const syncLeetCodeDataRef = React.useRef(syncLeetCodeData);
  syncLeetCodeDataRef.current = syncLeetCodeData;
  const loadedUserIdRef = React.useRef(user?.id || user?.email || null);
  const platformReqIdRef = React.useRef(0);

  const [profileData, setProfileData] = useState(() => {
    const defaultRoll = deriveUniqueRollNumber(user);
    const defaultData = {
      avatar: user?.avatar || '',
      name: user?.name || '',
      rollNumber: defaultRoll,
      department: user?.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
      batch: user?.batch ? user.batch.replace(/\s*\([^)]*\)/g, '').trim() : 'Batch 2028',
      languages: user?.languages || 'Python, C++, Java, C',
      targetCompanies: user?.targetCompanies || 'Google, Meta, Amazon, Citadel',
      linkedin: user?.linkedin_username || '',
      github: user?.github_username || '',
      leetcode: user?.leetcode_username || '',
      summary: user?.summary || 'DSA Enthusiast & AI/ML Engineering candidate grinding top company interview questions at DGI.'
    };
    try {
      const key = getProfileStorageKey(user);
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          avatar: user?.avatar || parsed.avatar || defaultData.avatar,
          name: user?.name || parsed.name || defaultData.name,
          rollNumber: user?.roll_number || (parsed.rollNumber && parsed.rollNumber !== '2028-AIML-001' ? parsed.rollNumber : defaultData.rollNumber),
          department: user?.department || parsed.department || defaultData.department,
          batch: user?.batch ? user.batch.replace(/\s*\([^)]*\)/g, '').trim() : (parsed.batch ? parsed.batch.replace(/\s*\([^)]*\)/g, '').trim() : defaultData.batch),
          languages: user?.languages ?? parsed.languages ?? defaultData.languages,
          targetCompanies: user?.targetCompanies ?? parsed.targetCompanies ?? defaultData.targetCompanies,
          linkedin: user?.linkedin_username ?? parsed.linkedin ?? defaultData.linkedin,
          github: user?.github_username ?? parsed.github ?? defaultData.github,
          leetcode: user?.leetcode_username ?? parsed.leetcode ?? defaultData.leetcode,
          summary: user?.summary ?? parsed.summary ?? defaultData.summary
        };
      }
      return defaultData;
    } catch (e) {
      return defaultData;
    }
  });

  const resolveTargetIdsFromNames = (namesStr) => {
    if (!namesStr || !namesStr.trim()) return [];
    const tokens = namesStr.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
    const matched = [];
    tokens.forEach(token => {
      const found = companies.find(c => c.id.toLowerCase() === token || c.name.toLowerCase() === token);
      if (found && !matched.includes(found.id)) matched.push(found.id);
    });
    return matched;
  };

  // Target Company IDs persisted per user
  const [targetCompanyIds, setTargetCompanyIds] = useState(() => {
    try {
      const key = getTargetCompaniesStorageKey(user);
      const saved = localStorage.getItem(key);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      if (user?.targetCompanies !== undefined) {
        return resolveTargetIdsFromNames(user.targetCompanies);
      }
    } catch (e) {}
    return DEFAULT_TARGET_IDS;
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const MAX_SUMMARY_LENGTH = 280;

  useEffect(() => {
    const handleAcademicUpdate = () => setDataTick(t => t + 1);
    window.addEventListener('dgi_academic_data_updated', handleAcademicUpdate);
    return () => window.removeEventListener('dgi_academic_data_updated', handleAcademicUpdate);
  }, []);

  useEffect(() => {
    if (!user) {
      setProfileData({
        avatar: '',
        name: '',
        rollNumber: '',
        department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
        batch: 'Batch 2028',
        languages: 'Python, C++',
        targetCompanies: 'Google, Meta, Amazon, Citadel',
        linkedin: '',
        github: '',
        leetcode: '',
        summary: ''
      });
      return;
    }

    const currentUserKey = user.id || user.email || null;
    if (isEditRoute && loadedUserIdRef.current === currentUserKey) {
      return;
    }
    loadedUserIdRef.current = currentUserKey;

    try {
      const key = getProfileStorageKey(user);
      const saved = localStorage.getItem(key);
      const parsedSaved = saved ? JSON.parse(saved) : {};
      const defaultRoll = deriveUniqueRollNumber(user);

      setProfileData({
        ...parsedSaved,
        name: user.name || parsedSaved.name || '',
        avatar: user.avatar || parsedSaved.avatar || '',
        leetcode: user.leetcode_username ?? parsedSaved.leetcode ?? '',
        github: user.github_username ?? parsedSaved.github ?? '',
        linkedin: user.linkedin_username ?? parsedSaved.linkedin ?? '',
        rollNumber: user.roll_number || (parsedSaved.rollNumber && parsedSaved.rollNumber !== '2028-AIML-001' ? parsedSaved.rollNumber : defaultRoll),
        department: user.department || parsedSaved.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
        batch: user.batch ? user.batch.replace(/\s*\([^)]*\)/g, '').trim() : (parsedSaved.batch ? parsedSaved.batch.replace(/\s*\([^)]*\)/g, '').trim() : 'Batch 2028'),
        languages: user.languages ?? parsedSaved.languages ?? 'Python, C++, Java, C',
        targetCompanies: user.targetCompanies ?? parsedSaved.targetCompanies ?? 'Google, Meta, Amazon, Citadel',
        summary: user.summary ?? parsedSaved.summary ?? 'DSA Enthusiast & AI/ML Engineering candidate grinding top company interview questions at DGI.'
      });

      const targetKey = getTargetCompaniesStorageKey(user);
      const savedTargets = localStorage.getItem(targetKey);
      if (savedTargets !== null) {
        const parsedTargets = JSON.parse(savedTargets);
        if (Array.isArray(parsedTargets)) {
          setTargetCompanyIds(parsedTargets);
        }
      } else if (user.targetCompanies !== undefined) {
        setTargetCompanyIds(resolveTargetIdsFromNames(user.targetCompanies));
      } else {
        setTargetCompanyIds(DEFAULT_TARGET_IDS);
      }
    } catch (e) {}
  }, [user]);

  const lcHandle = getLeetCodeHandle(profileData.leetcode);
  const ghHandle = getGitHubHandle(profileData.github);
  const linkedinHref = getLinkedInHref(profileData.linkedin);

  // Fetch live or cached LeetCode & GitHub stats when handles exist
  const refreshPlatformStats = React.useCallback(async (forceRefresh = false) => {
    const reqId = ++platformReqIdRef.current;
    if (forceRefresh) setIsRefreshingPlatforms(true);
    try {
      if (lcHandle) {
        const stats = await profileSyncService.fetchLeetCodeStats(lcHandle, { forceRefresh });
        if (platformReqIdRef.current !== reqId) return;
        if (stats) {
          setLiveLcStats(stats);
          if (Array.isArray(stats.recentAcSlugs) && stats.recentAcSlugs.length > 0 && syncLeetCodeDataRef.current) {
            syncLeetCodeDataRef.current(stats.recentAcSlugs);
          } else if (profileSyncService.fetchRecentSubmissions) {
            const fallbackSlugs = await profileSyncService.fetchRecentSubmissions(lcHandle);
            if (platformReqIdRef.current !== reqId) return;
            if (Array.isArray(fallbackSlugs) && fallbackSlugs.length > 0 && syncLeetCodeDataRef.current) {
              syncLeetCodeDataRef.current(fallbackSlugs);
            }
          }
        }
      } else {
        setLiveLcStats(null);
      }

      if (ghHandle) {
        const stats = await profileSyncService.fetchGitHubStats(ghHandle, { forceRefresh });
        if (platformReqIdRef.current !== reqId) return;
        if (stats) {
          setLiveGhStats(stats);
        }
      } else {
        setLiveGhStats(null);
      }
    } catch (e) {
    } finally {
      if (forceRefresh && platformReqIdRef.current === reqId) {
        setIsRefreshingPlatforms(false);
      }
    }
  }, [lcHandle, ghHandle]);

  useEffect(() => {
    refreshPlatformStats(false);
    return () => {
      platformReqIdRef.current += 1;
    };
  }, [refreshPlatformStats]);

  // Student record from academicDataService (if enrolled in cohort)
  const studentRecord = useMemo(() => {
    if (!user) return null;
    return academicDataService.getStudentForUser(user);
  }, [user, dataTick]);

  // Compute dual 12-month year-wise heatmaps (LeetCode + GitHub) & streak
  const { leetcodeHeatmap, githubHeatmap, currentStreak, hasAnyActivityData } = useMemo(() => {
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const todayStr = todayUtc.toISOString().slice(0, 10);
    const lcCombined = {};

    try {
      if (activityHistory && typeof activityHistory === 'object') {
        Object.entries(activityHistory).forEach(([k, v]) => {
          const num = Number(v) || 0;
          if (num > 0) lcCombined[k] = num;
        });
      } else {
        const scope = user?.id || (user?.email ? user.email.trim().toLowerCase() : 'guest');
        const raw = localStorage.getItem(`dgi_activity_${scope}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            Object.entries(parsed).forEach(([k, v]) => {
              const num = Number(v) || 0;
              if (num > 0) lcCombined[k] = num;
            });
          }
        }
      }
    } catch (e) {}

    const lcCal = liveLcStats?.submissionCalendar || studentRecord?.metrics?.submission_calendar;
    if (lcCal && typeof lcCal === 'object') {
      Object.entries(lcCal).forEach(([dateKey, count]) => {
        const num = Number(count) || 0;
        if (num > 0) {
          lcCombined[dateKey] = Math.max(Number(lcCombined[dateKey]) || 0, num);
        }
      });
    }

    const ghCal = liveGhStats?.githubCalendar || studentRecord?.metrics?.github_calendar || {};

    let streak = 0;
    let streakIter = new Date(todayUtc);
    if (!lcCombined[todayStr] || Number(lcCombined[todayStr]) === 0) {
      streakIter.setUTCDate(streakIter.getUTCDate() - 1);
    }
    while (true) {
      const dStr = streakIter.toISOString().slice(0, 10);
      if (Number(lcCombined[dStr]) > 0) {
        streak++;
        streakIter.setUTCDate(streakIter.getUTCDate() - 1);
      } else {
        break;
      }
    }

    return {
      leetcodeHeatmap: buildYearHeatmapGrid(lcCombined, selectedYear),
      githubHeatmap: buildYearHeatmapGrid(ghCal, selectedYear),
      currentStreak: streak,
      hasAnyActivityData: Object.keys(lcCombined).length > 0
    };
  }, [selectedYear, activityHistory, user, liveLcStats, liveGhStats, studentRecord]);

  // Target Company Readiness Stats
  const targetStats = useMemo(() => {
    return targetCompanyIds.map(cId => {
      const comp = companies.find(c => c.id === cId);
      if (!comp) return null;

      const compPeriodsObj = problemsMap ? (problemsMap[comp.id] || {}) : {};
      const compProblems = compPeriodsObj.all || compPeriodsObj.more_6m || compPeriodsObj['30d'] || [];
      const totalCompProblems = compProblems.length || comp.totalProblems || 0;

      let solvedCompCount = 0;
      let nextUnsolvedProblem = null;
      if (Array.isArray(compProblems) && compProblems.length > 0) {
        compProblems.forEach(p => {
          if (p && p.id) {
            if (solvedSet.has(p.id)) {
              solvedCompCount++;
            } else if (!nextUnsolvedProblem) {
              nextUnsolvedProblem = p;
            }
          }
        });
      }

      const pct = totalCompProblems > 0 ? Math.round((solvedCompCount / totalCompProblems) * 100) : 0;

      return {
        company: comp,
        solved: solvedCompCount,
        total: totalCompProblems,
        pct,
        nextUnsolvedProblem
      };
    }).filter(Boolean);
  }, [targetCompanyIds, companies, solvedSet, problemsMap]);

  // Problem lookup for Recent Activity
  const problemLookup = useMemo(() => {
    const map = new Map();
    if (!problemsMap) return map;
    Object.values(problemsMap).forEach(periodsObj => {
      if (periodsObj && typeof periodsObj === 'object') {
        const list = periodsObj.all || periodsObj.more_6m || [];
        if (Array.isArray(list)) {
          list.forEach(p => {
            if (p && p.id && !map.has(p.id)) {
              map.set(p.id, p);
            }
          });
        }
      }
    });
    return map;
  }, [problemsMap]);

  const recentActivityItems = useMemo(() => {
    const liveSubs = Array.isArray(liveLcStats?.recentSubmissions) && liveLcStats.recentSubmissions.length > 0
      ? liveLcStats.recentSubmissions
      : null;

    if (liveSubs) {
      return liveSubs.slice(0, 4).map((sub) => ({
        id: `solved_${sub.titleSlug}_${sub.timestamp}`,
        type: 'solved',
        title: sub.title || sub.titleSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        slug: sub.titleSlug,
        source: 'LeetCode',
        timeLabel: formatRelativeUnixTime(sub.timestamp)
      }));
    }

    const liveRecentSlugs = Array.isArray(liveLcStats?.recentAcSlugs) && liveLcStats.recentAcSlugs.length > 0
      ? liveLcStats.recentAcSlugs
      : [];
    const fallbackSlugs = Array.from(solvedSet || []).slice(-4).reverse();
    const sourceSlugs = (liveRecentSlugs.length > 0 ? liveRecentSlugs : fallbackSlugs).slice(0, 4);

    return sourceSlugs.map((slug, idx) => {
      const meta = problemLookup.get(slug);
      const title = meta?.title || slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      return {
        id: `solved_${slug}`,
        type: 'solved',
        title,
        slug,
        source: 'LeetCode',
        timeLabel: idx === 0 ? 'Latest' : 'Recent'
      };
    });
  }, [liveLcStats, solvedSet, problemLookup]);

  const syncTargetNamesString = (ids) => {
    const names = ids.map(id => companies.find(c => c.id === id)?.name || id).join(', ');
    setProfileData(prev => {
      const next = { ...prev, targetCompanies: names };
      try {
        localStorage.setItem(getProfileStorageKey(user), JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const handleAddTargetCompany = (e) => {
    const val = e.target.value;
    if (val && !targetCompanyIds.includes(val)) {
      const next = [...targetCompanyIds, val];
      setTargetCompanyIds(next);
      try {
        localStorage.setItem(getTargetCompaniesStorageKey(user), JSON.stringify(next));
      } catch (err) {}
      syncTargetNamesString(next);
    }
    setShowAddCompanySelect(false);
  };

  const handleRemoveTargetCompany = (e, companyId) => {
    e.stopPropagation();
    const next = targetCompanyIds.filter(id => id !== companyId);
    setTargetCompanyIds(next);
    try {
      localStorage.setItem(getTargetCompaniesStorageKey(user), JSON.stringify(next));
    } catch (err) {}
    syncTargetNamesString(next);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      if (showToast) showToast('Please upload a valid JPG, PNG, or WebP image file.', 'error');
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      if (showToast) showToast('Image file must be under 5 MB.', 'error');
      return;
    }

    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 160, 0.82);
      setProfileData(prev => {
        const next = { ...prev, avatar: compressedDataUrl };
        if (!isEditRoute) {
          try {
            localStorage.setItem(getProfileStorageKey(user), JSON.stringify(next));
          } catch (err) {}
        }
        return next;
      });
      if (!isEditRoute && updateUserProfile) {
        await updateUserProfile({ avatar: compressedDataUrl });
      }
    } catch (err) {
      if (showToast) showToast('Could not process the selected image.', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSyncingHandles(true);
    try {
      const cleanLc = getLeetCodeHandle(profileData.leetcode);
      const cleanGh = getGitHubHandle(profileData.github);

      const handleUpdateRes = academicDataService.updateStudentHandles(profileData.rollNumber, {
        user_id: user?.id,
        email: user?.email,
        new_roll_number: profileData.rollNumber,
        batch: profileData.batch,
        leetcode_username: cleanLc,
        github_username: cleanGh,
        linkedin_username: profileData.linkedin,
        avatar: profileData.avatar
      });

      if (handleUpdateRes?.error) {
        if (showToast) showToast(handleUpdateRes.error, 'error');
        setIsSyncingHandles(false);
        return;
      }

      const normalizedProfileData = {
        ...profileData,
        leetcode: cleanLc,
        github: cleanGh
      };
      setProfileData(normalizedProfileData);

      // Reconcile targetCompanies text input with targetCompanyIds list (including explicit empty)
      const matchedIds = resolveTargetIdsFromNames(profileData.targetCompanies || '');
      if (!profileData.targetCompanies?.trim()) {
        setTargetCompanyIds([]);
        try {
          localStorage.setItem(getTargetCompaniesStorageKey(user), JSON.stringify([]));
        } catch (err) {}
      } else if (matchedIds.length > 0) {
        setTargetCompanyIds(matchedIds);
        try {
          localStorage.setItem(getTargetCompaniesStorageKey(user), JSON.stringify(matchedIds));
        } catch (err) {}
      }

      const key = getProfileStorageKey(user);
      localStorage.setItem(key, JSON.stringify(normalizedProfileData));

      if (updateUserProfile) {
        await updateUserProfile({
          name: profileData.name,
          avatar: profileData.avatar,
          leetcode_username: cleanLc,
          github_username: cleanGh,
          linkedin_username: profileData.linkedin,
          rollNumber: profileData.rollNumber,
          roll_number: profileData.rollNumber,
          department: profileData.department,
          batch: profileData.batch,
          languages: profileData.languages,
          targetCompanies: profileData.targetCompanies,
          summary: profileData.summary
        });
      }

      if (cleanLc || cleanGh) {
        await academicDataService.syncLiveStudentProfile(
          profileData.rollNumber,
          {
            user_id: user?.id,
            email: user?.email,
            leetcode_username: cleanLc,
            github_username: cleanGh,
            linkedin_username: profileData.linkedin
          },
          { user_id: user?.id, email: user?.email }
        );
      }

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      if (isEditRoute) {
        navigate('/profile');
      }
    } catch (e) {
      console.error('Error saving profile data');
    } finally {
      setIsSyncingHandles(false);
    }
  };

  const handleCompleteDeviceLogout = async () => {
    if (!confirmLogoutMode) {
      setConfirmLogoutMode(true);
      return;
    }
    setConfirmLogoutMode(false);
    await completeLogout();
    navigate('/');
  };

  // Accurate, bound KPI metrics (never displaying fake zeroes for unsynced integrations)
  const trackerSolvedCount = solvedSet?.size || 0;
  const syncedLcTotal = liveLcStats?.totalSolved ?? (studentRecord?.metrics?.lc_synced ? studentRecord?.metrics?.total_solved : null);
  const hasSolvedMetric = syncedLcTotal !== null && syncedLcTotal !== undefined
    ? true
    : trackerSolvedCount > 0;
  const totalSolvedValue = syncedLcTotal !== null && syncedLcTotal !== undefined
    ? Math.max(Number(syncedLcTotal) || 0, trackerSolvedCount)
    : trackerSolvedCount;
  const totalSolvedDisplay = hasSolvedMetric ? totalSolvedValue : '—';

  const effectiveStreak = liveLcStats?.currentStreak ?? (hasAnyActivityData ? currentStreak : (studentRecord?.metrics?.lc_synced ? studentRecord?.metrics?.current_streak : null));
  const streakDisplay = (effectiveStreak !== null && effectiveStreak !== undefined && (effectiveStreak > 0 || liveLcStats))
    ? `${effectiveStreak} ${effectiveStreak === 1 ? 'day' : 'days'}`
    : '—';

  const storedGhSynced = Object.keys(studentRecord?.metrics?.github_calendar || {}).length > 0;
  const ghTotalContribs = liveGhStats?.githubCommitsAllTime ?? liveGhStats?.githubCommitsYear ?? (storedGhSynced ? (studentRecord?.metrics?.github_commits_all_time ?? studentRecord?.metrics?.github_commits_year) : null);
  const ghContribsDisplay = (ghTotalContribs !== null && ghTotalContribs !== undefined && (ghTotalContribs > 0 || liveGhStats))
    ? Number(ghTotalContribs).toLocaleString()
    : '—';

  const ghReposDisplay = liveGhStats?.publicRepos !== undefined && liveGhStats !== null
    ? Number(liveGhStats.publicRepos).toLocaleString()
    : '—';

  const parsedLanguages = useMemo(() => {
    const raw = (profileData.languages || 'Python, C++, Java, C').split(',').map(s => s.trim()).filter(Boolean);
    return raw.length > 0 ? raw.slice(0, 5) : ['Python', 'C++'];
  }, [profileData.languages]);

  const parsedGhTech = useMemo(() => {
    if (Array.isArray(liveGhStats?.topLanguages) && liveGhStats.topLanguages.length > 0) {
      return liveGhStats.topLanguages.slice(0, 5);
    }
    return parsedLanguages;
  }, [liveGhStats, parsedLanguages]);

  const getActivityCellColor = (count, theme = 'green') => {
    if (!count || count <= 0) return 'rgba(255, 255, 255, 0.05)';
    if (theme === 'orange') {
      if (count <= 2) return 'rgba(249, 115, 22, 0.28)';
      if (count <= 5) return 'rgba(249, 115, 22, 0.5)';
      if (count <= 10) return 'rgba(249, 115, 22, 0.75)';
      return '#f97316';
    }
    if (count <= 2) return '#0e4429';
    if (count <= 5) return '#006d32';
    if (count <= 10) return '#26a641';
    return '#39d353';
  };

  const firstRecommendedTarget = useMemo(() => {
    return targetStats.find(t => t.nextUnsolvedProblem);
  }, [targetStats]);

  // ============================================================================
  // VIEW 2: DEDICATED PROFILE EDIT PAGE (/profile/edit)
  // ============================================================================
  if (isEditRoute) {
    return (
      <div className="profile-edit-shell animate-fade-in">
        {/* Top Bar with Back Navigation & Avatar Upload */}
        <div className="glass-card" style={{ padding: '1.35rem 1.75rem', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="btn btn-secondary"
              style={{ padding: '0.5rem 0.85rem', fontSize: '0.825rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <ArrowLeft size={15} />
              Back to Profile
            </button>
            <div>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.01em' }}>
                Edit Academic Profile
              </h1>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.15rem 0 0 0' }}>
                Manage your institutional credentials, developer handles, and technical preferences.
              </p>
            </div>
          </div>

          {/* Compact Avatar Upload Control */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              overflow: 'hidden',
              border: '2px solid rgba(249, 115, 22, 0.5)',
              background: 'var(--bg-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              {profileData.avatar ? (
                <img src={profileData.avatar} alt="Profile Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontWeight: 800, color: '#f97316', fontSize: '1.1rem' }}>
                  {(profileData.name || user?.name || 'CP').split(' ').map(n => n[0]).join('').slice(0, 2)}
                </span>
              )}
            </div>
            <label className="btn btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Camera size={14} color="#f97316" />
              Change Photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          {/* SECTION 1: ACADEMIC DETAILS */}
          <div className="glass-card" style={{ padding: '1.6rem 1.85rem', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ marginBottom: '1.15rem' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
                <GraduationCap size={17} color="#f97316" />
                1. Academic Details
              </h2>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Official student identity for the Department of Artificial Intelligence & Machine Learning cohort leaderboard.
              </p>
            </div>

            <div className="profile-edit-grid-2">
              <div>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Candidate Full Name
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={profileData.name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your full name"
                    className="input-search"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  University / Institutional Roll Number
                </label>
                <div style={{ position: 'relative' }}>
                  <Hash size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    value={profileData.rollNumber}
                    onChange={(e) => setProfileData(prev => ({ ...prev, rollNumber: e.target.value.replace(/\D/g, '') }))}
                    placeholder="e.g. 2402301530000"
                    className="input-search"
                    style={{ paddingLeft: '2.5rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                  <Building2 size={14} color="#f97316" /> Academic Branch / Department
                </label>
                <select
                  value={profileData.department}
                  onChange={(e) => setProfileData(prev => ({ ...prev, department: e.target.value }))}
                  className="input-search"
                  style={{ paddingLeft: '0.9rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  <option value="Department of Artificial Intelligence & Machine Learning (AI & ML)">Department of Artificial Intelligence & Machine Learning (AI & ML)</option>
                  <option value="Department of Computer Science & Engineering (CSE)">Department of Computer Science & Engineering (CSE)</option>
                  <option value="Department of Information Technology (IT)">Department of Information Technology (IT)</option>
                  <option value="Department of Electronics & Communication (ECE)">Department of Electronics & Communication (ECE)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                  <GraduationCap size={14} color="#f97316" /> Academic Batch Cohort
                </label>
                <select
                  value={profileData.batch}
                  onChange={(e) => setProfileData(prev => ({ ...prev, batch: e.target.value }))}
                  className="input-search"
                  style={{ paddingLeft: '0.9rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  <option value="Batch 2028">Batch 2028 • 3rd Year</option>
                  <option value="Batch 2027">Batch 2027 • 4th Year</option>
                  <option value="Batch 2029">Batch 2029 • 2nd Year</option>
                  <option value="Batch 2030">Batch 2030 • 1st Year</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 2: DEVELOPER PROFILES */}
          <div className="glass-card" style={{ padding: '1.6rem 1.85rem', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ marginBottom: '1.15rem' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
                <Code2 size={17} color="#f97316" />
                2. Developer Profiles
              </h2>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Enter your username or full profile URL — handles are automatically normalized for live synchronization.
              </p>
            </div>

            <div className="profile-edit-grid-3">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <LeetCodeIcon size={14} /> LeetCode Handle
                  </label>
                  {profileData.leetcode && (
                    <button
                      type="button"
                      onClick={() => setIsSyncModalOpen(true)}
                      style={{ fontSize: '0.7rem', color: '#f97316', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Sync Historical JSON
                    </button>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <Code2 size={15} color="#f97316" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={profileData.leetcode}
                    onChange={(e) => setProfileData(prev => ({ ...prev, leetcode: e.target.value }))}
                    placeholder="username"
                    className="input-search"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                  <GitBranch size={14} color="#22c55e" /> GitHub Handle
                </label>
                <div style={{ position: 'relative' }}>
                  <GitBranch size={15} color="#22c55e" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={profileData.github}
                    onChange={(e) => setProfileData(prev => ({ ...prev, github: e.target.value }))}
                    placeholder="username"
                    className="input-search"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                  <Linkedin size={14} color="#0a66c2" /> LinkedIn Handle / URL
                </label>
                <div style={{ position: 'relative' }}>
                  <Linkedin size={15} color="#0a66c2" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={profileData.linkedin}
                    onChange={(e) => setProfileData(prev => ({ ...prev, linkedin: e.target.value }))}
                    placeholder="username or profile URL"
                    className="input-search"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: TECHNICAL PREFERENCES */}
          <div className="glass-card" style={{ padding: '1.6rem 1.85rem', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ marginBottom: '1.15rem' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
                <Terminal size={17} color="#22c55e" />
                3. Technical Preferences
              </h2>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Languages, frameworks, and target interview companies displayed on your profile cards.
              </p>
            </div>

            <div className="profile-edit-grid-2">
              <div>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Primary Programming Languages & Frameworks
                </label>
                <div style={{ position: 'relative' }}>
                  <Terminal size={15} color="#22c55e" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={profileData.languages}
                    onChange={(e) => setProfileData(prev => ({ ...prev, languages: e.target.value }))}
                    placeholder="e.g. Python, C++, Java, C"
                    className="input-search"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Target Interview Companies
                </label>
                <div style={{ position: 'relative' }}>
                  <Target size={15} color="#f97316" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={profileData.targetCompanies}
                    onChange={(e) => setProfileData(prev => ({ ...prev, targetCompanies: e.target.value }))}
                    placeholder="e.g. Google, Meta, Amazon, Citadel"
                    className="input-search"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: PERSONAL INTRODUCTION */}
          <div className="glass-card" style={{ padding: '1.6rem 1.85rem', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  4. Personal Introduction
                </h2>
                <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  Short specialization bio for faculty mentors and cohort dossiers.
                </p>
              </div>
              <span style={{
                fontSize: '0.725rem',
                color: profileData.summary.length >= MAX_SUMMARY_LENGTH ? 'var(--hard-color)' : 'var(--text-dim)'
              }}>
                {profileData.summary.length} / {MAX_SUMMARY_LENGTH}
              </span>
            </div>

            <textarea
              maxLength={MAX_SUMMARY_LENGTH}
              rows={3}
              value={profileData.summary}
              onChange={(e) => setProfileData(prev => ({ ...prev, summary: e.target.value }))}
              placeholder="Write a brief introduction about your interview targets, Machine Learning focus, and DSA background..."
              style={{
                width: '100%',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.85rem',
                color: 'var(--text-main)',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.875rem',
                outline: 'none',
                resize: 'vertical'
              }}
            />
          </div>

          {/* PRIMARY SAVE BAR */}
          <div className="glass-card profile-sticky-save-bar" style={{ padding: '1.1rem 1.5rem', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="btn btn-secondary"
                style={{ padding: '0.6rem 1.2rem', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSyncingHandles}
                className="btn btn-primary"
                style={{ padding: '0.6rem 1.5rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
              >
                {isSyncingHandles ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
                {isSyncingHandles ? 'Saving & Syncing...' : 'Save Changes'}
              </button>
            </div>

            {savedSuccess && (
              <span style={{ fontSize: '0.825rem', color: 'var(--easy-color)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                <CheckCircle2 size={15} /> Profile changes saved & synced!
              </span>
            )}
          </div>
        </form>

        {/* ISOLATED ACCOUNT & DEVICE SECURITY SECTION */}
        <div className="glass-card" style={{ padding: '1.35rem 1.75rem', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(239, 68, 68, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Account & Device Session Security
            </h3>
            <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Sign out and clear local session cache on shared college laboratory machines.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCompleteDeviceLogout}
            className="btn btn-secondary"
            style={{
              padding: '0.55rem 1.2rem',
              fontSize: '0.825rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              color: 'var(--hard-color)',
              borderColor: 'rgba(239, 68, 68, 0.35)',
              background: 'rgba(239, 68, 68, 0.06)'
            }}
          >
            <LogOut size={15} />
            {confirmLogoutMode ? 'Click Again to Confirm Device Logout' : 'Complete Device Logout'}
          </button>
        </div>

        <HistoricalSyncModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
          onSync={(slugs) => {
            if (syncLeetCodeData) {
              syncLeetCodeData(slugs);
              setIsSyncModalOpen(false);
            }
          }}
        />
      </div>
    );
  }

  // ============================================================================
  // VIEW 1: FULL-WIDTH STUDENT PROFILE DASHBOARD (/profile)
  // ============================================================================
  return (
    <div className="profile-dashboard-shell animate-fade-in">
      {/* A. COMPACT PROFILE IDENTITY HEADER */}
      <section className="profile-identity-header">
        <div className="profile-identity-main">
          {/* Avatar with Subtle Camera Upload Trigger */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div style={{
              width: '92px',
              height: '92px',
              borderRadius: '50%',
              background: 'var(--bg-secondary)',
              border: '2px solid rgba(249, 115, 22, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden'
            }}>
              {profileData.avatar ? (
                <img src={profileData.avatar} alt={profileData.name || 'Candidate Avatar'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f97316' }}>
                  {(profileData.name || user?.name || 'CP').split(' ').map(n => n[0]).join('').slice(0, 2)}
                </span>
              )}
            </div>
            <label
              title="Upload Profile Photo"
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: '#ea580c',
                border: '2px solid var(--bg-card)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <Camera size={12} color="#ffffff" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {/* Identity Metadata */}
          <div style={{ flex: 1, minWidth: '240px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
                {profileData.name || user?.name || 'Candidate Profile'}
              </h1>

              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.2rem 0.65rem',
                borderRadius: '999px',
                fontSize: '0.725rem',
                fontWeight: 700,
                color: '#f97316',
                background: 'rgba(249, 115, 22, 0.1)',
                border: '1px solid rgba(249, 115, 22, 0.35)'
              }}>
                <CheckCircle2 size={12} color="#f97316" />
                Verified Candidate
              </span>

              {profileData.rollNumber && (
                <span style={{
                  padding: '0.2rem 0.65rem',
                  borderRadius: '999px',
                  fontSize: '0.725rem',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-main)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)'
                }}>
                  {profileData.rollNumber}
                </span>
              )}

              <span style={{
                padding: '0.2rem 0.65rem',
                borderRadius: '999px',
                fontSize: '0.725rem',
                fontWeight: 600,
                color: 'var(--text-main)',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)'
              }}>
                {formatBatchWithYear(profileData.batch)}
              </span>
            </div>

            <div className="profile-identity-subrow">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                <Building2 size={14} color="var(--text-muted)" />
                {profileData.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)'}
              </span>

              <span style={{ color: 'var(--border-color)', userSelect: 'none' }}>|</span>

              {/* Platform Quick Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                {lcHandle ? (
                  <a
                    href={`https://leetcode.com/u/${lcHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', textDecoration: 'none', borderRadius: '6px' }}
                  >
                    <LeetCodeIcon size={13} />
                    <span>@{lcHandle}</span>
                    <ExternalLink size={11} color="var(--text-muted)" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/profile/edit')}
                    className="btn btn-secondary"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px', color: 'var(--text-muted)' }}
                  >
                    <LeetCodeIcon size={13} />
                    <span>Link LeetCode</span>
                  </button>
                )}

                {ghHandle ? (
                  <a
                    href={`https://github.com/${ghHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', textDecoration: 'none', borderRadius: '6px' }}
                  >
                    <Github size={13} />
                    <span>@{ghHandle}</span>
                    <ExternalLink size={11} color="var(--text-muted)" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/profile/edit')}
                    className="btn btn-secondary"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px', color: 'var(--text-muted)' }}
                  >
                    <Github size={13} />
                    <span>Link GitHub</span>
                  </button>
                )}

                {linkedinHref ? (
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', textDecoration: 'none', borderRadius: '6px' }}
                  >
                    <Linkedin size={13} color="#0a66c2" />
                    <span>LinkedIn</span>
                    <ExternalLink size={11} color="var(--text-muted)" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/profile/edit')}
                    className="btn btn-secondary"
                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px', color: 'var(--text-muted)' }}
                  >
                    <Linkedin size={13} color="#0a66c2" />
                    <span>LinkedIn</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Edit Profile Button */}
        <button
          type="button"
          onClick={() => navigate('/profile/edit')}
          className="btn btn-secondary"
          style={{
            padding: '0.55rem 1rem',
            fontSize: '0.825rem',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            minHeight: '40px'
          }}
        >
          <Edit3 size={14} />
          Edit profile
        </button>
      </section>

      {/* B. FOUR STUDENT PROGRESS KPI CARDS */}
      <section className="profile-kpi-grid">
        {/* KPI 1: Problems Solved */}
        <div className="glass-card" style={{ padding: '1.15rem 1.35rem', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              background: 'rgba(249, 115, 22, 0.1)',
              border: '1px solid rgba(249, 115, 22, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Code2 size={20} color="#f97316" />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
                {totalSolvedDisplay}
              </div>
              <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.2rem', fontWeight: 500 }}>
                Problems Solved
              </div>
            </div>
          </div>
          <span style={{
            padding: '0.2rem 0.55rem',
            borderRadius: '999px',
            fontSize: '0.7rem',
            fontWeight: 700,
            color: '#4ade80',
            background: 'rgba(34, 197, 94, 0.12)',
            border: '1px solid rgba(34, 197, 94, 0.28)'
          }}>
            ↑ DSA
          </span>
        </div>

        {/* KPI 2: LeetCode Streak */}
        <div className="glass-card" style={{ padding: '1.15rem 1.35rem', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '10px',
            background: 'rgba(249, 115, 22, 0.1)',
            border: '1px solid rgba(249, 115, 22, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Flame size={20} color="#f97316" />
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
              {streakDisplay}
            </div>
            <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.2rem', fontWeight: 500 }}>
              LeetCode Streak
            </div>
          </div>
        </div>

        {/* KPI 3: GitHub Contributions */}
        <div className="glass-card" style={{ padding: '1.15rem 1.35rem', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '10px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Github size={20} color="var(--text-main)" />
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
              {ghContribsDisplay}
            </div>
            <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.2rem', fontWeight: 500 }}>
              GitHub Contributions
            </div>
          </div>
        </div>

        {/* KPI 4: Active Target Companies */}
        <div className="glass-card" style={{ padding: '1.15rem 1.35rem', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '10px',
            background: 'rgba(34, 197, 94, 0.1)',
            border: '1px solid rgba(34, 197, 94, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Target size={20} color="#22c55e" />
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
              {targetStats.length} active
            </div>
            <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.2rem', fontWeight: 500 }}>
              Target Companies
            </div>
          </div>
          {Array.isArray(liveGhStats?.recentRepos) && liveGhStats.recentRepos.length > 0 && (
            <div style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Top Public Repositories
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {liveGhStats.recentRepos.slice(0, 4).map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-nav-link"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      padding: '0.35rem 0.5rem',
                      borderRadius: '6px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      textDecoration: 'none',
                      fontSize: '0.75rem'
                    }}
                  >
                    <span style={{ color: 'var(--text-main)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {repo.name} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>• {repo.lang}</span>
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', flexShrink: 0 }}>
                      ★ {repo.stars || 0} ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* C. ACTIVITY OVERVIEW (LEFT) & TARGET COMPANY PROGRESS (RIGHT) */}
      <section className="profile-main-grid">
        {/* LEFT: ACTIVITY + RECENT ACTIVITY */}
        <div className="glass-card" style={{ padding: '1.5rem 1.65rem', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.35rem' }}>
          <div>
            {/* Card Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                  <BarChart3 size={18} color="#f97316" />
                  Activity ({selectedYear})
                </h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  Locked 12-month LeetCode & GitHub logs for {selectedYear}.
                </p>
              </div>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                aria-label="Select activity year"
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-main)',
                  padding: '0.4rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.775rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {[currentYearUtc, currentYearUtc - 1, currentYearUtc - 2].map((yr) => (
                  <option key={yr} value={yr}>{yr} (Jan – Dec)</option>
                ))}
              </select>
            </div>

            {/* Dual Locked 12-Month Year-Wise Heatmaps */}
            <div className="profile-activity-body">
              {[
                { key: 'lc', theme: 'orange', label: 'LeetCode Submissions', countLabel: `${leetcodeHeatmap.totalYearCount} solved`, icon: <LeetCodeIcon size={14} />, data: leetcodeHeatmap, unit: 'problem' },
                { key: 'gh', theme: 'green', label: 'GitHub Contributions', countLabel: `${githubHeatmap.totalYearCount} commits`, icon: <Github size={14} />, data: githubHeatmap, unit: 'contribution' }
              ].map((hm) => (
                <div key={hm.key} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem', fontSize: '0.75rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      {hm.icon}
                      {hm.label}
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{hm.countLabel}</span>
                  </div>

                  {/* Month Headers */}
                  <div className="profile-year-heatmap-grid" style={{ marginBottom: '0.25rem', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    <div />
                    {hm.data.weeks.map((_, wIdx) => {
                      const m = hm.data.monthHeaders.find(h => h.weekIdx === wIdx);
                      return (
                        <div key={wIdx} style={{ whiteSpace: 'nowrap', overflow: 'visible' }}>
                          {m ? m.name : ''}
                        </div>
                      );
                    })}
                  </div>

                  {/* Day Rows */}
                  <div className="profile-year-heatmap-grid">
                    <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gap: '2px', fontSize: '0.6rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      <span></span>
                      <span>Mon</span>
                      <span></span>
                      <span>Wed</span>
                      <span></span>
                      <span>Fri</span>
                      <span></span>
                    </div>

                    {hm.data.weeks.map((week, wIdx) => (
                      <div key={wIdx} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gap: '2px' }}>
                        {week.map((day, dIdx) => (
                          <div
                            key={dIdx}
                            title={day.inSelectedYear ? `${day.formattedDate}: ${day.count} ${hm.unit}${day.count === 1 ? '' : 's'}` : ''}
                            className="profile-year-heatmap-cell"
                            style={{
                              background: day.inSelectedYear ? getActivityCellColor(day.count, hm.theme) : 'transparent',
                              borderColor: day.inSelectedYear ? 'rgba(255, 255, 255, 0.04)' : 'transparent'
                            }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Compact Inline Legend */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.35rem', fontSize: '0.675rem', color: 'var(--text-muted)' }}>
                <span>Less</span>
                {[
                  'rgba(255, 255, 255, 0.05)',
                  '#0e4429',
                  '#006d32',
                  '#26a641',
                  '#39d353'
                ].map((color, idx) => (
                  <span key={idx} style={{ width: '10px', height: '10px', borderRadius: '2px', background: color, display: 'inline-block', border: '1px solid rgba(255,255,255,0.06)' }} />
                ))}
                <span>More</span>
              </div>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '0.925rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
                <Clock size={15} color="#f97316" />
                Recent Activity
              </h3>
              <button
                type="button"
                onClick={() => navigate('/tracker')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#f97316',
                  fontSize: '0.775rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                View all →
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {recentActivityItems.length === 0 ? (
                <div style={{ padding: '0.75rem 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  No recent activity recorded yet. Solve or mark company problems to see your history here.
                </div>
              ) : recentActivityItems.map((item, idx) => (
                <Link
                  key={item.id}
                  to="/tracker"
                  className="profile-nav-link"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.6rem 0.25rem',
                    borderBottom: idx < recentActivityItems.length - 1 ? '1px solid var(--border-color)' : 'none',
                    textDecoration: 'none',
                    fontSize: '0.8rem',
                    borderRadius: '4px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                    {item.type === 'solved' ? (
                      <CheckCircle2 size={15} color="#22c55e" style={{ flexShrink: 0 }} />
                    ) : (
                      <BookOpen size={15} color="#38bdf8" style={{ flexShrink: 0 }} />
                    )}
                    <span style={{ color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.type === 'solved' ? (
                        <>Solved <strong style={{ color: '#f97316' }}>{item.title}</strong></>
                      ) : (
                        item.title
                      )}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0 }}>
                    <span style={{
                      padding: '0.15rem 0.5rem',
                      borderRadius: '4px',
                      fontSize: '0.675rem',
                      fontWeight: 600,
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-muted)'
                    }}>
                      {item.source}
                    </span>
                    <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)', minWidth: '52px', textAlign: 'right' }}>
                      {item.timeLabel}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: TARGET COMPANY PROGRESS */}
        <div className="glass-card" style={{ padding: '1.5rem 1.65rem', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.15rem' }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                  <Target size={18} color="#22c55e" />
                  Company Readiness
                </h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  Your progress towards target interview companies.
                </p>
              </div>

              {showAddCompanySelect ? (
                <select
                  autoFocus
                  value=""
                  onChange={handleAddTargetCompany}
                  onBlur={() => setShowAddCompanySelect(false)}
                  style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid rgba(249, 115, 22, 0.55)',
                    color: 'var(--text-main)',
                    padding: '0.4rem 0.7rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.775rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Select company...</option>
                  {companies.filter(c => !targetCompanyIds.includes(c.id)).map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAddCompanySelect(true)}
                  style={{
                    background: 'rgba(249, 115, 22, 0.08)',
                    border: '1px solid rgba(249, 115, 22, 0.5)',
                    color: '#f97316',
                    padding: '0.4rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.775rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  + Add Company
                </button>
              )}
            </div>

            {/* Company Rows List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {targetStats.length === 0 ? (
                <div style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-color)', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  No target companies selected. Click <strong>+ Add Company</strong> above to track your progress.
                </div>
              ) : targetStats.map(({ company, solved, total, pct }) => (
                <div
                  key={company.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/company/${company.id}`)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/company/${company.id}`);
                    }
                  }}
                  className="profile-company-row"
                >
                  {/* Left: Logo + Name + Count */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: '145px' }}>
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      background: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0
                    }}>
                      {company.logoUrl ? (
                        <img src={company.logoUrl} alt={company.name} style={{ width: '22px', height: '22px', objectFit: 'contain' }} />
                      ) : (
                        <span style={{ fontWeight: 800, color: '#1c1917', fontSize: '0.9rem' }}>{company.name.charAt(0)}</span>
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {company.name}
                      </div>
                      <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
                        {solved} / {total} solved
                      </div>
                    </div>
                  </div>

                  {/* Middle: Progress Bar */}
                  <div style={{ flex: 1, height: '7px', borderRadius: '999px', background: 'var(--bg-card)', overflow: 'hidden', minWidth: '60px' }}>
                    <div style={{
                      width: `${Math.max(pct, solved > 0 ? 4 : 0)}%`,
                      height: '100%',
                      borderRadius: '999px',
                      background: pct >= 50 ? '#22c55e' : (pct >= 15 ? '#f59e0b' : 'rgba(255, 255, 255, 0.35)'),
                      transition: 'width 0.3s ease'
                    }} />
                  </div>

                  {/* Right: Percentage + Chevron + Remove */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-main)', minWidth: '34px', textAlign: 'right' }}>
                      {pct}%
                    </span>
                    <ChevronRight size={15} color="var(--text-muted)" />
                    <button
                      type="button"
                      onClick={(e) => handleRemoveTargetCompany(e, company.id)}
                      onKeyDown={(e) => e.stopPropagation()}
                      title={`Remove ${company.name}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-dim)',
                        cursor: 'pointer',
                        padding: '0.15rem',
                        display: 'inline-flex',
                        alignItems: 'center'
                      }}
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actionable Next Problem Recommendation */}
          {firstRecommendedTarget && (
            <Link
              to={`/company/${firstRecommendedTarget.company.id}`}
              className="profile-nav-link"
              style={{
                padding: '0.7rem 0.95rem',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(249, 115, 22, 0.06)',
                border: '1px solid rgba(249, 115, 22, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                textDecoration: 'none',
                fontSize: '0.775rem'
              }}
            >
              <span style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Next up for <strong style={{ color: 'var(--text-main)' }}>{firstRecommendedTarget.company.name}</strong>:{' '}
                <strong style={{ color: '#f97316' }}>{firstRecommendedTarget.nextUnsolvedProblem.title}</strong>
              </span>
              <ArrowUpRight size={14} color="#f97316" style={{ flexShrink: 0 }} />
            </Link>
          )}
          {Array.isArray(liveGhStats?.recentRepos) && liveGhStats.recentRepos.length > 0 && (
            <div style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Top Public Repositories
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {liveGhStats.recentRepos.slice(0, 4).map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-nav-link"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      padding: '0.35rem 0.5rem',
                      borderRadius: '6px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      textDecoration: 'none',
                      fontSize: '0.75rem'
                    }}
                  >
                    <span style={{ color: 'var(--text-main)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {repo.name} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>• {repo.lang}</span>
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', flexShrink: 0 }}>
                      ★ {repo.stars || 0} ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* D. DEDICATED LEETCODE & GITHUB PLATFORM CARDS */}
      <section className="profile-platforms-grid">
        {/* LEETCODE PROFILE CARD */}
        <div className="glass-card" style={{ padding: '1.5rem 1.65rem', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <LeetCodeIcon size={24} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  LeetCode Profile
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>{lcHandle ? `@${lcHandle}` : 'Not connected'}</span>
                  {lcHandle && <ExternalLink size={12} color="var(--text-muted)" />}
                </div>
              </div>
            </div>

            {lcHandle ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <button
                  type="button"
                  onClick={() => refreshPlatformStats(true)}
                  disabled={isRefreshingPlatforms}
                  title="Sync LeetCode statistics"
                  className="btn btn-secondary"
                  style={{ padding: '0.45rem 0.65rem', fontSize: '0.75rem' }}
                >
                  <RefreshCw size={13} className={isRefreshingPlatforms ? 'animate-spin' : ''} />
                </button>
                <a
                  href={`https://leetcode.com/u/${lcHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    background: 'rgba(249, 115, 22, 0.08)',
                    border: '1px solid rgba(249, 115, 22, 0.5)',
                    color: '#f97316',
                    padding: '0.45rem 0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.775rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem'
                  }}
                >
                  <span>View profile</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/profile/edit')}
                style={{
                  background: 'rgba(249, 115, 22, 0.08)',
                  border: '1px solid rgba(249, 115, 22, 0.5)',
                  color: '#f97316',
                  padding: '0.45rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.775rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Connect handle →
              </button>
            )}
          </div>

          <div className="profile-platform-stats-row">
            <div style={{ borderRight: '1px solid var(--border-color)', paddingRight: '0.75rem' }}>
              <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 500 }}>Problems Solved</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                {totalSolvedDisplay}
              </div>
              {liveLcStats && (
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.3rem', fontSize: '0.675rem', fontWeight: 700 }}>
                  <span style={{ color: '#4ade80' }}>E {liveLcStats.easySolved || 0}</span>
                  <span style={{ color: '#fbbf24' }}>M {liveLcStats.mediumSolved || 0}</span>
                  <span style={{ color: '#f87171' }}>H {liveLcStats.hardSolved || 0}</span>
                </div>
              )}
            </div>

            <div style={{ borderRight: '1px solid var(--border-color)', paddingRight: '0.75rem' }}>
              <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 500 }}>Official Streak</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f97316', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Flame size={16} color="#f97316" />
                {streakDisplay}
              </div>
              {liveLcStats?.contestRating > 0 && (
                <div style={{ fontSize: '0.675rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Rating: <strong style={{ color: 'var(--text-main)' }}>{liveLcStats.contestRating}</strong>
                </div>
              )}
            </div>

            <div>
              <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: '0.35rem' }}>
                Top Languages
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {parsedLanguages.map((lang) => (
                  <span
                    key={lang}
                    style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '999px',
                      fontSize: '0.725rem',
                      fontWeight: 600,
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-main)'
                    }}
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {recentActivityItems.length > 0 && (
            <div style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Recently Solved Questions
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {recentActivityItems.slice(0, 4).map((item) => (
                  <a
                    key={item.id}
                    href={`https://leetcode.com/problems/${item.slug}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-nav-link"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      padding: '0.35rem 0.5rem',
                      borderRadius: '6px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      textDecoration: 'none',
                      fontSize: '0.75rem'
                    }}
                  >
                    <span style={{ color: 'var(--text-main)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      ✓ {item.title}
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', flexShrink: 0 }}>
                      {item.timeLabel} ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* GITHUB PROFILE CARD */}
        <div className="glass-card" style={{ padding: '1.5rem 1.65rem', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Github size={24} color="var(--text-main)" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  GitHub Profile
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>{ghHandle ? `@${ghHandle}` : 'Not connected'}</span>
                  {ghHandle && <ExternalLink size={12} color="var(--text-muted)" />}
                </div>
              </div>
            </div>

            {ghHandle ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <button
                  type="button"
                  onClick={() => refreshPlatformStats(true)}
                  disabled={isRefreshingPlatforms}
                  title="Sync GitHub statistics"
                  className="btn btn-secondary"
                  style={{ padding: '0.45rem 0.65rem', fontSize: '0.75rem' }}
                >
                  <RefreshCw size={13} className={isRefreshingPlatforms ? 'animate-spin' : ''} />
                </button>
                <a
                  href={`https://github.com/${ghHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    background: 'rgba(249, 115, 22, 0.08)',
                    border: '1px solid rgba(249, 115, 22, 0.5)',
                    color: '#f97316',
                    padding: '0.45rem 0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.775rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem'
                  }}
                >
                  <span>View profile</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/profile/edit')}
                style={{
                  background: 'rgba(249, 115, 22, 0.08)',
                  border: '1px solid rgba(249, 115, 22, 0.5)',
                  color: '#f97316',
                  padding: '0.45rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.775rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Connect handle →
              </button>
            )}
          </div>

          <div className="profile-platform-stats-row">
            <div style={{ borderRight: '1px solid var(--border-color)', paddingRight: '0.75rem' }}>
              <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 500 }}>Public Repositories</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                {ghReposDisplay}
              </div>
            </div>

            <div style={{ borderRight: '1px solid var(--border-color)', paddingRight: '0.75rem' }}>
              <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 500 }}>Contributions (All Time)</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                {ghContribsDisplay}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: '0.35rem' }}>
                Primary Technologies
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {parsedGhTech.map((tech) => (
                  <span
                    key={tech}
                    style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '999px',
                      fontSize: '0.725rem',
                      fontWeight: 600,
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-main)'
                    }}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {Array.isArray(liveGhStats?.recentRepos) && liveGhStats.recentRepos.length > 0 && (
            <div style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Top Public Repositories
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {liveGhStats.recentRepos.slice(0, 4).map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-nav-link"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      padding: '0.35rem 0.5rem',
                      borderRadius: '6px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      textDecoration: 'none',
                      fontSize: '0.75rem'
                    }}
                  >
                    <span style={{ color: 'var(--text-main)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {repo.name} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>• {repo.lang}</span>
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', flexShrink: 0 }}>
                      ★ {repo.stars || 0} ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
