import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Bookmark, Search, Download, Trash2, ExternalLink,
  CheckCircle2, Circle, ShieldCheck, MoreVertical, X,
  ChevronLeft, ChevronRight, Layers
} from 'lucide-react';
import { CompanyReadinessCards } from './CompanyReadinessCards';
import { useAuth } from '../context/AuthContext';

const PAGE_SIZE = 25;

export function MyTrackerView({ tracker, problemsMap, isLoadingProblems = false, companies = [] }) {
  const { isSupabaseConfigured } = useAuth();
  const [filterMode, setFilterMode] = useState('solved'); // 'solved' | 'bookmarks' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [isOverflowOpen, setIsOverflowOpen] = useState(false);
  const [confirmClearData, setConfirmClearData] = useState(false);

  const overflowRef = useRef(null);
  const explorerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (overflowRef.current && !overflowRef.current.contains(e.target)) {
        setIsOverflowOpen(false);
        setConfirmClearData(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const companyNameLookup = useMemo(() => {
    const map = new Map();
    if (Array.isArray(companies)) {
      companies.forEach(c => {
        if (c.id) map.set(c.id, c.name);
      });
    }
    return map;
  }, [companies]);

  // Flatten all problems and track full company membership per problem ID
  const { allProblemsMap, problemCompaniesMap } = useMemo(() => {
    const map = new Map();
    const membershipMap = new Map();
    if (!problemsMap) return { allProblemsMap: map, problemCompaniesMap: membershipMap };

    Object.entries(problemsMap).forEach(([companyId, periodsObj]) => {
      const companyDisplayName = companyNameLookup.get(companyId) || companyId.charAt(0).toUpperCase() + companyId.slice(1);
      if (periodsObj && typeof periodsObj === 'object') {
        Object.values(periodsObj).forEach(problemArray => {
          if (Array.isArray(problemArray)) {
            problemArray.forEach(p => {
              if (p && p.id) {
                if (!membershipMap.has(p.id)) {
                  membershipMap.set(p.id, new Set());
                }
                membershipMap.get(p.id).add(companyId);

                if (!map.has(p.id)) {
                  map.set(p.id, {
                    ...p,
                    companyId,
                    companyName: companyDisplayName,
                    url: p.link || `https://leetcode.com/problems/${p.id}/`
                  });
                }
              }
            });
          }
        });
      }
    });

    return { allProblemsMap: map, problemCompaniesMap: membershipMap };
  }, [problemsMap, companyNameLookup]);

  const hydrateIds = (idSet) => {
    return Array.from(idSet).map(id => {
      const metadata = allProblemsMap.get(id);
      return metadata || {
        id,
        title: id ? id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : `LeetCode Problem #${id}`,
        difficulty: 'MEDIUM',
        companyName: '',
        url: `https://leetcode.com/problems/${id}/`
      };
    });
  };

  const solvedList = useMemo(() => hydrateIds(tracker.solved), [tracker.solved, allProblemsMap]);
  const bookmarkList = useMemo(() => hydrateIds(tracker.bookmarks), [tracker.bookmarks, allProblemsMap]);
  const catalogList = useMemo(() => Array.from(allProblemsMap.values()), [allProblemsMap]);

  // Global solved difficulty counts for the Summary Strip
  const solvedDifficultyCounts = useMemo(() => {
    let easy = 0, medium = 0, hard = 0;
    solvedList.forEach(p => {
      const diff = (p.difficulty || '').toUpperCase();
      if (diff === 'EASY') easy++;
      else if (diff === 'HARD') hard++;
      else medium++;
    });
    return { easy, medium, hard };
  }, [solvedList]);

  const currentDisplayList = useMemo(() => {
    if (filterMode === 'solved') return solvedList;
    if (filterMode === 'bookmarks') return bookmarkList;
    return catalogList;
  }, [filterMode, solvedList, bookmarkList, catalogList]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentDisplayList.filter(p => {
      if (selectedCompanyId) {
        const belongsToCompany = problemCompaniesMap.get(p.id)?.has(selectedCompanyId);
        if (!belongsToCompany) return false;
      }
      if (selectedDifficulty !== 'ALL' && (p.difficulty || '').toUpperCase() !== selectedDifficulty) {
        return false;
      }
      if (q) {
        const titleMatch = (p.title || '').toLowerCase().includes(q);
        const idMatch = (p.id || '').toString().toLowerCase().includes(q);
        if (!titleMatch && !idMatch) return false;
      }
      return true;
    });
  }, [currentDisplayList, searchQuery, selectedCompanyId, selectedDifficulty, problemCompaniesMap]);

  // Reset pagination when filters or mode change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterMode, searchQuery, selectedCompanyId, selectedDifficulty]);

  const totalPages = Math.max(1, Math.ceil(filteredProblems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProblems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProblems.slice(start, start + PAGE_SIZE);
  }, [filteredProblems, safePage]);

  const handleSelectCompanyFromProgress = (companyId) => {
    setSelectedCompanyId(companyId);
    if (companyId && filterMode === 'solved' && explorerRef.current) {
      explorerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCompanyId('');
    setSelectedDifficulty('ALL');
  };

  const hasActiveFilters = Boolean(searchQuery.trim() || selectedCompanyId || selectedDifficulty !== 'ALL');

  const diffTotal = solvedDifficultyCounts.easy + solvedDifficultyCounts.medium + solvedDifficultyCounts.hard;
  const easyPct = diffTotal > 0 ? (solvedDifficultyCounts.easy / diffTotal) * 100 : 0;
  const medPct = diffTotal > 0 ? (solvedDifficultyCounts.medium / diffTotal) * 100 : 0;
  const hardPct = diffTotal > 0 ? (solvedDifficultyCounts.hard / diffTotal) * 100 : 0;

  return (
    <div className="tracker-workbench-shell animate-fade-in">
      {/* 1. COMPACT HEADER */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
            Problem Tracker
          </h1>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            fontSize: '0.7rem',
            fontWeight: 600,
            color: isSupabaseConfigured ? 'var(--easy-color)' : 'var(--text-muted)',
            background: isSupabaseConfigured ? 'var(--easy-bg)' : 'var(--bg-secondary)',
            border: `1px solid ${isSupabaseConfigured ? 'var(--easy-border)' : 'var(--border-color)'}`
          }}>
            <ShieldCheck size={12} />
            {isSupabaseConfigured ? 'Cloud Synced' : 'Local Storage'}
          </span>
        </div>

        {/* Overflow Menu for Backup & Destructive Actions */}
        <div ref={overflowRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setIsOverflowOpen(prev => !prev)}
            className="btn btn-secondary"
            style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
            aria-label="More tracker actions"
            aria-expanded={isOverflowOpen}
          >
            <MoreVertical size={15} />
            <span>Actions</span>
          </button>

          {isOverflowOpen && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 0.4rem)',
              minWidth: '220px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
              padding: '0.4rem',
              zIndex: 40,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem'
            }}>
              <button
                type="button"
                onClick={() => {
                  tracker.exportData();
                  setIsOverflowOpen(false);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '0.55rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-main)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Download size={14} color="var(--text-muted)" />
                Export JSON Backup
              </button>

              <div style={{ height: '1px', background: 'var(--border-color)', margin: '0.15rem 0' }} />

              <button
                type="button"
                onClick={() => {
                  if (!confirmClearData) {
                    setConfirmClearData(true);
                    return;
                  }
                  tracker.clearAllData();
                  setConfirmClearData(false);
                  setIsOverflowOpen(false);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '0.55rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: confirmClearData ? 'var(--hard-bg)' : 'transparent',
                  border: 'none',
                  color: 'var(--hard-color)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Trash2 size={14} />
                {confirmClearData ? 'Confirm Clear All Data' : 'Clear Saved Data'}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* 2. COMPACT PROGRESS SUMMARY STRIP */}
      <section className="tracker-summary-strip">
        <div className="glass-card" style={{ padding: '0.95rem 1.2rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 600 }}>Solved</div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.2rem' }}>
            <span style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)' }}>
              {tracker.solvedCount}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Questions completed</span>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '0.95rem 1.2rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 600 }}>Bookmarks</div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.2rem' }}>
            <span style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)' }}>
              {tracker.bookmarkCount}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Saved for later</span>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '0.95rem 1.2rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            <span>Difficulty Mix</span>
            <span>Easy / Med / Hard</span>
          </div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ color: 'var(--easy-color)' }}>{solvedDifficultyCounts.easy}</span>
            <span style={{ color: 'var(--text-dim)', fontWeight: 500 }}>/</span>
            <span style={{ color: '#e2a336' }}>{solvedDifficultyCounts.medium}</span>
            <span style={{ color: 'var(--text-dim)', fontWeight: 500 }}>/</span>
            <span style={{ color: 'var(--hard-color)' }}>{solvedDifficultyCounts.hard}</span>
          </div>
          <div style={{ height: '5px', borderRadius: '999px', background: 'var(--bg-secondary)', overflow: 'hidden', display: 'flex', marginTop: '0.5rem' }}>
            {easyPct > 0 && <div style={{ width: `${easyPct}%`, background: '#22c55e' }} />}
            {medPct > 0 && <div style={{ width: `${medPct}%`, background: 'rgba(217, 155, 38, 0.8)' }} />}
            {hardPct > 0 && <div style={{ width: `${hardPct}%`, background: '#ef4444' }} />}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE COMPANY PROGRESS */}
      <CompanyReadinessCards
        companies={companies}
        solvedSet={tracker.solved}
        problemsMap={problemsMap}
        selectedCompanyId={selectedCompanyId}
        onSelectCompany={handleSelectCompanyFromProgress}
      />

      {/* 4. PRIMARY WORKSPACE: PROBLEM EXPLORER */}
      <section ref={explorerRef} className="glass-card" style={{ padding: '1.35rem 1.5rem', borderRadius: 'var(--radius-lg)' }}>
        {/* Toolbar: Mode Switcher + Search + Company + Difficulty */}
        <div className="tracker-explorer-toolbar" style={{ marginBottom: '1rem' }}>
          <div style={{
            display: 'flex',
            gap: '0.25rem',
            background: 'var(--bg-secondary)',
            padding: '0.25rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-color)'
          }}>
            <button
              type="button"
              onClick={() => setFilterMode('solved')}
              className={`btn ${filterMode === 'solved' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
            >
              <CheckCircle2 size={14} />
              Solved ({tracker.solvedCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('bookmarks')}
              className={`btn ${filterMode === 'bookmarks' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
            >
              <Bookmark size={14} />
              Bookmarks ({tracker.bookmarkCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`btn ${filterMode === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
            >
              <Layers size={14} />
              All ({allProblemsMap.size})
            </button>
          </div>

          <div className="tracker-filter-controls">
            <div style={{ position: 'relative', minWidth: '200px', flex: '1 1 240px', maxWidth: '340px' }}>
              <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search problem title or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-search"
                style={{ paddingLeft: '2.3rem', fontSize: '0.8rem' }}
              />
            </div>

            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              aria-label="Filter by company"
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.8rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer',
                maxWidth: '185px'
              }}
            >
              <option value="">All Companies</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              aria-label="Filter by difficulty"
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.8rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="ALL">All Difficulties</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>
        </div>

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.9rem' }}>
            {selectedCompanyId && (
              <button
                type="button"
                onClick={() => setSelectedCompanyId('')}
                className="badge badge-neutral"
                style={{ cursor: 'pointer', fontSize: '0.725rem', gap: '0.35rem', borderColor: 'rgba(249, 115, 22, 0.45)' }}
              >
                <span>Company: {companyNameLookup.get(selectedCompanyId) || selectedCompanyId}</span>
                <X size={12} />
              </button>
            )}
            {selectedDifficulty !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedDifficulty('ALL')}
                className="badge badge-neutral"
                style={{ cursor: 'pointer', fontSize: '0.725rem', gap: '0.35rem' }}
              >
                <span>Difficulty: {selectedDifficulty}</span>
                <X size={12} />
              </button>
            )}
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="badge badge-neutral"
                style={{ cursor: 'pointer', fontSize: '0.725rem', gap: '0.35rem' }}
              >
                <span>Search: "{searchQuery.trim()}"</span>
                <X size={12} />
              </button>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              style={{
                background: 'none',
                border: 'none',
                color: '#f97316',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                padding: '0.15rem 0.4rem'
              }}
            >
              Clear all
            </button>
          </div>
        )}

        {/* Problem List Rows */}
        {isLoadingProblems && allProblemsMap.size === 0 ? (
          <div style={{ padding: '2.5rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Loading problem metadata...
          </div>
        ) : paginatedProblems.length === 0 ? (
          <div style={{ padding: '2.75rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Bookmark size={30} style={{ margin: '0 auto 0.65rem', opacity: 0.4 }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.3rem' }}>
              {hasActiveFilters
                ? 'No matching problems found'
                : (filterMode === 'solved' ? 'No Solved Problems Yet' : 'No Bookmarked Problems Yet')}
            </h3>
            <p style={{ fontSize: '0.825rem', margin: 0 }}>
              {hasActiveFilters
                ? 'Try clearing filters or switching to the All tab to discover more questions.'
                : (filterMode === 'solved'
                  ? 'Explore company question lists or switch to All to mark problems solved.'
                  : 'Bookmark questions while practicing to save them for quick revision.')}
            </p>
            {filterMode !== 'all' && hasActiveFilters && (
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="btn btn-secondary"
                style={{ marginTop: '0.85rem', padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
              >
                Show Matching in All Problems
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {paginatedProblems.map(problem => {
              const isSolved = tracker.isSolved(problem.id);
              const isBookmarked = tracker.isBookmarked(problem.id);
              const diffUpper = (problem.difficulty || 'MEDIUM').toUpperCase();
              const diffColor = diffUpper === 'EASY'
                ? 'var(--easy-color)'
                : (diffUpper === 'HARD' ? 'var(--hard-color)' : '#d99b26');
              const diffBg = diffUpper === 'EASY'
                ? 'rgba(34, 197, 94, 0.1)'
                : (diffUpper === 'HARD' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(217, 155, 38, 0.1)');
              const displayedCompany = selectedCompanyId
                ? (companyNameLookup.get(selectedCompanyId) || problem.companyName)
                : problem.companyName;

              return (
                <div key={problem.id} className="tracker-problem-row">
                  {/* Left: Independent Solved Toggle + Title + Company */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flex: 1, minWidth: 0 }}>
                    <button
                      type="button"
                      onClick={() => tracker.toggleSolved(problem.id)}
                      aria-label={isSolved ? `Mark ${problem.title} unsolved` : `Mark ${problem.title} solved`}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0.2rem',
                        color: isSolved ? 'var(--easy-color)' : 'var(--text-muted)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        flexShrink: 0
                      }}
                    >
                      {isSolved ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    </button>

                    <div style={{ minWidth: 0 }}>
                      <a
                        href={problem.url || `https://leetcode.com/problems/${problem.id}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="profile-nav-link"
                        style={{
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          color: 'var(--text-main)',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem'
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{problem.title}</span>
                        <ExternalLink size={12} color="var(--text-muted)" />
                      </a>
                      {displayedCompany && (
                        <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.1rem' }}>
                          {displayedCompany}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Muted Difficulty Badge + Independent Bookmark Toggle */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '999px',
                      fontSize: '0.675rem',
                      fontWeight: 700,
                      color: diffColor,
                      background: diffBg,
                      border: '1px solid var(--border-color)'
                    }}>
                      {diffUpper}
                    </span>

                    <button
                      type="button"
                      onClick={() => tracker.toggleBookmark(problem.id)}
                      aria-label={isBookmarked ? `Remove bookmark for ${problem.title}` : `Bookmark ${problem.title}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0.25rem',
                        color: isBookmarked ? '#f97316' : 'var(--text-muted)',
                        display: 'inline-flex',
                        alignItems: 'center'
                      }}
                      title={isBookmarked ? 'Remove Bookmark' : 'Bookmark for Revision'}
                    >
                      <Bookmark size={16} fill={isBookmarked ? '#f97316' : 'none'} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {filteredProblems.length > PAGE_SIZE && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginTop: '1.1rem',
            paddingTop: '0.9rem',
            borderTop: '1px solid var(--border-color)',
            fontSize: '0.8rem',
            color: 'var(--text-muted)'
          }}>
            <span>
              Showing {((safePage - 1) * PAGE_SIZE) + 1}–{Math.min(safePage * PAGE_SIZE, filteredProblems.length)} of {filteredProblems.length}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.7rem', fontSize: '0.775rem' }}
              >
                <ChevronLeft size={14} />
                Prev
              </button>
              <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.7rem', fontSize: '0.775rem' }}
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
