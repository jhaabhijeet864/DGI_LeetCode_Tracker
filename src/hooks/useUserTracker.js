import { useState, useEffect } from 'react';

const STORAGE_KEY_SOLVED = 'algovault_solved_problems';
const STORAGE_KEY_BOOKMARKS = 'algovault_bookmarked_problems';

export function useUserTracker() {
  const [solved, setSolved] = useState(() => {
    try {
      const item = localStorage.getItem(STORAGE_KEY_SOLVED);
      return item ? new Set(JSON.parse(item)) : new Set();
    } catch (e) {
      console.error('Error loading solved problems', e);
      return new Set();
    }
  });

  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const item = localStorage.getItem(STORAGE_KEY_BOOKMARKS);
      return item ? new Set(JSON.parse(item)) : new Set();
    } catch (e) {
      console.error('Error loading bookmarked problems', e);
      return new Set();
    }
  });

  // Save to localStorage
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

  const toggleSolved = (problemId) => {
    setSolved(prev => {
      const next = new Set(prev);
      if (next.has(problemId)) {
        next.delete(problemId);
      } else {
        next.add(problemId);
      }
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
    a.download = `algovault-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const importData = (jsonData) => {
    try {
      const parsed = JSON.parse(jsonData);
      if (Array.isArray(parsed.solved)) {
        setSolved(new Set(parsed.solved));
      }
      if (Array.isArray(parsed.bookmarks)) {
        setBookmarks(new Set(parsed.bookmarks));
      }
      return true;
    } catch (e) {
      console.error('Failed to import progress data', e);
      return false;
    }
  };

  const clearAllData = () => {
    setSolved(new Set());
    setBookmarks(new Set());
    localStorage.removeItem(STORAGE_KEY_SOLVED);
    localStorage.removeItem(STORAGE_KEY_BOOKMARKS);
  };

  return {
    solved,
    bookmarks,
    isSolved: (id) => solved.has(id),
    isBookmarked: (id) => bookmarks.has(id),
    toggleSolved,
    toggleBookmark,
    exportData,
    importData,
    clearAllData,
    solvedCount: solved.size,
    bookmarkCount: bookmarks.size
  };
}
