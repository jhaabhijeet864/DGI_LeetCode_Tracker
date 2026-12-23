import React, { useState, useMemo, useEffect } from 'react';
import { ExternalLink, CheckCircle, Circle, Star, ArrowUpDown, Search, Filter } from 'lucide-react';

export function ProblemTable({ 
  problems, 
  solvedSet, 
  bookmarkSet, 
  onToggleSolved, 
  onToggleBookmark,
  topicsList
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('ALL');
  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL'); // 'ALL', 'UNSOLVED', 'SOLVED', 'BOOKMARKED'
  const [sortField, setSortField] = useState('frequency'); // 'frequency', 'title', 'difficulty', 'acceptanceRate'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc', 'desc'
  const [displayCount, setDisplayCount] = useState(50);

  // Reset pagination whenever company problems list or active filters change
  useEffect(() => {
    setDisplayCount(50);
  }, [problems, searchTerm, selectedDifficulty, selectedTopic, selectedStatus]);

  // Filter & Sort Logic
  const filteredProblems = useMemo(() => {
    return problems.filter(p => {
      // Search
      const matchesSearch = !searchTerm || 
        p.title.toLowerCase().includes(searchTerm.toLowerCase());

      // Difficulty
      const matchesDiff = selectedDifficulty === 'ALL' || p.difficulty === selectedDifficulty;

      // Topic
      const matchesTopic = selectedTopic === 'ALL' || (p.topics && p.topics.includes(selectedTopic));

      // Status
      let matchesStatus = true;
      if (selectedStatus === 'SOLVED') {
        matchesStatus = solvedSet.has(p.id);
      } else if (selectedStatus === 'UNSOLVED') {
        matchesStatus = !solvedSet.has(p.id);
      } else if (selectedStatus === 'BOOKMARKED') {
        matchesStatus = bookmarkSet.has(p.id);
      }

      return matchesSearch && matchesDiff && matchesTopic && matchesStatus;
    }).sort((a, b) => {
      let result = 0;
      if (sortField === 'frequency') {
        result = a.frequency - b.frequency;
      } else if (sortField === 'acceptanceRate') {
        result = a.acceptanceRate - b.acceptanceRate;
      } else if (sortField === 'title') {
        result = a.title.localeCompare(b.title);
      } else if (sortField === 'difficulty') {
        const order = { EASY: 1, MEDIUM: 2, HARD: 3 };
        result = (order[a.difficulty] || 0) - (order[b.difficulty] || 0);
      }
      return sortOrder === 'desc' ? -result : result;
    });
  }, [problems, searchTerm, selectedDifficulty, selectedTopic, selectedStatus, solvedSet, bookmarkSet, sortField, sortOrder]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const getDifficultyBadge = (difficulty) => {
    switch (difficulty) {
      case 'EASY':
        return <span className="badge badge-easy">Easy</span>;
      case 'MEDIUM':
        return <span className="badge badge-medium">Medium</span>;
      case 'HARD':
        return <span className="badge badge-hard">Hard</span>;
      default:
        return <span className="badge badge-neutral">{difficulty}</span>;
    }
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Controls Header */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1.25rem'
      }}>
        {/* Search Input */}
        <div style={{ position: 'relative', flex: '1 1 250px', maxWidth: '400px' }}>
          <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search problem title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-search"
          />
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'var(--bg-secondary)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status:</span>
            <select
              aria-label="Filter problems by status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-main)',
                fontSize: '0.8rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="ALL">All</option>
              <option value="UNSOLVED">Unsolved</option>
              <option value="SOLVED">Solved</option>
              <option value="BOOKMARKED">Bookmarked</option>
            </select>
          </div>

          {/* Difficulty Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'var(--bg-secondary)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
            <Filter size={14} color="var(--text-muted)" />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Difficulty:</span>
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-main)',
                fontSize: '0.8rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="ALL">All</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>

          {/* Topic Filter */}
          {topicsList && topicsList.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'var(--bg-secondary)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Topic:</span>
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-main)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                  maxWidth: '180px'
                }}
              >
                <option value="ALL">All Topics ({topicsList.length})</option>
                {topicsList.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          )}

          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Showing <strong>{filteredProblems.length}</strong> problems
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="glass-card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}>
              <th style={{ padding: '0.85rem 1rem', width: '50px', textAlign: 'center' }}>Status</th>
              <th 
                onClick={() => handleSort('title')}
                style={{ padding: '0.85rem 1rem', cursor: 'pointer', userSelect: 'none' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>Title</span>
                  <ArrowUpDown size={14} color={sortField === 'title' ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                </div>
              </th>
              <th 
                onClick={() => handleSort('difficulty')}
                style={{ padding: '0.85rem 1rem', width: '110px', cursor: 'pointer', userSelect: 'none' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>Difficulty</span>
                  <ArrowUpDown size={14} color={sortField === 'difficulty' ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                </div>
              </th>
              <th 
                onClick={() => handleSort('frequency')}
                style={{ padding: '0.85rem 1rem', width: '150px', cursor: 'pointer', userSelect: 'none' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>Frequency %</span>
                  <ArrowUpDown size={14} color={sortField === 'frequency' ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                </div>
              </th>
              <th style={{ padding: '0.85rem 1rem' }}>Topics</th>
              <th style={{ padding: '0.85rem 1rem', width: '80px', textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredProblems.slice(0, displayCount).map(p => {
              const isSolved = solvedSet.has(p.id);
              const isBookmarked = bookmarkSet.has(p.id);

              return (
                <tr 
                  key={p.id}
                  style={{
                    borderBottom: '1px solid var(--border-color)',
                    background: isSolved ? 'rgba(16, 185, 129, 0.04)' : 'transparent',
                    transition: 'background 0.15s ease'
                  }}
                >
                  {/* Status Checkbox */}
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                    <button
                      onClick={() => onToggleSolved(p.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: isSolved ? 'var(--easy-color)' : 'var(--text-dim)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title={isSolved ? 'Mark as Unsolved' : 'Mark as Solved'}
                    >
                      {isSolved ? <CheckCircle size={18} /> : <Circle size={18} />}
                    </button>
                  </td>

                  {/* Title & LeetCode Link */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <button
                        onClick={() => onToggleBookmark(p.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: isBookmarked ? 'var(--medium-color)' : 'var(--text-dim)',
                          padding: 0
                        }}
                        title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Question'}
                      >
                        <Star size={16} fill={isBookmarked ? 'var(--medium-color)' : 'none'} />
                      </button>

                      <a 
                        href={p.link} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{
                          color: isSolved ? 'var(--text-muted)' : 'var(--text-main)',
                          textDecoration: isSolved ? 'line-through' : 'none',
                          fontWeight: 600,
                          fontSize: '0.9rem'
                        }}
                        className="hover-underline"
                      >
                        {p.title}
                      </a>
                    </div>
                  </td>

                  {/* Difficulty */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    {getDifficultyBadge(p.difficulty)}
                  </td>

                  {/* Frequency Progress Bar */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ flex: 1, height: '6px', background: 'var(--bg-elevated)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div 
                          style={{ 
                            width: `${Math.min(100, Math.max(5, p.frequency))}%`, 
                            height: '100%', 
                            background: 'linear-gradient(90deg, #6366f1, #818cf8)' 
                          }} 
                        />
                      </div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', width: '38px', textAlign: 'right' }}>
                        {p.frequency.toFixed(0)}%
                      </span>
                    </div>
                  </td>

                  {/* Topics Pills */}
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                      {p.topics && p.topics.slice(0, 3).map((t, i) => (
                        <span key={i} className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>
                          {t}
                        </span>
                      ))}
                      {p.topics && p.topics.length > 3 && (
                        <span className="badge badge-neutral" style={{ fontSize: '0.65rem', opacity: 0.6 }}>
                          +{p.topics.length - 3}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* LeetCode External Link */}
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                    <a
                      href={p.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                      title="Solve on LeetCode"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </td>
                </tr>
              );
            })}

            {filteredProblems.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No problems match your current search and filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Load More Pagination */}
        {filteredProblems.length > displayCount && (
          <div style={{ padding: '1rem', textAlign: 'center', borderTop: '1px solid var(--border-color)' }}>
            <button
              onClick={() => setDisplayCount(prev => prev + 50)}
              className="btn btn-secondary"
              style={{ padding: '0.5rem 1.5rem' }}
            >
              Show More Problems ({filteredProblems.length - displayCount} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
