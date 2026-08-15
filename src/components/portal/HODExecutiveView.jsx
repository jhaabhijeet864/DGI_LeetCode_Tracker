import React, { useState, useMemo } from 'react';
import { 
  Building2, Users, Trophy, Flame, AlertOctagon, Download, 
  Search, ExternalLink, ArrowUpRight, BarChart2, ShieldCheck,
  CheckCircle2, Eye, Filter
} from 'lucide-react';
import { academicDataService, DEFAULT_BATCHES } from '../../services/academicDataService';
import { StudentDetailInspector } from './StudentDetailInspector';

export function HODExecutiveView({ onNavigateToBatch }) {
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Department Macro Metrics
  const deptSummary = useMemo(() => {
    return academicDataService.getDepartmentSummary('dept_cse');
  }, []);

  const allStudents = useMemo(() => {
    return academicDataService.getStudents();
  }, []);

  const atRiskStudents = useMemo(() => {
    return allStudents.filter(s => s.status_tag === 'At-Risk' || s.metrics.current_streak === 0);
  }, [allStudents]);

  const handleExportAll = () => {
    setExporting(true);
    academicDataService.exportBatchToCSV('all');
    setTimeout(() => setExporting(false), 1200);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Executive Department Header Card */}
      <div className="glass-card" style={{
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.5rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
            <span className="badge badge-warning" style={{ fontSize: '0.725rem', fontWeight: 700 }}>
              H.O.D. Executive Overview
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Accreditation & Placement Analytics
            </span>
          </div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Department of Computer Science & Engineering
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Dronacharya Group of Institutions • Monitoring 187 Candidates Across 3 Batches
          </p>
        </div>

        {/* Global CSV Report Export */}
        <button
          onClick={handleExportAll}
          disabled={exporting}
          className="btn btn-primary"
          style={{ padding: '0.65rem 1.4rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Download size={16} />
          {exporting ? 'Generating CSV...' : 'Export Official Department Report (.CSV)'}
        </button>
      </div>

      {/* Macro KPI Scorecards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '1.25rem'
      }}>
        {/* Card 1: Active Coders Rate */}
        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Cohort Engagement</span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={16} color="var(--easy-color)" />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            {deptSummary.activeRate}%
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            <strong style={{ color: 'var(--easy-color)' }}>{deptSummary.activeCoders}</strong> of {deptSummary.totalStudents} students coding regularly
          </p>
        </div>

        {/* Card 2: Total Solved */}
        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Total Solved (Semester)</span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BarChart2 size={16} color="#3b82f6" />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#3b82f6', letterSpacing: '-0.02em' }}>
            {deptSummary.totalSolvedSum.toLocaleString()}
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            Avg <strong style={{ color: 'var(--text-main)' }}>{deptSummary.avgSolved}</strong> problems / student
          </p>
        </div>

        {/* Card 3: Tier-1 FAANG Readiness */}
        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Tier-1 Placement Ready</span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Trophy size={16} color="var(--medium-color)" />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--medium-color)', letterSpacing: '-0.02em' }}>
            {deptSummary.tier1Ready} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}>({deptSummary.tier1ReadyRate}%)</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            &gt; 250 solved & verified GitHub repos
          </p>
        </div>

        {/* Card 4: Flagged At-Risk */}
        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>At-Risk / Inactive</span>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertOctagon size={16} color="var(--hard-color)" />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--hard-color)', letterSpacing: '-0.02em' }}>
            {deptSummary.atRiskCount}
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            0 submissions in past 14 days
          </p>
        </div>
      </div>

      {/* Batch Performance & Readiness Comparison Matrix */}
      <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
              Batch Comparison & Faculty Leadership Matrix
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Side-by-side performance indicators across departmental sections
            </p>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Batch / Section</th>
                <th style={{ padding: '0.75rem 1rem' }}>Faculty Mentor</th>
                <th style={{ padding: '0.75rem 1rem' }}>Students</th>
                <th style={{ padding: '0.75rem 1rem' }}>Avg Problems Solved</th>
                <th style={{ padding: '0.75rem 1rem' }}>Streak &gt; 7D Rate</th>
                <th style={{ padding: '0.75rem 1rem' }}>Tier-1 Ready</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {DEFAULT_BATCHES.filter(b => b.department_id === 'dept_cse').map((batch, idx) => {
                const batchStudents = academicDataService.getStudentsByBatch(batch.id);
                const avgSolved = batchStudents.length 
                  ? Math.round(batchStudents.reduce((acc, s) => acc + s.metrics.total_solved, 0) / batchStudents.length)
                  : 0;
                const streakRate = batchStudents.length
                  ? Math.round((batchStudents.filter(s => s.metrics.current_streak >= 7).length / batchStudents.length) * 100)
                  : 0;
                const tier1 = batchStudents.filter(s => s.metrics.total_solved >= 250).length;

                return (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.15s ease' }}>
                    <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      {batch.name}
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>
                      {batch.mentor_name}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span className="badge badge-neutral">{batch.student_count} Enrolled</span>
                    </td>
                    <td style={{ padding: '1rem', fontWeight: 700, color: '#3b82f6' }}>
                      {avgSolved} problems
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: '60px', height: '6px', background: 'var(--bg-secondary)', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${streakRate}%`, height: '100%', background: '#f97316' }} />
                        </div>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#f97316' }}>{streakRate}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--medium-color)' }}>
                      {tier1} candidates
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' }}>
                        <button
                          onClick={() => academicDataService.exportBatchToCSV(batch.id)}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                          title="Download Section CSV"
                        >
                          <Download size={13} /> CSV
                        </button>
                        {onNavigateToBatch && (
                          <button
                            onClick={() => onNavigateToBatch(batch.id)}
                            className="btn btn-primary"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                          >
                            Inspect Roster →
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Flagged At-Risk Action List */}
      <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--hard-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertOctagon size={18} color="var(--hard-color)" />
              Urgent Attention Required: Inactive / At-Risk Candidates ({atRiskStudents.length})
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Students with broken streaks or zero submissions logged in recent sprint
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          {atRiskStudents.map((student, idx) => (
            <div key={idx} style={{
              background: 'var(--bg-secondary)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.925rem' }}>{student.full_name}</span>
                <span className="badge badge-danger" style={{ fontSize: '0.675rem' }}>At-Risk</span>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Roll: {student.roll_number} • {student.email}</span>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-dim)', fontStyle: 'italic', lineHeight: 1.35 }}>
                "{student.mentor_notes || 'No mentor notes logged yet.'}"
              </p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.35rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.725rem', color: 'var(--text-dim)' }}>Solved: {student.metrics.total_solved} | Streak: 0d</span>
                <button
                  onClick={() => setSelectedStudent(student)}
                  className="btn btn-secondary"
                  style={{ padding: '0.3rem 0.6rem', fontSize: '0.725rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Eye size={12} /> Inspect Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Student Inspector Modal */}
      {selectedStudent && (
        <StudentDetailInspector
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onUpdateStudent={(updated) => {
            setSelectedStudent(updated);
          }}
        />
      )}
    </div>
  );
}
