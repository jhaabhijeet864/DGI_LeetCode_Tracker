import React, { useState } from 'react';
import { BookmarkCheck, Star, Download, Upload, Trash2, CheckCircle2, Award, ExternalLink } from 'lucide-react';

export function MyTrackerView({ tracker, problemsMap, companies }) {
  const { solved, bookmarks, solvedCount, bookmarkCount, exportData, importData, clearAllData, toggleSolved, toggleBookmark } = tracker;
  const [activeSubTab, setActiveSubTab] = useState('solved'); // 'solved', 'bookmarks'
  const [importText, setImportText] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [importStatus, setImportStatus] = useState(null);

  const handleFileImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const success = importData(event.target.result);
      if (success) {
        setImportStatus('Progress imported successfully!');
        setTimeout(() => setImportStatus(null), 3000);
      } else {
        setImportStatus('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Banner */}
      <div className="glass-card" style={{ padding: '2rem', background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(31, 41, 55, 0.8) 100%)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <span className="badge badge-accent">
                <BookmarkCheck size={13} /> Local Browser Tracker
              </span>
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ffffff' }}>
              My Personal Study Companion
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Track your solved DSA problems, bookmarked questions, and export your progress anytime.
            </p>
          </div>

          {/* Export / Import / Clear Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button onClick={exportData} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
              <Download size={14} /> Export Backup
            </button>

            <label className="btn btn-secondary" style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
              <Upload size={14} /> Import Backup
              <input type="file" accept=".json" onChange={handleFileImport} style={{ display: 'none' }} />
            </label>

            <button 
              onClick={() => {
                if (window.confirm('Are you sure you want to reset all your solved and bookmarked problems? This cannot be undone.')) {
                  clearAllData();
                }
              }} 
              className="btn btn-secondary" 
              style={{ fontSize: '0.8rem', color: 'var(--hard-color)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
            >
              <Trash2 size={14} /> Reset
            </button>
          </div>
        </div>

        {importStatus && (
          <div style={{ marginTop: '1rem', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', background: 'var(--easy-bg)', color: 'var(--easy-color)', fontSize: '0.85rem' }}>
            {importStatus}
          </div>
        )}

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Questions Solved</span>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--easy-color)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={20} />
              {solvedCount}
            </div>
          </div>

          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Bookmarked Questions</span>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--medium-color)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Star size={20} />
              {bookmarkCount}
            </div>
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button
          onClick={() => setActiveSubTab('solved')}
          className={`btn ${activeSubTab === 'solved' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <CheckCircle2 size={16} />
          Solved Questions ({solvedCount})
        </button>

        <button
          onClick={() => setActiveSubTab('bookmarks')}
          className={`btn ${activeSubTab === 'bookmarks' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <Star size={16} />
          Bookmarked ({bookmarkCount})
        </button>
      </div>

      {/* List Container */}
      <div className="glass-card" style={{ padding: '1.5rem' }}>
        {activeSubTab === 'solved' && (
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', marginBottom: '1rem' }}>
              Your Solved Problem Log
            </h3>
            {solvedCount === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                You haven't marked any questions as solved yet. Browse companies and click the checkmark icon to log your progress!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {Array.from(solved).map(id => (
                  <div key={id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle2 size={16} color="var(--easy-color)" />
                      <span style={{ fontWeight: 600, color: '#ffffff', fontSize: '0.9rem' }}>{id.replace(/-/g, ' ')}</span>
                    </div>
                    <button onClick={() => toggleSolved(id)} className="btn btn-secondary" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeSubTab === 'bookmarks' && (
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', marginBottom: '1rem' }}>
              Your Saved & Bookmarked Questions
            </h3>
            {bookmarkCount === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No questions bookmarked yet. Click the star icon on any problem to save it for revision.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {Array.from(bookmarks).map(id => (
                  <div key={id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 1rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Star size={16} color="var(--medium-color)" fill="var(--medium-color)" />
                      <span style={{ fontWeight: 600, color: '#ffffff', fontSize: '0.9rem' }}>{id.replace(/-/g, ' ')}</span>
                    </div>
                    <button onClick={() => toggleBookmark(id)} className="btn btn-secondary" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
