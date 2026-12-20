import React, { useState, useEffect, useMemo } from 'react';
import { Flame, Calendar, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { academicDataService } from '../services/academicDataService';

export function ActivityHeatmap({ solvedCount = 0, activityHistory = null }) {
  const { user } = useAuth();
  const [dataTick, setDataTick] = useState(0);

  useEffect(() => {
    const handleDataUpdate = () => setDataTick(t => t + 1);
    window.addEventListener('dgi_academic_data_updated', handleDataUpdate);
    return () => window.removeEventListener('dgi_academic_data_updated', handleDataUpdate);
  }, []);

  // Calculate 52 weeks (364 days) up to today using 100% real solve timestamps & synced LeetCode calendar
  const { weeks, monthHeaders, totalSolvedYear, currentStreak, activeDays } = useMemo(() => {
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    let combinedHistory = {};

    // 1. Load local solve activity history
    try {
      if (activityHistory && typeof activityHistory === 'object') {
        combinedHistory = { ...activityHistory };
      } else {
        const scope = user?.id || (user?.email ? user.email.trim().toLowerCase() : 'guest');
        const raw = localStorage.getItem(`dgi_activity_${scope}`) || localStorage.getItem('dgi_solved_activity_history');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            combinedHistory = { ...parsed };
          }
        }
      }
    } catch (e) {
      combinedHistory = {};
    }

    // 2. Merge with synced LeetCode submission_calendar if student has synced their handle
    try {
      if (user) {
        const studentRecord = academicDataService.getStudents().find(
          s => (user.id && s.id === user.id) ||
               (user.email && s.email?.toLowerCase() === user.email.toLowerCase()) ||
               (user.roll_number && s.roll_number?.toLowerCase() === user.roll_number.toLowerCase())
        );
        const lcCal = studentRecord?.metrics?.submission_calendar;
        if (lcCal && typeof lcCal === 'object') {
          for (const [dateKey, count] of Object.entries(lcCal)) {
            const num = Number(count) || 0;
            if (num > 0) {
              combinedHistory[dateKey] = Math.max(Number(combinedHistory[dateKey]) || 0, num);
            }
          }
        }
      }
    } catch (e) {}

    // If user solved problems today in tracker before activity tracking existed, record today's count only (no fake past dates)
    if (Object.keys(combinedHistory).length === 0 && solvedCount > 0) {
      combinedHistory[todayStr] = solvedCount;
    }

    // 52 weeks = 364 days
    const totalDays = 364;
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - (totalDays - 1));

    // Align start to preceding Sunday
    const dayOfWeek = startDate.getDay();
    startDate.setDate(startDate.getDate() - dayOfWeek);

    let countYear = 0;
    let actDays = 0;
    let currStreak = 0;

    const daysList = [];
    const dateIter = new Date(startDate);
    const months = [];
    let lastMonth = -1;

    for (let i = 0; i < 364; i++) {
      const dateStr = dateIter.toISOString().slice(0, 10);
      const monthIdx = dateIter.getMonth();
      const weekIdx = Math.floor(i / 7);

      if (monthIdx !== lastMonth && dateIter.getDate() <= 7) {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        months.push({ name: monthNames[monthIdx], weekIdx });
        lastMonth = monthIdx;
      }

      const count = Number(combinedHistory[dateStr]) || 0;
      if (count > 0) {
        countYear += count;
        actDays++;
      }

      daysList.push({
        date: dateStr,
        count,
        formattedDate: dateIter.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      });

      dateIter.setDate(dateIter.getDate() + 1);
    }

    // Continuous streak ending today or yesterday
    let streakIter = new Date(today);
    if (!combinedHistory[todayStr] || Number(combinedHistory[todayStr]) === 0) {
      streakIter.setDate(streakIter.getDate() - 1);
    }
    while (true) {
      const dStr = streakIter.toISOString().slice(0, 10);
      if (Number(combinedHistory[dStr]) > 0) {
        currStreak++;
        streakIter.setDate(streakIter.getDate() - 1);
      } else {
        break;
      }
    }

    // Chunk into 52 weeks
    const weekChunks = [];
    for (let i = 0; i < daysList.length; i += 7) {
      weekChunks.push(daysList.slice(i, i + 7));
    }

    return {
      weeks: weekChunks,
      monthHeaders: months,
      totalSolvedYear: countYear || solvedCount,
      currentStreak: currStreak,
      activeDays: actDays
    };
  }, [solvedCount, activityHistory, user, dataTick]);

  const getColorLevel = (count) => {
    if (count === 0) return 'var(--bg-secondary)';
    if (count === 1) return 'rgba(249, 115, 22, 0.45)';
    if (count === 2) return 'rgba(249, 115, 22, 0.75)';
    if (count >= 3) return '#f97316';
    return 'var(--bg-secondary)';
  };

  return (
    <div className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
      {/* Header & Streak Quick Stats */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.6rem', letterSpacing: '-0.01em' }}>
            <Calendar size={20} color="#f97316" />
            LeetCode 365-Day Submission Heatmap
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {totalSolvedYear} submissions logged in the past year • Real-time daily study activity
          </p>
        </div>

        {/* Streak Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: 'rgba(249, 115, 22, 0.1)',
            border: '1px solid rgba(249, 115, 22, 0.3)',
            padding: '0.45rem 0.85rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.825rem',
            color: '#f97316',
            fontWeight: 700
          }}>
            <Flame size={16} color="#f97316" />
            <span>{currentStreak} Day Streak</span>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            padding: '0.45rem 0.85rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.825rem',
            color: 'var(--text-main)',
            fontWeight: 600
          }}>
            <Trophy size={15} color="var(--medium-color)" />
            <span>{activeDays} Active Days</span>
          </div>
        </div>
      </div>

      {/* Heatmap Grid Container */}
      <div style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
        <div style={{ minWidth: '860px', width: '100%' }}>
          {/* Month Labels Row */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '36px repeat(52, 1fr)',
            gap: '4px',
            marginBottom: '0.5rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--text-muted)'
          }}>
            <div />
            {weeks.map((_, wIdx) => {
              const header = monthHeaders.find(m => m.weekIdx === wIdx);
              return (
                <div key={wIdx} style={{ fontSize: '0.725rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {header ? header.name : ''}
                </div>
              );
            })}
          </div>

          {/* Grid Layout: Day Labels Column + 52 Week Columns */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '36px repeat(52, 1fr)',
            gap: '4px',
            alignItems: 'center'
          }}>
            <div style={{
              display: 'grid',
              gridTemplateRows: 'repeat(7, 14px)',
              gap: '4px',
              fontSize: '0.725rem',
              fontWeight: 600,
              color: 'var(--text-dim)',
              textAlign: 'left'
            }}>
              <span style={{ lineHeight: '14px' }}></span>
              <span style={{ lineHeight: '14px' }}>Mon</span>
              <span style={{ lineHeight: '14px' }}></span>
              <span style={{ lineHeight: '14px' }}>Wed</span>
              <span style={{ lineHeight: '14px' }}></span>
              <span style={{ lineHeight: '14px' }}>Fri</span>
              <span style={{ lineHeight: '14px' }}></span>
            </div>

            {weeks.map((week, wIdx) => (
              <div key={wIdx} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 14px)', gap: '4px' }}>
                {week.map((day, dIdx) => (
                  <div
                    key={dIdx}
                    title={`${day.formattedDate}: ${day.count} problem${day.count === 1 ? '' : 's'} solved`}
                    style={{
                      width: '100%',
                      height: '14px',
                      borderRadius: '3px',
                      background: getColorLevel(day.count),
                      border: day.count > 0 ? '1px solid rgba(249, 115, 22, 0.5)' : '1px solid var(--border-color)',
                      boxShadow: day.count >= 3 ? '0 0 8px rgba(249, 115, 22, 0.7)' : 'none',
                      transition: 'transform 0.15s ease, background 0.15s ease',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.35)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        <span>Less</span>
        <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }} />
        <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(249, 115, 22, 0.45)', border: '1px solid rgba(249, 115, 22, 0.5)' }} />
        <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(249, 115, 22, 0.75)', border: '1px solid rgba(249, 115, 22, 0.7)' }} />
        <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#f97316', boxShadow: '0 0 6px #f97316' }} />
        <span>More</span>
      </div>
    </div>
  );
}
