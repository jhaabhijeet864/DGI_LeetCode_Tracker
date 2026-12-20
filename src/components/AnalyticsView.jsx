import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart3, TrendingUp, Layers, Code, Hash } from 'lucide-react';
import { ActivityHeatmap } from './ActivityHeatmap';
import { CompanyComparator } from './CompanyComparator';
import { TopicHeatmapMatrix } from './TopicHeatmapMatrix';
import { SectorDifficultyMatrix } from './SectorDifficultyMatrix';

export function AnalyticsView({ companies, topics, solvedCount = 0, activityHistory = null }) {
  // Top 10 Companies by question count
  const topCompaniesData = companies.slice(0, 10).map(c => ({
    name: c.name,
    total: c.totalProblems,
    easy: c.difficulty.EASY || 0,
    medium: c.difficulty.MEDIUM || 0,
    hard: c.difficulty.HARD || 0
  }));

  // Top 12 Global DSA Topics
  const topTopicsData = (topics || []).slice(0, 12).map(t => ({
    name: t.topic,
    count: t.count
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* 1. Top Hero Header: Interview Intelligence & Analytics */}
      <div className="glass-card" style={{ padding: '2rem 1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.4rem', letterSpacing: '-0.02em' }}>
          Interview Intelligence & Analytics
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Actionable breakdown of company question volumes, industry difficulty expectations, and DSA topic patterns.
        </p>

        {/* Quick Stat Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginTop: '1.5rem'
        }}>
          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1.1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Layers size={14} /> Companies Tracked
            </span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
              470+
            </div>
          </div>

          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1.1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Code size={14} /> Unique Problems
            </span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
              3,250+
            </div>
          </div>

          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '1.1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Hash size={14} /> DSA Topics
            </span>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.3rem' }}>
              75 Topics
            </div>
          </div>
        </div>
      </div>

      {/* 2. LeetCode / GitHub Year-Long Orange Activity Heatmap */}
      <ActivityHeatmap solvedCount={solvedCount} activityHistory={activityHistory} />

      {/* 3. Head-to-Head Company Comparator */}
      <CompanyComparator companies={companies} />

      {/* 4. Industry Sector Difficulty Ratios */}
      <SectorDifficultyMatrix companies={companies} />

      {/* 5. Interactive Topic Heatmap Matrix */}
      <TopicHeatmapMatrix topics={topics} companies={companies} />

      {/* 6. Recharts Analytics Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.25rem' }}>
        {/* Top 12 Most Frequency Topics Bar Chart */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={18} color="var(--text-muted)" />
            Top 12 Frequent DSA Topics
          </h3>
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <BarChart data={topTopicsData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <XAxis type="number" stroke="var(--text-muted)" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="var(--text-muted)" fontSize={11} width={120} />
                <Tooltip 
                  contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-main)' }}
                />
                <Bar dataKey="count" fill="var(--accent-btn-bg)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Companies Question Volume */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart3 size={18} color="var(--text-muted)" />
            Top Companies Question Volume
          </h3>
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <BarChart data={topCompaniesData} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={10} angle={-35} textAnchor="end" />
                <YAxis stroke="var(--text-muted)" fontSize={11} />
                <Tooltip 
                  contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-main)' }}
                />
                <Bar dataKey="total" fill="var(--accent-btn-bg)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
