import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Building2, Code2, ShieldCheck, ArrowUp, GraduationCap, 
  Layers, Flame, CheckCircle2, ExternalLink 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Footer() {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer style={{
      borderTop: '1px solid var(--border-color)',
      background: 'linear-gradient(180deg, var(--bg-primary) 0%, var(--bg-secondary) 100%)',
      color: 'var(--text-muted)',
      marginTop: 'auto',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Subtle top ambient glow line */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: '15%',
        right: '15%',
        height: '1px',
        background: 'linear-gradient(90deg, transparent 0%, rgba(249, 115, 22, 0.4) 50%, transparent 100%)',
        pointerEvents: 'none'
      }} />

      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '3.5rem 1.5rem 2rem 1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '3rem'
      }}>
        {/* Main Footer Grid: 3 Columns */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '2.5rem',
          alignItems: 'flex-start'
        }}>
          {/* Column 1: Brand Identity & Mission */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '340px' }}>
            <div 
              onClick={() => navigate('/')} 
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
            >
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.05rem',
                boxShadow: '0 4px 12px rgba(249, 115, 22, 0.3)',
                flexShrink: 0
              }}>
                DGI
              </div>
              <div>
                <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', display: 'block' }}>
                  DGI LeetCode Tracker
                </span>
                <span style={{ fontSize: '0.725rem', color: 'var(--text-dim)' }}>
                  Institutional & Company DSA Engine
                </span>
              </div>
            </div>

            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              An interactive analytics and progress tracking ecosystem designed for engineering students, faculty mentors, and academic leadership to master company-specific technical interview questions.
            </p>

            {/* System Status Pill */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              padding: '0.35rem 0.75rem',
              borderRadius: '999px',
              width: 'fit-content',
              fontSize: '0.75rem',
              color: 'var(--text-main)'
            }}>
              <span style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background: 'var(--easy-color)',
                boxShadow: '0 0 8px var(--easy-color)',
                display: 'inline-block'
              }} />
              <span style={{ fontWeight: 600 }}>Real-time Sync Active</span>
              <span style={{ color: 'var(--text-dim)' }}>•</span>
              <span style={{ color: 'var(--text-dim)' }}>v1.2.0</span>
            </div>
          </div>

          {/* Column 2: Problem Hub & Explorer */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Company DSA Hub
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.825rem' }}>
              <li>
                <button 
                  onClick={() => navigate('/')} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, fontSize: 'inherit', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <Building2 size={13} color="var(--text-dim)" /> 470+ Tech Companies
                </button>
              </li>
              <li>
                <button 
                  onClick={() => navigate('/analytics')} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, fontSize: 'inherit', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <Layers size={13} color="var(--text-dim)" /> Topic & Frequency Matrices
                </button>
              </li>
              <li>
                <button 
                  onClick={() => navigate('/tracker')} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, fontSize: 'inherit', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <Flame size={13} color="#f97316" /> Personal Study Tracker
                </button>
              </li>
              <li>
                <button 
                  onClick={() => navigate('/profile')} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, fontSize: 'inherit', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <Code2 size={13} color="var(--text-dim)" /> Candidate Readiness Radar
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Institutional & Academic Portal */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Academic Environment
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.825rem' }}>
              <li>
                <button 
                  onClick={() => navigate('/portal/hod')} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, fontSize: 'inherit', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#f97316'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <GraduationCap size={13} color="#f97316" /> H.O.D. Executive Overview
                </button>
              </li>
              <li>
                <button 
                  onClick={() => navigate('/portal/faculty')} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, fontSize: 'inherit', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#3b82f6'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <ShieldCheck size={13} color="#3b82f6" /> Faculty Cohort Monitor
                </button>
              </li>
              <li>
                <button 
                  onClick={() => navigate('/portal/student')} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, fontSize: 'inherit', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--easy-color)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <CheckCircle2 size={13} color="var(--easy-color)" /> Student Handle Verification
                </button>
              </li>
              <li>
                <a 
                  href="https://dronacharya.info" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ color: 'var(--text-muted)', textDecoration: 'none', transition: 'color 0.2s', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <ExternalLink size={12} color="var(--text-dim)" /> DGI Official Portal
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Smooth Scroll to Top */}
        <div style={{
          borderTop: '1px solid var(--border-color)',
          paddingTop: '1.75rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          fontSize: '0.775rem'
        }}>
          {/* Left: Copyright */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span>© {new Date().getFullYear()} DGI LeetCode Tracker.</span>
            <span style={{ color: 'var(--text-dim)' }}>•</span>
            <span>All rights reserved. Built with React & Vite.</span>
          </div>

          {/* Right: Scroll to Top */}
          <button
            onClick={scrollToTop}
            className="btn btn-secondary"
            style={{
              padding: '0.45rem 0.85rem',
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <ArrowUp size={13} /> Back to Top
          </button>
        </div>
      </div>
    </footer>
  );
}
