import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, Users, Trophy, Flame, BarChart2, ShieldCheck, 
  Download, Sparkles, ExternalLink, ArrowUpRight, GraduationCap, CheckCircle2, ChevronRight, AlertCircle,
  ChevronDown, ChevronUp, Eye, Code2, GitBranch
} from 'lucide-react';
import { academicDataService } from '../../services/academicDataService';

export function HODExecutiveView() {
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [isLeaderboardExpanded, setIsLeaderboardExpanded] = useState(false);

  const allStudents = academicDataService.getStudents();
  const deptSummary = academicDataService.getDepartmentSummary('dept_aiml');

  const handleExportCSV = () => {
    setExporting(true);
    academicDataService.exportBatchToCSV('all');
    setTimeout(() => setExporting(false), 1200);
  };

  const topThreeStudents = allStudents.slice(0, 3);
  const remainingStudents = allStudents.slice(3);

  const handleOpenInspectorPage = (student) => {
    navigate(`/portal/inspector/${student.roll_number}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Executive Department Header Banner */}
      <div className="glass-card" style={{
        padding: '2rem 2.25rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Enhanced Ambient Warm Orange Glow */}
        <div style={{
          position: 'absolute',
          top: '-20%',
          right: '-5%',
          width: '500px',
          height: '140%',
          background: 'radial-gradient(circle at 90% 20%, rgba(249, 115, 22, 0.22) 0%, rgba(234, 88, 12, 0.08) 45%, transparent 75%)',
          pointerEvents: 'none',
          filter: 'blur(20px)'
        }} />

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.5rem',
          position: 'relative',
          zIndex: 1
        }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
              Department of Artificial Intelligence & Machine Learning (AI & ML)
            </h1>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.4rem', maxWidth: '680px', lineHeight: 1.5 }}>
              Head of Department Overview: Real-time DSA solving velocity, cohort analytics, placement readiness, and student portfolios for Batch 2028.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <button 
              onClick={handleExportCSV}
              disabled={exporting || allStudents.length === 0}
              className="btn btn-primary" 
              style={{ padding: '0.65rem 1.2rem', fontSize: '0.875rem' }}
            >
              <Download size={16} />
              {exporting ? 'Generating CSV...' : 'Export Department Roster (CSV)'}
            </button>
          </div>
        </div>
      </div>

      {/* High-Level Department KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.1rem' }}>
        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Total Students</span>
            <Users size={18} color="var(--text-muted)" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-main)' }}>
            {deptSummary.total_enrolled}
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
            Active Department Roster (Batch 2028)
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Avg DSA Problems Solved</span>
            <BarChart2 size={18} color="var(--easy-color)" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--easy-color)' }}>
            {deptSummary.avg_solved_per_student}
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
            Live Department Average Volume
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Active Streak Rate</span>
            <Flame size={18} color="#f97316" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#f97316' }}>
            {deptSummary.active_streak_rate}%
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
            Active Daily Coding Streak Rate
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Tier-1 Placement Ready</span>
            <Trophy size={18} color="#a855f7" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#a855f7' }}>
            {deptSummary.tier1_ready_count}
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
            Solved 300+ DSA Problems
          </div>
        </div>
      </div>

      {/* Unified AI & ML Cohort (Batch 2028) Card with Premium Ambient Glow */}
      <div className="glass-card" style={{
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid rgba(249, 115, 22, 0.3)',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 12px 32px rgba(249, 115, 22, 0.08)'
      }}>
        {/* Top ambient orange glow line */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: '10%',
          right: '10%',
          height: '2px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(249, 115, 22, 0.8) 50%, transparent 100%)',
          pointerEvents: 'none'
        }} />

        {/* Ambient background glow tint */}
        <div style={{
          position: 'absolute',
          top: '-30%',
          right: '-10%',
          width: '550px',
          height: '160%',
          background: 'radial-gradient(circle at 85% 30%, rgba(249, 115, 22, 0.18) 0%, rgba(234, 88, 12, 0.06) 50%, transparent 80%)',
          pointerEvents: 'none',
          filter: 'blur(25px)'
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span className="badge badge-accent" style={{ padding: '0.25rem 0.65rem', fontSize: '0.725rem' }}>
                  Primary Academic Cohort
                </span>
                <span style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                  Department of AI & ML
                </span>
              </div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)' }}>
                AI & ML Department Cohort Overview
              </h3>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Unified Academic Cohort for Batch 2028 (3rd Year)
              </p>
            </div>
            <span className="badge badge-accent" style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', fontWeight: 800 }}>
              Batch 2028 • 3rd Year
            </span>
          </div>

          <div style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '1.5rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1.5rem',
            alignItems: 'center'
          }}>
            <div>
              <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>
                AI & ML Department — Batch 2028
              </h4>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                Faculty Mentors: <strong>Prof. Mukesh Bhardwaj</strong> & <strong>Prof. Ankita Sharma</strong>
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem', flexWrap: 'wrap' }}>
                <span className="badge badge-neutral" style={{ fontSize: '0.725rem' }}>
                  {deptSummary.total_enrolled} Enrolled Roster Students
                </span>
                <span className="badge badge-success" style={{ fontSize: '0.725rem' }}>
                  {deptSummary.active_streak_rate}% Active Streak Rate
                </span>
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              background: 'var(--bg-primary)',
              padding: '1.1rem 1.35rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-color)'
            }}>
              <div>
                <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 600 }}>Cohort Avg Solved</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--easy-color)', marginTop: '0.2rem' }}>
                  {deptSummary.avg_solved_per_student}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 600 }}>Top Performer</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.35rem' }}>
                  {deptSummary.top_performer}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 🏆 LEADERBOARDS SECTION (TOP 3 CARDS + ATTACHED DROPDOWN LIST) */}
      <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Trophy size={20} color="#f97316" />
              Leaderboards
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              AI & ML Department Batch 2028 Roster & Real-time Solve Velocity
            </p>
          </div>
          <span className="badge badge-accent" style={{ fontWeight: 800, fontSize: '0.8rem' }}>
            Batch 2028 Ranks
          </span>
        </div>

        {topThreeStudents.length === 0 ? (
          <div style={{
            padding: '2.5rem',
            textAlign: 'center',
            background: 'var(--bg-secondary)',
            border: '1px border-dashed var(--border-color)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-muted)'
          }}>
            <AlertCircle size={28} color="#f97316" style={{ marginBottom: '0.75rem' }} />
            <h4 style={{ color: 'var(--text-main)', fontSize: '1rem', fontWeight: 700 }}>No Enrolled Student Profiles Yet</h4>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.35rem', maxWidth: '480px', margin: '0.35rem auto 0' }}>
              As students sign in to the portal and link their LeetCode/GitHub profiles, top department performers will populate here dynamically.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Top 3 Performer Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.1rem' }}>
              {topThreeStudents.map((st, idx) => {
                const borderHex = idx === 0 ? '#fbbf24' : idx === 1 ? '#94a3b8' : '#cd7f32';
                const shadowGlow = idx === 0 ? '0 6px 20px rgba(251, 191, 36, 0.15)' : idx === 1 ? '0 6px 20px rgba(148, 163, 184, 0.12)' : '0 6px 20px rgba(205, 127, 50, 0.15)';
                return (
                  <div
                    key={st.id}
                    onClick={() => handleOpenInspectorPage(st)}
                    style={{
                      background: 'var(--bg-secondary)',
                      border: `1px solid ${borderHex}`,
                      boxShadow: shadowGlow,
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      cursor: 'pointer',
                      transition: 'border-color 0.2s ease, transform 0.2s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.85rem'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--text-main)'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = borderHex}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-main)' }}>
                        {st.full_name}
                      </div>
                      <span className="badge badge-accent" style={{ fontWeight: 800, fontSize: '0.8rem', color: borderHex, borderColor: borderHex }}>
                        #{st.dept_rank} Rank
                      </span>
                    </div>

                  <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                    {st.roll_number} • {st.email}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-primary)', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                    <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--easy-color)' }}>
                      {st.metrics?.total_solved || 0} Solved
                    </span>
                    <span style={{ fontSize: '0.825rem', fontWeight: 700, color: '#f97316' }}>
                      {st.metrics?.current_streak || 0}d Streak
                    </span>
                  </div>
                </div>
              );
            })}
            </div>

            {/* ATTACHED PERMANENT DROPDOWN / ACCORDION FOR ALL REMAINING ROSTER RANKS */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <button
                onClick={() => setIsLeaderboardExpanded(prev => !prev)}
                className="btn btn-secondary"
                style={{ width: '100%', padding: '0.65rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}
              >
                {isLeaderboardExpanded ? (
                  <> <ChevronUp size={16} /> Collapse Leaderboard Roster </>
                ) : (
                  <> <ChevronDown size={16} /> View Complete Department Leaderboard Roster ({allStudents.length} Students) </>
                )}
              </button>

              {isLeaderboardExpanded && (
                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {allStudents.map((st) => (
                    <div 
                      key={st.id}
                      onClick={() => handleOpenInspectorPage(st)}
                      style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.85rem 1.1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        transition: 'border-color 0.15s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--text-main)'}
                      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.9rem', color: st.dept_rank <= 3 ? '#f97316' : 'var(--text-muted)', width: '32px' }}>
                          #{st.dept_rank}
                        </span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--text-main)' }}>{st.full_name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{st.roll_number} • {st.email}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--easy-color)' }}>{st.metrics?.total_solved || 0} Solved</div>
                          <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>{st.metrics?.current_streak || 0}d Streak</div>
                        </div>
                        <button className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Eye size={13} /> View Page
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
