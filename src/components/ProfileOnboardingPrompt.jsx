import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function getMissingStudentProfileFields(user) {
  if (!user || user.isGuest) return [];
  const role = user.role || 'student';
  if (role !== 'student') return [];

  let saved = null;
  try {
    const key = user.id
      ? `dgi_user_profile_${user.id}`
      : (user.email ? `dgi_user_profile_${user.email}` : null);
    if (key) {
      const raw = localStorage.getItem(key);
      if (raw) saved = JSON.parse(raw);
    }
  } catch (e) {}

  const roll = String(user.roll_number || user.rollNumber || saved?.rollNumber || '').trim();
  const leetcode = String(user.leetcode_username || saved?.leetcode || '').trim();
  const github = String(user.github_username || saved?.github || '').trim();
  const linkedin = String(user.linkedin_username || saved?.linkedin || '').trim();

  const missing = [];
  if (!roll) missing.push('University Roll No.');
  if (!leetcode) missing.push('LeetCode Handle');
  if (!github) missing.push('GitHub Handle');
  if (!linkedin) missing.push('LinkedIn Profile');
  return missing;
}

export function ProfileOnboardingPrompt() {
  const { user, isAuthenticated, isInstitutionalUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const sessionKey = user?.id || user?.email || 'anon';
  const storageDismissKey = `dgi_onboarding_dismissed_${sessionKey}`;

  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(storageDismissKey) === '1';
    } catch (e) {
      return false;
    }
  });

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(storageDismissKey) === '1');
    } catch (e) {
      setDismissed(false);
    }
  }, [storageDismissKey]);

  const missingFields = useMemo(() => getMissingStudentProfileFields(user), [user]);

  const path = location.pathname || '/';
  const isSuppressedRoute =
    path.startsWith('/profile/edit') ||
    path.startsWith('/portal') ||
    path.startsWith('/about');

  if (!isAuthenticated || isInstitutionalUser || isSuppressedRoute || missingFields.length === 0) {
    return null;
  }

  // Always remind gently inside /profile overview even if dismissed on other tabs
  if (dismissed && !path.startsWith('/profile')) {
    return null;
  }

  const handleDismiss = () => {
    try {
      sessionStorage.setItem(storageDismissKey, '1');
    } catch (e) {}
    setDismissed(true);
  };

  return (
    <div
      role="region"
      aria-label="Complete student profile reminder"
      className="glass-card animate-fade-in"
      style={{
        marginBottom: '1.25rem',
        padding: '0.9rem 1.2rem',
        borderRadius: 'var(--radius-md)',
        borderLeft: '3px solid #f97316',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.85rem'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '240px' }}>
        <AlertCircle size={18} color="#f97316" style={{ flexShrink: 0 }} />
        <div>
          <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Complete your DGI Student Profile
          </div>
          <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
            Add your missing details to enable cohort tracking &amp; live sync:{' '}
            <strong style={{ color: 'var(--text-main)' }}>{missingFields.join(' • ')}</strong>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => navigate('/profile/edit')}
          className="btn btn-primary"
          style={{ padding: '0.42rem 0.9rem', fontSize: '0.8rem' }}
        >
          <span>Complete Profile</span>
          <ArrowRight size={14} />
        </button>
        {!path.startsWith('/profile') && (
          <button
            type="button"
            onClick={handleDismiss}
            className="btn btn-secondary"
            aria-label="Dismiss profile reminder for this session"
            style={{ padding: '0.42rem 0.6rem', fontSize: '0.775rem' }}
            title="Remind me later"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
