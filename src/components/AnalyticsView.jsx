import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { BarChart3, TrendingUp, Layers, Award, Sparkles } from 'lucide-react';

export function AnalyticsView({ companies, topics }) {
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

  // Global Difficulty Totals
  const totalEasy = companies.reduce((acc, c) => acc + (c.difficulty.EASY || 0), 0);
  const totalMedium = companies.reduce((acc, c) => acc + (c.difficulty.MEDIUM || 0), 0);
  const totalHard = companies.reduce((acc, c) => acc + (c.difficulty.HARD || 0), 0);

  const difficultyPieData = [
    { name: 'Easy', value: totalEasy, color: 'var(--easy-color)' },
    { name: 'Medium', value: totalMedium, color: 'var(--medium-color)' },
    { name: 'Hard', value: totalHard, color: 'var(--hard-color)' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Header */}
      <div className="glass-card" style={{ padding: '2rem', background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(31, 41, 55, 0.8) 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <span className="badge badge-accent">
            <Sparkles size={13} /> Macro DSA Insights
          </span>
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ffffff' }}>
          Company DSA Analytics & Insights
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '0.25rem' }}>
          Visualizing interview question distributions, top DSA patterns, and difficulty ratios across tech companies.
        </p>

        {/* Quick Stat Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginTop: '1.5rem'
        }}>
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Tracked Companies</span>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ffffff', marginTop: '0.2rem' }}>
              470+
            </div>
          </div>

          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Unique Problems</span>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#818cf8', marginTop: '0.2rem' }}>
              3,250+
            </div>
          </div>

          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>DSA Topics Analyzed</span>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--easy-color)', marginTop: '0.2rem' }}>
              75 Topics
            </div>
          </div>
        </div>
      </div>

      {/* Grid Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem' }}>
        {/* Top 12 Most Frequency Topics Bar Chart */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={18} color="var(--accent-primary)" />
            Top 12 Most Frequency DSA Topics
          </h3>
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <BarChart data={topTopicsData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <XAxis type="number" stroke="var(--text-muted)" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="var(--text-muted)" fontSize={11} width={120} />
                <Tooltip 
                  contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: '#fff' }}
                />
                <Bar dataKey="count" fill="var(--accent-primary)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Companies Question Volume */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart3 size={18} color="var(--easy-color)" />
            Top Companies Question Volume
          </h3>
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <BarChart data={topCompaniesData} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={10} angle={-35} textAnchor="end" />
                <YAxis stroke="var(--text-muted)" fontSize={11} />
                <Tooltip 
                  contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: '#fff' }}
                />
                <Bar dataKey="total" fill="#818cf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
