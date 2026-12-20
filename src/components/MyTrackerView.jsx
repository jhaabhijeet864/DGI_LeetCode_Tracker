import React, { useState, useMemo } from 'react';
import { 
  BookmarkCheck, Star, Search, Filter, Download, Upload, Trash2, 
  ExternalLink, CheckCircle2, Circle, Flame, Target, ShieldCheck 
} from 'lucide-react';
import { CompanyReadinessCards } from './CompanyReadinessCards';
import { useAuth } from '../context/AuthContext';

export function MyTrackerView({ tracker, problemsMap, isLoadingProblems = false, companies }) {
  const { user, isSupabaseConfigured } = useAuth();
  const [filterMode, setFilterMode] = useState('solved'); // 'solved', 'bookmarks'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('ALL');

  // Flatten and map all problem IDs to metadata
  const allProblemsMap = useMemo(() => {
    const map = new Map();
    if (!problemsMap) return map;

    const companyNameLookup = new Map();
    if (Array.isArray(companies)) {
      companies.forEach(c => {
        if (c.id) companyNameLookup.set(c.id, c.name);
      });
    }

    Object.entries(problemsMap).forEach(([companyId, periodsObj]) => {
      const companyDisplayName = companyNameLookup.get(companyId) || companyId.charAt(0).toUpperCase() + companyId.slice(1);
      if (periodsObj && typeof periodsObj === 'object') {
        Object.values(periodsObj).forEach(problemArray => {
          if (Array.isArray(problemArray)) {
            problemArray.forEach(p => {
              if (p && p.id && !map.has(p.id)) {
                map.set(p.id, {
                  ...p,
                  companyName: companyDisplayName,
                  url: p.link || `https://leetcode.com/problems/${p.id}/`
                });
              }
            });
          }
        });
      }
    });

    return map;
  }, [problemsMap, companies]);

  // Solved and Bookmarked lists
  const solvedList = useMemo(() => {
    return Array.from(tracker.solved).map(id => {
      const metadata = allProblemsMap.get(id);
      return metadata || {
        id,
        title: id ? id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : `LeetCode Problem #${id}`,
        difficulty: 'MEDIUM',
        url: `https://leetcode.com/problems/${id}/`
      };
    });
  }, [tracker.solved, allProblemsMap]);

  const bookmarkList = useMemo(() => {
    return Array.from(tracker.bookmarks).map(id => {
      const metadata = allProblemsMap.get(id);
      return metadata || {
        id,
        title: id ? id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : `LeetCode Problem #${id}`,
        difficulty: 'MEDIUM',
        url: `https://leetcode.com/problems/${id}/`
      };
    });
  }, [tracker.bookmarks, allProblemsMap]);

  const currentDisplayList = filterMode === 'solved' ? solvedList : bookmarkList;

  // Filtered List based on Search & Difficulty
  const filteredProblems = useMemo(() => {
    return currentDisplayList.filter(p => {
      const matchesSearch = !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase()) || p.id.toString().includes(searchQuery);
      const matchesDiff = selectedDifficulty === 'ALL' || p.difficulty.toUpperCase() === selectedDifficulty;
      return matchesSearch && matchesDiff;
    });
  }, [currentDisplayList, searchQuery, selectedDifficulty]);

  // Difficulty Stats
  const difficultyCounts = useMemo(() => {
    let easy = 0, medium = 0, hard = 0;
    currentDisplayList.forEach(p => {
      const diff = (p.difficulty || '').toUpperCase();
      if (diff === 'EASY') easy++;
      else if (diff === 'HARD') hard++;
      else medium++;
    });
    return { easy, medium, hard };
  }, [currentDisplayList]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Hero Card */}
      <div className="glass-card" style={{ padding: '2rem 1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                Personal Study Tracker
              </h1>
              {isSupabaseConfigured && (
                <span className="badge badge-easy" style={{ fontSize: '0.65rem' }}>
                  <ShieldCheck size={12} /> Cloud Synced
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
              Welcome back, <strong>{user?.name || 'Candidate'}</strong>! Manage your completed problems, bookmarks, and readiness targets.
            </p>
          </div>

          {/* Backup & Import Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={tracker.exportData}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
              title="Export JSON Backup"
            >
              <Download size={14} /> Export Backup
            </button>
            <button
              onClick={tracker.clearAllData}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.65rem', fontSize: '0.8rem', color: 'var(--hard-color)' }}
              title="Clear Saved Tracker Data"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Stats Summary Chips */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginTop: '1.5rem'
        }}>
          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Solved</span>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
              {tracker.solvedCount} Questions
            </div>
          </div>

          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Bookmarks Starred</span>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--medium-color)', marginTop: '0.2rem' }}>
              {tracker.bookmarkCount} Questions
            </div>
          </div>

          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Difficulty Mix</span>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: '0.35rem', display: 'flex', gap: '0.5rem' }}>
              <span style={{ color: 'var(--easy-color)' }}>{difficultyCounts.easy} Easy</span> • {' '}
              <span style={{ color: 'var(--medium-color)' }}>{difficultyCounts.medium} Med</span> • {' '}
              <span style={{ color: 'var(--hard-color)' }}>{difficultyCounts.hard} Hard</span>
            </div>
          </div>
        </div>
      </div>

      {/* Target Company Readiness Gauges */}
      <CompanyReadinessCards companies={companies} solvedSet={tracker.solved} problemsMap={problemsMap} />

      {/* Main Problems Tracker View */}
      <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)' }}>
        {/* Controls Bar: Mode Tabs + Search + Difficulty Filter */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem'
        }}>
          {/* Mode Switcher */}
          <div style={{
            display: 'flex',
            gap: '0.35rem',
            background: 'var(--bg-secondary)',
            padding: '0.25rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-color)'
          }}>
            <button
              onClick={() => setFilterMode('solved')}
              className={`btn ${filterMode === 'solved' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 1rem', fontSize: '0.825rem' }}
            >
              <CheckCircle2 size={15} />
              Solved ({tracker.solvedCount})
            </button>
            <button
              onClick={() => setFilterMode('bookmarks')}
              className={`btn ${filterMode === 'bookmarks' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 1rem', fontSize: '0.825rem' }}
            >
              <Star size={15} />
              Bookmarks ({tracker.bookmarkCount})
            </button>
          </div>

          {/* Search & Filter Inputs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' }}>
            <div style={{ position: 'relative', minWidth: '220px', flex: 1, maxWidth: '320px' }}>
              <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search problem title or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-search"
                style={{ paddingLeft: '2.5rem', fontSize: '0.825rem' }}
              />
            </div>

            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                padding: '0.55rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.825rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="ALL">All Difficulties</option>
              <option value="EASY">Easy Only</option>
              <option value="MEDIUM">Medium Only</option>
              <option value="HARD">Hard Only</option>
            </select>
          </div>
        </div>

        {/* Problems List Table */}
        {isLoadingProblems && allProblemsMap.size === 0 ? (
          <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading problem metadata...
          </div>
        ) : filteredProblems.length === 0 ? (
          <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <BookmarkCheck size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.35rem' }}>
              {filterMode === 'solved' ? 'No Solved Problems Yet' : 'No Bookmarked Problems Yet'}
            </h4>
            <p style={{ fontSize: '0.85rem' }}>
              {filterMode === 'solved' 
                ? 'Explore company question lists and click "Mark Solved" to track your progress.'
                : 'Star important questions while studying to save them here for final review.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filteredProblems.map(problem => {
              const isSolved = tracker.isSolved(problem.id);
              const isBookmarked = tracker.isBookmarked(problem.id);
              const diffUpper = (problem.difficulty || 'MEDIUM').toUpperCase();
              const badgeClass = diffUpper === 'EASY' ? 'badge-easy' : (diffUpper === 'HARD' ? 'badge-hard' : 'badge-medium');

              return (
                <div key={problem.id} style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.85rem 1.1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  transition: 'border-color 0.15s ease'
                }}>
                  {/* Left: Checkbox + Title + ID */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: 1, minWidth: 0 }}>
                    <button
                      onClick={() => tracker.toggleSolved(problem.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: isSolved ? 'var(--easy-color)' : 'var(--text-muted)' }}
                    >
                      {isSolved ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    </button>

                    <div style={{ minWidth: 0 }}>
                      <a
                        href={problem.url || `https://leetcode.com/problems/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontSize: '0.925rem',
                          fontWeight: 700,
                          color: 'var(--text-main)',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem'
                        }}
                      >
                        <span>{problem.title}</span>
                        <ExternalLink size={13} color="var(--text-muted)" />
                      </a>
                      {problem.companyName && (
                        <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.1rem' }}>
                          From {problem.companyName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Difficulty Badge + Star Bookmark */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className={`badge ${badgeClass}`} style={{ fontSize: '0.7rem' }}>
                      {diffUpper}
                    </span>

                    <button
                      onClick={() => tracker.toggleBookmark(problem.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked ? 'var(--medium-color)' : 'var(--text-muted)' }}
                      title={isBookmarked ? 'Remove Bookmark' : 'Star Bookmark'}
                    >
                      <Star size={17} fill={isBookmarked ? 'var(--medium-color)' : 'none'} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
