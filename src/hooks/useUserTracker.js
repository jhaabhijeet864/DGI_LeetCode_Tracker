import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { academicDataService } from '../services/academicDataService';

const STORAGE_KEY_SOLVED = 'algovault_solved_problems';
const STORAGE_KEY_BOOKMARKS = 'algovault_bookmarked_problems';

export function useUserTracker() {
  const { user } = useAuth();

  const [solved, setSolved] = useState(() => {
    try {
      const item = localStorage.getItem(STORAGE_KEY_SOLVED);
      return item ? new Set(JSON.parse(item)) : new Set();
    } catch (e) {
      return new Set();
    }
  });

  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const item = localStorage.getItem(STORAGE_KEY_BOOKMARKS);
      return item ? new Set(JSON.parse(item)) : new Set();
    } catch (e) {
      return new Set();
    }
  });

  // Sync to Supabase Database on change if logged in
  const syncToSupabase = async (newSolvedSet, newBookmarksSet) => {
    if (!user || user.isGuest || !isSupabaseConfigured || !supabase) return;

    try {
      await supabase.from('user_progress').upsert({
        user_id: user.id,
        solved_problems: Array.from(newSolvedSet),
        bookmarked_problems: Array.from(newBookmarksSet),
        updated_at: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error upserting to Supabase:', err);
    }
  };

  // Hydrate user progress from Supabase DB on login
  useEffect(() => {
    if (!user || user.isGuest || !isSupabaseConfigured || !supabase) return;

    let isMounted = true;

    async function fetchUserProgress() {
      try {
        const { data, error } = await supabase
          .from('user_progress')
          .select('solved_problems, bookmarked_problems')
          .eq('user_id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error fetching Supabase user progress:', error);
          return;
        }

        if (data && isMounted) {
          setSolved(prevSolved => {
            const mergedSolved = new Set([...prevSolved, ...(data.solved_problems || [])]);
            setBookmarks(prevBookmarks => {
              const mergedBookmarks = new Set([...prevBookmarks, ...(data.bookmarked_problems || [])]);
              
              setTimeout(() => {
                if (isMounted) syncToSupabase(mergedSolved, mergedBookmarks);
              }, 0);
              
              return mergedBookmarks;
            });
            return mergedSolved;
          });
        }
      } catch (err) {
        console.error('Failed to sync progress from Supabase:', err);
      }
    }

    fetchUserProgress();

    return () => { isMounted = false; };
  }, [user]);

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SOLVED, JSON.stringify(Array.from(solved)));
    } catch (e) {
      console.error('Error saving solved problems', e);
    }
  }, [solved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BOOKMARKS, JSON.stringify(Array.from(bookmarks)));
    } catch (e) {
      console.error('Error saving bookmarked problems', e);
    }
  }, [bookmarks]);

  // Sync solving metrics with Academic Portal Ledger
  useEffect(() => {
    if (user && user.email) {
      academicDataService.registerOrSyncStudent(user, { total_solved: solved.size });
    }
  }, [solved, user]);

  const syncLeetCodeData = (slugsArray) => {
    if (!slugsArray || slugsArray.length === 0) return 0;
    
    let addedCount = 0;
    setSolved(prev => {
      const next = new Set(prev);
      slugsArray.forEach(slug => {
        if (!next.has(slug)) {
          next.add(slug);
          addedCount++;
        }
      });
      
      if (addedCount > 0) {
        syncToSupabase(next, bookmarks);
      }
      return next;
    });
    
    return addedCount;
  };

  const toggleSolved = (problemId) => {
    setSolved(prev => {
      const next = new Set(prev);
      if (next.has(problemId)) {
        next.delete(problemId);
      } else {
        next.add(problemId);
      }
      syncToSupabase(next, bookmarks);
      return next;
    });
  };

  const toggleBookmark = (problemId) => {
    setBookmarks(prev => {
      const next = new Set(prev);
      if (next.has(problemId)) {
        next.delete(problemId);
      } else {
        next.add(problemId);
      }
      syncToSupabase(solved, next);
      return next;
    });
  };

  const exportData = () => {
    const data = {
      solved: Array.from(solved),
      bookmarks: Array.from(bookmarks),
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dgi-leetcode-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const importData = (jsonData) => {
    try {
      const parsed = JSON.parse(jsonData);
      const newSolved = Array.isArray(parsed.solved) ? new Set(parsed.solved) : solved;
      const newBookmarks = Array.isArray(parsed.bookmarks) ? new Set(parsed.bookmarks) : bookmarks;

      setSolved(newSolved);
      setBookmarks(newBookmarks);
      syncToSupabase(newSolved, newBookmarks);
      return true;
    } catch (e) {
      console.error('Failed to import progress data', e);
      return false;
    }
  };

  const clearAllData = () => {
    const emptySet = new Set();
    setSolved(emptySet);
    setBookmarks(emptySet);
    localStorage.removeItem(STORAGE_KEY_SOLVED);
    localStorage.removeItem(STORAGE_KEY_BOOKMARKS);
    syncToSupabase(emptySet, emptySet);
  };

  return {
    solved,
    bookmarks,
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
