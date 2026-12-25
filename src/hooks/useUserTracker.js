import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { academicDataService } from '../services/academicDataService';

const LEGACY_KEY_SOLVED = 'algovault_solved_problems';
const LEGACY_KEY_BOOKMARKS = 'algovault_bookmarked_problems';
const LEGACY_KEY_ACTIVITY = 'dgi_solved_activity_history';

export function getTrackerStorageKeys(user) {
  const scope = (!user || user.isGuest)
    ? 'guest'
    : (user.id || (user.email ? user.email.trim().toLowerCase() : 'guest'));
  return {
    scope,
    solvedKey: `dgi_solved_${scope}`,
    bookmarksKey: `dgi_bookmarks_${scope}`,
    activityKey: `dgi_activity_${scope}`,
    updatedAtKey: `dgi_tracker_updated_${scope}`
  };
}

function loadSetFromStorage(scopedKey, allowLegacyFallback = false, legacyKey = '') {
  try {
    const raw = localStorage.getItem(scopedKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
    if (allowLegacyFallback && legacyKey) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const parsedLegacy = JSON.parse(legacyRaw);
        if (Array.isArray(parsedLegacy)) return new Set(parsedLegacy);
      }
    }
  } catch (e) {}
  return new Set();
}

function loadActivityFromStorage(activityKey, allowLegacyFallback = false) {
  try {
    const raw = localStorage.getItem(activityKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
    if (allowLegacyFallback) {
      const legacyRaw = localStorage.getItem(LEGACY_KEY_ACTIVITY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    }
  } catch (e) {}
  return {};
}

export function useUserTracker(problemsData = null) {
  const { user, isAuthenticated, openAuthModal, showToast } = useAuth();
  const { scope, solvedKey, bookmarksKey, activityKey, updatedAtKey } = useMemo(
    () => getTrackerStorageKeys(user),
    [user?.id, user?.email, user?.isGuest]
  );

  const [solved, setSolved] = useState(() => loadSetFromStorage(solvedKey, scope === 'guest', LEGACY_KEY_SOLVED));
  const [bookmarks, setBookmarks] = useState(() => loadSetFromStorage(bookmarksKey, scope === 'guest', LEGACY_KEY_BOOKMARKS));
  const [activityHistory, setActivityHistory] = useState(() => loadActivityFromStorage(activityKey, scope === 'guest'));
  const [isCloudHydrated, setIsCloudHydrated] = useState(() => !isSupabaseConfigured || !supabase);
  const [syncError, setSyncError] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  // Build quick lookup of problem difficulty from problemsData when available
  const problemDifficultyLookup = useMemo(() => {
    const map = new Map();
    if (!problemsData || typeof problemsData !== 'object') return map;
    for (const periodsObj of Object.values(problemsData)) {
      if (!periodsObj || typeof periodsObj !== 'object') continue;
      const allList = periodsObj.all || periodsObj.more_6m || periodsObj['30d'] || [];
      for (const p of allList) {
        if (p && p.id && !map.has(p.id)) {
          map.set(p.id, (p.difficulty || 'MEDIUM').toUpperCase());
        }
      }
    }
    return map;
  }, [problemsData]);

  // Reload isolated user state when active user changes (prevents cross-user data leak on shared PCs)
  useEffect(() => {
    setSolved(loadSetFromStorage(solvedKey, scope === 'guest', LEGACY_KEY_SOLVED));
    setBookmarks(loadSetFromStorage(bookmarksKey, scope === 'guest', LEGACY_KEY_BOOKMARKS));
    setActivityHistory(loadActivityFromStorage(activityKey, scope === 'guest'));
  }, [scope, solvedKey, bookmarksKey, activityKey]);

  // Sync to Supabase Database on change if logged in
  const syncToSupabase = useCallback(async (newSolvedSet, newBookmarksSet, mutationIso = new Date().toISOString()) => {
    try {
      localStorage.setItem(updatedAtKey, mutationIso);
    } catch (e) {}

    if (!user || user.isGuest || !isSupabaseConfigured || !supabase) return true;

    try {
      const { error } = await supabase.from('user_progress').upsert({
        user_id: user.id,
        solved_problems: Array.from(newSolvedSet),
        bookmarked_problems: Array.from(newBookmarksSet),
        updated_at: mutationIso
      });
      if (error) {
        setSyncError(error.message || 'Failed to sync progress to cloud');
        return false;
      }
      setSyncError(null);
      setLastSyncedAt(mutationIso);
      return true;
    } catch (err) {
      setSyncError(err?.message || 'Error upserting user progress');
      console.error('Error upserting user progress');
      return false;
    }
  }, [user, updatedAtKey]);

  // Hydrate user progress from Supabase DB on login (timestamp-reconciled so intentional deletions do not resurrect)
  useEffect(() => {
    if (!user || user.isGuest || !isSupabaseConfigured || !supabase) {
      setIsCloudHydrated(true);
      return;
    }

    let isMounted = true;
    setIsCloudHydrated(false);

    async function fetchUserProgress() {
      try {
        const { data, error } = await supabase
          .from('user_progress')
          .select('solved_problems, bookmarked_problems, updated_at')
          .eq('user_id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') {
          if (isMounted) {
            setSyncError(error.message || 'Failed to fetch cloud progress');
            setIsCloudHydrated(true);
          }
          return;
        }

        if (data && isMounted) {
          let localUpdatedIso = null;
          try {
            localUpdatedIso = localStorage.getItem(updatedAtKey);
          } catch (e) {}

          const cloudTs = data.updated_at ? Date.parse(data.updated_at) : 0;
          const localTs = localUpdatedIso ? Date.parse(localUpdatedIso) : 0;
          const cloudSolvedArr = Array.isArray(data.solved_problems) ? data.solved_problems : [];
          const cloudBookmarksArr = Array.isArray(data.bookmarked_problems) ? data.bookmarked_problems : [];

          if (cloudTs > 0 && (!localTs || cloudTs >= localTs)) {
            // Cloud state is authoritative (preserves intentional un-solves and un-bookmarks from other sessions)
            setSolved(new Set(cloudSolvedArr));
            setBookmarks(new Set(cloudBookmarksArr));
            try {
              localStorage.setItem(updatedAtKey, data.updated_at);
            } catch (e) {}
          } else if (localTs > cloudTs) {
            // Local state has newer offline edits; push authoritative local state to cloud
            const localSolved = loadSetFromStorage(solvedKey, false);
            const localBookmarks = loadSetFromStorage(bookmarksKey, false);
            setSolved(localSolved);
            setBookmarks(localBookmarks);
            syncToSupabase(localSolved, localBookmarks, localUpdatedIso);
          } else {
            // First-time migration with no timestamps: merge once and stamp
            setSolved(prev => new Set([...prev, ...cloudSolvedArr]));
            setBookmarks(prev => new Set([...prev, ...cloudBookmarksArr]));
          }
          setSyncError(null);
          setLastSyncedAt(data.updated_at || new Date().toISOString());
        }
      } catch (err) {
        if (isMounted) setSyncError(err?.message || 'Progress hydration failed');
      } finally {
        if (isMounted) setIsCloudHydrated(true);
      }
    }

    fetchUserProgress();

    return () => { isMounted = false; };
  }, [user, solvedKey, bookmarksKey, updatedAtKey, syncToSupabase]);

  // Persist to scoped keys in LocalStorage (only write legacy key if guest)
  useEffect(() => {
    try {
      const serialized = JSON.stringify(Array.from(solved));
      localStorage.setItem(solvedKey, serialized);
      if (scope === 'guest') {
        localStorage.setItem(LEGACY_KEY_SOLVED, serialized);
      }
    } catch (e) {}
  }, [solved, solvedKey, scope]);

  useEffect(() => {
    try {
      const serialized = JSON.stringify(Array.from(bookmarks));
      localStorage.setItem(bookmarksKey, serialized);
      if (scope === 'guest') {
        localStorage.setItem(LEGACY_KEY_BOOKMARKS, serialized);
      }
    } catch (e) {}
  }, [bookmarks, bookmarksKey, scope]);

  useEffect(() => {
    try {
      const serialized = JSON.stringify(activityHistory);
      localStorage.setItem(activityKey, serialized);
      if (scope === 'guest') {
        localStorage.setItem(LEGACY_KEY_ACTIVITY, serialized);
      }
    } catch (e) {}
  }, [activityHistory, activityKey, scope]);

  // Sync solving metrics & breakdown with Academic Portal Ledger (only after cloud hydration completes, scoped as 'tracker' source so synced LeetCode totals are never wiped)
  useEffect(() => {
    if (!isCloudHydrated) return;
    if (user && (user.email || user.roll_number || user.id) && !user.isGuest) {
      let easy = 0, medium = 0, hard = 0;
      if (problemDifficultyLookup.size > 0) {
        solved.forEach(id => {
          const diff = problemDifficultyLookup.get(id) || 'MEDIUM';
          if (diff === 'EASY') easy++;
          else if (diff === 'HARD') hard++;
          else medium++;
        });
      }
      const metricsUpdate = {
        total_solved: solved.size,
        solved_problems: Array.from(solved)
      };
      if (problemDifficultyLookup.size > 0) {
        metricsUpdate.easy_solved = easy;
        metricsUpdate.medium_solved = medium;
        metricsUpdate.hard_solved = hard;
      }
      academicDataService.registerOrSyncStudent(user, metricsUpdate, { source: 'tracker' });
    }
  }, [solved, user, problemDifficultyLookup, isCloudHydrated]);

  const recordDailyActivity = useCallback((deltaCount = 1) => {
    if (deltaCount === 0) return;
    const todayStr = new Date().toISOString().slice(0, 10);
    setActivityHistory(prev => {
      const nextCount = Math.max(0, (Number(prev[todayStr]) || 0) + deltaCount);
      const next = { ...prev };
      if (nextCount > 0) {
        next[todayStr] = nextCount;
      } else {
        delete next[todayStr];
      }
      return next;
    });
  }, []);

  const syncLeetCodeData = (slugsArray) => {
    if (!slugsArray || slugsArray.length === 0) return 0;

    let addedCount = 0;
    const next = new Set(solved);
    slugsArray.forEach(slug => {
      if (slug && !next.has(slug)) {
        next.add(slug);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      setSolved(next);
      syncToSupabase(next, bookmarks);
      recordDailyActivity(addedCount);
    }

    return addedCount;
  };

  const toggleSolved = (problemId) => {
    if (!isAuthenticated) {
      showToast?.('Sign in or create a student account to track solved problems.', 'error');
      openAuthModal?.('login');
      return;
    }
    const isAdding = !solved.has(problemId);
    const next = new Set(solved);
    if (isAdding) {
      next.add(problemId);
      recordDailyActivity(1);
    } else {
      next.delete(problemId);
      recordDailyActivity(-1);
    }
    setSolved(next);
    syncToSupabase(next, bookmarks);
  };

  const toggleBookmark = (problemId) => {
    if (!isAuthenticated) {
      showToast?.('Sign in or create a student account to bookmark problems.', 'error');
      openAuthModal?.('login');
      return;
    }
    const next = new Set(bookmarks);
    if (next.has(problemId)) {
      next.delete(problemId);
    } else {
      next.add(problemId);
    }
    setBookmarks(next);
    syncToSupabase(solved, next);
  };

  const exportData = () => {
    const data = {
      solved: Array.from(solved),
      bookmarks: Array.from(bookmarks),
      activityHistory,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dgi-leetcode-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (jsonData) => {
    try {
      const parsed = JSON.parse(jsonData);
      const newSolved = Array.isArray(parsed.solved) ? new Set(parsed.solved) : solved;
      const newBookmarks = Array.isArray(parsed.bookmarks) ? new Set(parsed.bookmarks) : bookmarks;
      if (parsed.activityHistory && typeof parsed.activityHistory === 'object') {
        setActivityHistory(parsed.activityHistory);
      }

      setSolved(newSolved);
      setBookmarks(newBookmarks);
      syncToSupabase(newSolved, newBookmarks);
      return true;
    } catch (e) {
      return false;
    }
  };

  const clearAllData = () => {
    const emptySet = new Set();
    setSolved(emptySet);
    setBookmarks(emptySet);
    setActivityHistory({});
    localStorage.removeItem(solvedKey);
    localStorage.removeItem(bookmarksKey);
    localStorage.removeItem(activityKey);
    localStorage.removeItem(updatedAtKey);
    localStorage.removeItem(LEGACY_KEY_SOLVED);
    localStorage.removeItem(LEGACY_KEY_BOOKMARKS);
    localStorage.removeItem(LEGACY_KEY_ACTIVITY);
    syncToSupabase(emptySet, emptySet);
  };

  return {
    solved,
    bookmarks,
    activityHistory,
    syncError,
    lastSyncedAt,
    isSolved: (id) => solved.has(id),
    isBookmarked: (id) => bookmarks.has(id),
    toggleSolved,
    toggleBookmark,
    syncLeetCodeData,
    exportData,
    importData,
    clearAllData,
    solvedCount: solved.size,
    bookmarkCount: bookmarks.size
  };
}
