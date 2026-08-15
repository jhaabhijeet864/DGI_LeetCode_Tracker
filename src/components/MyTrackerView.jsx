import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, Star, Download, Upload, Trash2, Search, ExternalLink, 
  Filter, Layers, Award, Code 
} from 'lucide-react';

export function MyTrackerView({ tracker, problemsMap, companies }) {
  const { solved, bookmarks, solvedCount, bookmarkCount, exportData, importData, clearAllData, toggleSolved, toggleBookmark } = tracker;
  const [activeSubTab, setActiveSubTab] = useState('solved'); // 'solved', 'bookmarks'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('ALL');
  const [importStatus, setImportStatus] = useState(null);

  // Build a fast lookup map for problem metadata across all companies
  const problemMetaMap = useMemo(() => {
    const map = {};
    if (!problemsMap) return map;

    Object.entries(problemsMap).forEach(([companyId, periods]) => {
      if (periods && periods.all) {
        periods.all.forEach(p => {
          if (!map[p.id]) {
            map[p.id] = { ...p, companyId };
          }
        });
      }
    });

    return map;
  }, [problemsMap]);

  // Map solved IDs to actual problem objects
  const solvedProblemsList = useMemo(() => {
    return Array.from(solved).map(id => {
      const meta = problemMetaMap[id];
      if (meta) return meta;
      // Fallback if metadata not found in 'all' list
      const titleFormatted = id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
      return {
        id,
        title: titleFormatted,
        difficulty: 'MEDIUM',
        link: `https://leetcode.com/problems/${id}/`,
        topics: []
      };
    });
  }, [solved, problemMetaMap]);

  // Map bookmarked IDs to actual problem objects
  const bookmarkedProblemsList = useMemo(() => {
    return Array.from(bookmarks).map(id => {
      const meta = problemMetaMap[id];
      if (meta) return meta;
      const titleFormatted = id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
      return {
        id,
        title: titleFormatted,
        difficulty: 'MEDIUM',
        link: `https://leetcode.com/problems/${id}/`,
        topics: []
      };
    });
  }, [bookmarks, problemMetaMap]);

  // Difficulty counts for solved problems
  const solvedStats = useMemo(() => {
    let easy = 0, medium = 0, hard = 0;
    solvedProblemsList.forEach(p => {
      if (p.difficulty === 'EASY') easy++;
      else if (p.difficulty === 'MEDIUM') medium++;
      else if (p.difficulty === 'HARD') hard++;
    });
    return { easy, medium, hard };
  }, [solvedProblemsList]);

  // Active list filtered
  const activeList = activeSubTab === 'solved' ? solvedProblemsList : bookmarkedProblemsList;

  const filteredList = useMemo(() => {
    return activeList.filter(p => {
      const matchesSearch = !searchTerm || p.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDiff = selectedDifficulty === 'ALL' || p.difficulty === selectedDifficulty;
      return matchesSearch && matchesDiff;
    });
  }, [activeList, searchTerm, selectedDifficulty]);

  const handleFileImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const success = importData(event.target.result);
      if (success) {
        setImportStatus('Progress backup restored successfully.');
        setTimeout(() => setImportStatus(null), 3000);
      } else {
        setImportStatus('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Hero Header */}
      <div className="glass-card" style={{ padding: '2rem 1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1.25rem' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.4rem', letterSpacing: '-0.02em' }}>
              Personal Study Tracker
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
              Log solved questions, bookmark target problems, and track your interview readiness.
            </p>
          </div>

          {/* Backup Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button onClick={exportData} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
              <Download size={14} /> Export Backup
            </button>

            <label className="btn btn-secondary" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
              <Upload size={14} /> Import Backup
              <input type="file" accept=".json" onChange={handleFileImport} style={{ display: 'none' }} />
            </label>

            {(solvedCount > 0 || bookmarkCount > 0) && (
              <button 
                onClick={() => {
                  if (window.confirm('Reset all solved and bookmarked problems? This cannot be undone.')) {
                    clearAllData();
                  }
                }} 
                className="btn btn-secondary" 
                style={{ fontSize: '0.8rem', color: 'var(--hard-color)', borderColor: 'var(--hard-border)' }}
              >
                <Trash2 size={14} /> Reset
              </button>
            )}
          </div>
        </div>

        {importStatus && (
          <div style={{ marginTop: '1rem', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', background: 'var(--easy-bg)', color: 'var(--easy-color)', fontSize: '0.85rem' }}>
            {importStatus}
          </div>
        )}

        {/* Breakdown Stats Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1.1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Solved</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--easy-color)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={22} />
              {solvedCount}
            </div>
          </div>

          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1.1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--easy-color)' }}>Easy Solved</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--easy-color)', marginTop: '0.2rem' }}>
              {solvedStats.easy}
            </div>
          </div>

          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1.1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--medium-color)' }}>Medium Solved</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--medium-color)', marginTop: '0.2rem' }}>
              {solvedStats.medium}
            </div>
          </div>

          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1.1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--hard-color)' }}>Hard Solved</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--hard-color)', marginTop: '0.2rem' }}>
              {solvedStats.hard}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Subtabs & Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => { setActiveSubTab('solved'); setSearchTerm(''); }}
            className={`btn ${activeSubTab === 'solved' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <CheckCircle2 size={16} />
            Solved Questions ({solvedCount})
          </button>

          <button
            onClick={() => { setActiveSubTab('bookmarks'); setSearchTerm(''); }}
            className={`btn ${activeSubTab === 'bookmarks' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Star size={16} />
            Bookmarked ({bookmarkCount})
          </button>
        </div>

        {/* Search & Difficulty Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '240px' }}>
            <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-search"
              style={{ paddingLeft: '2.4rem', paddingAbove: '0.5rem', paddingBottom: '0.5rem', fontSize: '0.85rem' }}
            />
          </div>

          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              fontSize: '0.85rem',
              fontWeight: 600,
              padding: '0.5rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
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

      {/* Tracker Problems List Table */}
      <div className="glass-card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}>
              <th style={{ padding: '0.85rem 1rem', width: '50px', textAlign: 'center' }}>Status</th>
              <th style={{ padding: '0.85rem 1rem' }}>Problem Title</th>
              <th style={{ padding: '0.85rem 1rem', width: '120px' }}>Difficulty</th>
              <th style={{ padding: '0.85rem 1rem' }}>Topics</th>
              <th style={{ padding: '0.85rem 1rem', width: '100px', textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredList.map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                  <button
                    onClick={() => toggleSolved(p.id)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: solved.has(p.id) ? 'var(--easy-color)' : 'var(--text-dim)' }}
                    title={solved.has(p.id) ? 'Mark as Unsolved' : 'Mark as Solved'}
                  >
                    <CheckCircle2 size={18} />
                  </button>
                </td>

                <td style={{ padding: '0.85rem 1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      onClick={() => toggleBookmark(p.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: bookmarks.has(p.id) ? 'var(--medium-color)' : 'var(--text-dim)', padding: 0 }}
                      title="Bookmark Question"
                    >
                      <Star size={16} fill={bookmarks.has(p.id) ? 'var(--medium-color)' : 'none'} />
                    </button>
                    <a
                      href={p.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--text-main)', fontWeight: 600, textDecoration: 'none' }}
                      className="hover-underline"
                    >
                      {p.title}
                    </a>
                  </div>
                </td>

                <td style={{ padding: '0.85rem 1rem' }}>
                  {getDifficultyBadge(p.difficulty)}
                </td>

                <td style={{ padding: '0.85rem 1rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                    {p.topics && p.topics.length > 0 ? (
                      p.topics.slice(0, 3).map((t, i) => (
                        <span key={i} className="badge badge-neutral" style={{ fontSize: '0.65rem' }}>
                          {t}
                        </span>
                      ))
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>General DSA</span>
                    )}
                  </div>
                </td>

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
            ))}

            {filteredList.length === 0 && (
              <tr>
                <td colSpan={5} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  {activeSubTab === 'solved'
                    ? 'No solved questions found matching your filter.'
                    : 'No bookmarked questions found matching your filter.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
