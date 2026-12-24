import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, BarChart3, GraduationCap, Shield, Database, ArrowRight, Code2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AboutView() {
  const navigate = useNavigate();
  const { isAuthenticated, role, openAuthModal } = useAuth();

  const portalTarget = !isAuthenticated
    ? '/portal/student'
    : role === 'student'
      ? '/portal/student'
      : (role === 'faculty' || role === 'professor')
        ? '/portal/faculty'
        : '/portal/hod';

  return (
    <div className="about-page-shell animate-fade-in">
      {/* Intro Section */}
      <section className="glass-card" style={{ padding: '2rem 1.75rem' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#f97316', marginBottom: '0.5rem' }}>
          Dronacharya Group of Institutions • Dept. of AI &amp; ML
        </div>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', marginBottom: '0.6rem' }}>
          About DGI LeetCode Tracker
        </h1>
        <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)', lineHeight: 1.65, maxWidth: '820px' }}>
          DGI LeetCode Tracker is a focused technical interview preparation and institutional cohort progress workspace built for students, faculty mentors, and academic leadership in the Department of Artificial Intelligence &amp; Machine Learning (Batch 2028). It replaces repetitive manual Google Form reporting with verified company-wise DSA tracking and live LeetCode &amp; GitHub synchronization.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.35rem' }}>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn btn-primary"
            style={{ padding: '0.5rem 1rem', fontSize: '0.825rem' }}
          >
            <Building2 size={15} />
            <span>Explore Companies</span>
          </button>
          <button
            type="button"
            onClick={() => (isAuthenticated ? navigate('/analytics') : openAuthModal('login'))}
            className="btn btn-secondary"
            style={{ padding: '0.5rem 1rem', fontSize: '0.825rem' }}
          >
            <BarChart3 size={15} />
            <span>Open Analytics &amp; Tracking</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(portalTarget)}
            className="btn btn-secondary"
            style={{ padding: '0.5rem 1rem', fontSize: '0.825rem' }}
          >
            <GraduationCap size={15} color="#f97316" />
            <span>Academic Portal</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* Core Platform Pillars */}
      <section className="about-grid-3">
        <div className="glass-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.5rem' }}>
            <Database size={17} color="#f97316" />
            <span>470+ Company Datasets</span>
          </div>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Curated frequency and time-window problem datasets (Past 30 Days, 3 Months, 6 Months, All Time) across 3,250+ unique DSA problems and 75 core topics.
          </p>
        </div>

        <div className="glass-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.5rem' }}>
            <RefreshCw size={17} color="var(--easy-color)" />
            <span>Live Platform Sync</span>
          </div>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Student profiles synchronize official LeetCode submission calendars, streaks, solved counts, and GitHub contribution activity directly via Vercel serverless proxies.
          </p>
        </div>

        <div className="glass-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.5rem' }}>
            <Shield size={17} color="#60a5fa" />
            <span>Role-Scoped Oversight</span>
          </div>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Students manage their own solved logs and target companies while Faculty Mentors and the H.O.D. inspect cohort readiness inside isolated role-gated views.
          </p>
        </div>
      </section>

      {/* Architecture & Roles */}
      <section className="about-grid-2">
        <div className="glass-card" style={{ padding: '1.4rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Code2 size={17} color="#f97316" />
            <span>How Progress Storage Works</span>
          </h2>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Solved questions, bookmarks, and target companies are scoped per authenticated user account in browser storage with automatic Supabase cloud backup when configured, plus JSON export/import from the Tracker Actions menu.
          </p>
        </div>

        <div className="glass-card" style={{ padding: '1.4rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <GraduationCap size={17} color="#f97316" />
            <span>Institutional Access Guide</span>
          </h2>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            AI &amp; ML students can create their verified profile using their university roll number and LeetCode/GitHub usernames. Faculty Mentors and Department H.O.D. sign in via authorized credentials under Faculty Login.
          </p>
        </div>
      </section>
    </div>
  );
}
