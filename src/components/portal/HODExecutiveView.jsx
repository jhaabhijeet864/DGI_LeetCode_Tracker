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
  const [isLeaderboardExpanded, setIsLeaderboardExpanded] = useState(true);

  const allStudents = academicDataService.getStudents();
  const deptSummary = academicDataService.getDepartmentSummary('dept_aiml');

  const topThreeStudents = allStudents.slice(0, 3);
  const remainingStudents = allStudents.slice(3);

  const handleOpenInspectorPage = (student) => {
    navigate(`/portal/inspector/${student.roll_number}`);
  };

  const totalEasySolved = allStudents.reduce((sum, s) => sum + (s.metrics?.easy_solved || 0), 0);
  const totalMediumSolved = allStudents.reduce((sum, s) => sum + (s.metrics?.medium_solved || 0), 0);
  const totalHardSolved = allStudents.reduce((sum, s) => sum + (s.metrics?.hard_solved || 0), 0);
  const totalProblemsSolved = totalEasySolved + totalMediumSolved + totalHardSolved;

  const easyPercent = totalProblemsSolved > 0 ? Math.round((totalEasySolved / totalProblemsSolved) * 100) : 0;
  const mediumPercent = totalProblemsSolved > 0 ? Math.round((totalMediumSolved / totalProblemsSolved) * 100) : 0;
  const hardPercent = totalProblemsSolved > 0 ? Math.max(0, 100 - easyPercent - mediumPercent) : 0;

  const topStudent = allStudents[0] || null;
  const activeStudentsCount = allStudents.filter(s => (s.metrics?.current_streak || 0) > 0).length;
  const verifiedCount = allStudents.filter(s => s.leetcode_verified || s.github_verified).length;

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
          position: 'relative',
          zIndex: 1
        }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Department of Artificial Intelligence & Machine Learning (AI & ML)
          </h1>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.4rem', maxWidth: '780px', lineHeight: 1.5 }}>
            Institutional DSA Performance & Cohort Analytics • Batch 2028 Academic Tracking & Placement Readiness
          </p>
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

      {/* 🚀 Department Cohort Overview & Readiness Matrix (Bento UI) */}
      <div className="glass-card" style={{
        padding: '1.75rem 2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid rgba(249, 115, 22, 0.25)',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.25)'
      }}>
        {/* Top ambient glow line */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: '8%',
          right: '8%',
          height: '2px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(249, 115, 22, 0.75) 50%, transparent 100%)',
          pointerEvents: 'none'
        }} />

        {/* Ambient background glow tint */}
        <div style={{
          position: 'absolute',
          top: '-30%',
          right: '-10%',
          width: '550px',
          height: '160%',
          background: 'radial-gradient(circle at 85% 30%, rgba(249, 115, 22, 0.15) 0%, rgba(234, 88, 12, 0.04) 50%, transparent 80%)',
          pointerEvents: 'none',
          filter: 'blur(30px)'
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          {/* Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span className="badge badge-accent" style={{ padding: '0.25rem 0.65rem', fontSize: '0.725rem' }}>
                  Cohort Matrix
                </span>
                <span style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                  Department of AI & ML
                </span>
              </div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
                Cohort Solving Velocity & Readiness Breakdown
              </h3>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Aggregate DSA problem distribution, cohort benchmark velocity, and placement readiness index
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="badge badge-accent" style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', fontWeight: 800 }}>
                Batch 2028 • 3rd Year
              </span>
              <button
                onClick={() => navigate('/portal/faculty')}
                className="btn btn-secondary"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.775rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
              >
                <span>Faculty Hub</span>
                <ArrowUpRight size={13} />
              </button>
            </div>
          </div>

          {/* 3-Column Bento Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            
            {/* Tile 1: Problem Solving Distribution */}
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1rem'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Cohort DSA Distribution
                  </span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {totalProblemsSolved} Total Solved
                  </span>
                </div>

                {/* Stacked Progress Bar */}
                <div style={{
                  height: '8px',
                  width: '100%',
                  background: 'rgba(255, 255, 255, 0.06)',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  display: 'flex',
                  marginBottom: '0.9rem'
                }}>
                  <div style={{ width: `${easyPercent}%`, background: 'var(--easy-color)', transition: 'width 0.4s ease' }} title={`Easy: ${totalEasySolved} (${easyPercent}%)`} />
                  <div style={{ width: `${mediumPercent}%`, background: 'var(--medium-color)', transition: 'width 0.4s ease' }} title={`Medium: ${totalMediumSolved} (${mediumPercent}%)`} />
                  <div style={{ width: `${hardPercent}%`, background: 'var(--hard-color)', transition: 'width 0.4s ease' }} title={`Hard: ${totalHardSolved} (${hardPercent}%)`} />
                </div>

                {/* Difficulty Chips */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', textAlign: 'center' }}>
                  <div style={{ background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.2)', padding: '0.5rem 0.25rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.675rem', color: 'var(--easy-color)', fontWeight: 700 }}>Easy</div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem' }}>{totalEasySolved}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>{easyPercent}%</div>
                  </div>

                  <div style={{ background: 'rgba(249, 115, 22, 0.08)', border: '1px solid rgba(249, 115, 22, 0.2)', padding: '0.5rem 0.25rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.675rem', color: 'var(--medium-color)', fontWeight: 700 }}>Medium</div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem' }}>{totalMediumSolved}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>{mediumPercent}%</div>
                  </div>

                  <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '0.5rem 0.25rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.675rem', color: 'var(--hard-color)', fontWeight: 700 }}>Hard</div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.15rem' }}>{totalHardSolved}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>{hardPercent}%</div>
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', borderTop: '1px solid var(--border-color)', paddingTop: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Cohort Avg Velocity</span>
                <span style={{ fontWeight: 700, color: 'var(--easy-color)' }}>{deptSummary.avg_solved_per_student} / student</span>
              </div>
            </div>

            {/* Tile 2: Placement & Benchmark Readiness */}
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1rem'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Placement Readiness Index
                  </span>
                  <span className="badge badge-accent" style={{ fontSize: '0.7rem' }}>
                    Target: 300+ Solved
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{ background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Tier-1 Ready</div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#a855f7', marginTop: '0.2rem' }}>
                      {deptSummary.tier1_ready_count}
                    </div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>Students (300+ DSA)</div>
                  </div>

                  <div style={{ background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Active Daily Solvers</div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#f97316', marginTop: '0.2rem' }}>
                      {activeStudentsCount}
                    </div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>{deptSummary.active_streak_rate}% Streak Consistency</div>
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', borderTop: '1px solid var(--border-color)', paddingTop: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Verified Handle Ratio</span>
                <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                  {verifiedCount} / {deptSummary.total_enrolled} linked
                </span>
              </div>
            </div>

            {/* Tile 3: Top Department Performer Spotlight */}
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1rem'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Rank #1 Performer Spotlight
                  </span>
                  <span className="badge badge-accent" style={{ fontWeight: 800, fontSize: '0.725rem' }}>
                    #1 Rank
                  </span>
                </div>

                {topStudent ? (
                  <div
                    onClick={() => handleOpenInspectorPage(topStudent)}
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.85rem 1rem',
                      cursor: 'pointer',
                      transition: 'border-color 0.2s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--text-main)'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>
                        {topStudent.full_name}
                      </div>
                      <ArrowUpRight size={14} color="var(--text-muted)" />
                    </div>

                    <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>
                      {topStudent.roll_number}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.65rem' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--easy-color)' }}>
                        {topStudent.metrics?.total_solved || 0} Solved
                      </span>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f97316' }}>
                        {topStudent.metrics?.current_streak || 0}d Streak
                      </span>
                    </div>
                  </div>
                ) : (
                  <div style={{ background: 'var(--bg-primary)', padding: '1.25rem', borderRadius: 'var(--radius-sm)', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                    No ranked candidates yet
                  </div>
                )}
              </div>

              <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', borderTop: '1px solid var(--border-color)', paddingTop: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Department Portfolio</span>
                <span style={{ color: 'var(--text-muted)' }}>Real-time verified</span>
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
