import React, { useState } from 'react';
import { Hash, Code, Sparkles, ChevronRight } from 'lucide-react';

export function TopicHeatmapMatrix({ topics, companies }) {
  const [selectedTopic, setSelectedTopic] = useState(null);

  // Group topics by category
  const topicCategories = {
    'Core Data Structures': ['Array', 'Hash Table', 'String', 'Linked List', 'Stack', 'Queue', 'Matrix'],
    'Trees & Graphs': ['Binary Tree', 'Tree', 'Depth-First Search', 'Breadth-First Search', 'Graph', 'Binary Search Tree', 'Trie', 'Union Find'],
    'Algorithms & Techniques': ['Dynamic Programming', 'Two Pointers', 'Binary Search', 'Sliding Window', 'Sorting', 'Greedy', 'Recursion', 'Backtracking'],
    'Math & Advanced': ['Math', 'Bit Manipulation', 'Monotonic Stack', 'Prefix Sum', 'Heap (Priority Queue)', 'Divide and Conquer']
  };

  // Find top 4 companies for selected topic
  const topCompaniesForTopic = (topicName) => {
    if (!topicName) return [];
    return companies
      .filter(c => c.topTopics && c.topTopics.includes(topicName))
      .slice(0, 4);
  };

  return (
    <div className="glass-card" style={{ padding: '1.5rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Hash size={18} color="var(--text-muted)" />
          DSA Topic Mastery Matrix
        </h3>
        <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          Select any topic to see which companies ask it most in technical interviews.
        </p>
      </div>

      {/* Categories Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
        {Object.entries(topicCategories).map(([catName, topicList]) => (
          <div key={catName} style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem'
          }}>
            <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {catName}
            </h4>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {topicList.map(tName => {
                const topicObj = (topics || []).find(t => t.topic.toLowerCase() === tName.toLowerCase());
                const count = topicObj ? topicObj.count : 0;
                const isSelected = selectedTopic === tName;

                return (
                  <button
                    key={tName}
                    onClick={() => setSelectedTopic(isSelected ? null : tName)}
                    className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                    style={{
                      padding: '0.3rem 0.65rem',
                      fontSize: '0.75rem',
                      borderRadius: 'var(--radius-sm)'
                    }}
                  >
                    <span>{tName}</span>
                    {count > 0 && (
                      <span style={{
                        fontSize: '0.65rem',
                        opacity: 0.7,
                        background: 'var(--bg-card)',
                        padding: '0.05rem 0.3rem',
                        borderRadius: '4px'
                      }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Active Topic Companies Detail Box */}
      {selectedTopic && (
        <div style={{
          marginTop: '1.25rem',
          padding: '1.1rem',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-highlight)',
          borderRadius: 'var(--radius-md)',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Code size={16} />
              Companies Testing <strong>"{selectedTopic}"</strong>
            </h4>
            <button onClick={() => setSelectedTopic(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.75rem' }}>
              Close
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
            {topCompaniesForTopic(selectedTopic).map(comp => (
              <div key={comp.id} style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.65rem 0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem'
              }}>
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  background: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0
                }}>
                  {comp.logoUrl ? (
                    <img src={comp.logoUrl} alt={comp.name} style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
                  ) : (
                    <span style={{ fontWeight: 800, fontSize: '0.8rem', color: '#1c1917' }}>{comp.name.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-main)', display: 'block' }}>{comp.name}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{comp.totalProblems} Questions</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
