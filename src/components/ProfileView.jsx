import React, { useState, useEffect } from 'react';
import { Camera, User, Linkedin, Github, Code, CheckCircle2, Save, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CompanyReadinessCards } from './CompanyReadinessCards';

const STORAGE_KEY_PROFILE = 'dgi_user_profile_data';

export function ProfileView({ companies, solvedSet, problemsMap }) {
  const { user } = useAuth();

  const [profileData, setProfileData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROFILE);
      return saved ? JSON.parse(saved) : {
        avatar: '',
        name: user?.name || '',
        linkedin: '',
        github: 'https://github.com/jhaabhijeet864',
        leetcode: 'https://leetcode.com',
        summary: 'DSA Enthusiast & Software Engineer candidate grinding top company interview questions.'
      };
    } catch (e) {
      return {
        avatar: '',
        name: user?.name || '',
        linkedin: '',
        github: '',
        leetcode: '',
        summary: ''
      };
    }
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const MAX_SUMMARY_LENGTH = 280;

  useEffect(() => {
    if (user?.name && !profileData.name) {
      setProfileData(prev => ({ ...prev, name: user.name }));
    }
  }, [user]);

  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.includes('image/')) {
        alert('Please upload a valid JPG or PNG image file.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileData(prev => ({ ...prev, avatar: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profileData));
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.error('Error saving profile data', e);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Profile Header Card */}
      <div className="glass-card" style={{ padding: '2rem 1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          
          {/* Circular Avatar with Camera Upload */}
          <div style={{ position: 'relative' }}>
            <div style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              background: 'var(--bg-secondary)',
              border: '2px solid var(--border-highlight)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              boxShadow: '0 8px 16px rgba(0, 0, 0, 0.2)'
            }}>
              {profileData.avatar ? (
                <img src={profileData.avatar} alt="User Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <User size={42} color="var(--text-muted)" />
              )}
            </div>

            <label style={{
              position: 'absolute',
              bottom: '2px',
              right: '2px',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'var(--accent-btn-bg)',
              border: '1px solid var(--accent-btn-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
            }} title="Upload Profile Picture (.jpg, .png)">
              <Camera size={15} color="#ffffff" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/jpg"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {/* User Headline & Info */}
          <div style={{ flex: 1, minWidth: '240px' }}>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
              {profileData.name || user?.name || 'Candidate Profile'}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.2rem' }}>
              {user?.email || 'User Account'} • Joined DGI LeetCode Tracker
            </p>

            {/* Quick External Links */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
              {profileData.linkedin && (
                <a href={profileData.linkedin} target="_blank" rel="noopener noreferrer" className="badge badge-neutral" style={{ textDecoration: 'none' }}>
                  <Linkedin size={12} color="#0a66c2" /> LinkedIn
                </a>
              )}
              {profileData.github && (
                <a href={profileData.github} target="_blank" rel="noopener noreferrer" className="badge badge-neutral" style={{ textDecoration: 'none' }}>
                  <Github size={12} /> GitHub
                </a>
              )}
              {profileData.leetcode && (
                <a href={profileData.leetcode} target="_blank" rel="noopener noreferrer" className="badge badge-neutral" style={{ textDecoration: 'none' }}>
                  <Code size={12} color="var(--medium-color)" /> LeetCode
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Target Company Readiness Overview */}
      <CompanyReadinessCards companies={companies} solvedSet={solvedSet} problemsMap={problemsMap} />

      {/* Profile Form Card */}
      <form onSubmit={handleSave} className="glass-card" style={{ padding: '1.75rem', borderRadius: 'var(--radius-lg)' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1.25rem' }}>
          Edit Profile Information
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Full Name Input */}
          <div>
            <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
              Full Name
            </label>
            <input
              type="text"
              value={profileData.name}
              onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter your full name"
              className="input-search"
              style={{ paddingLeft: '1rem' }}
            />
          </div>

          {/* Social Links Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                LinkedIn Profile URL
              </label>
              <div style={{ position: 'relative' }}>
                <Linkedin size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="url"
                  value={profileData.linkedin}
                  onChange={(e) => setProfileData(prev => ({ ...prev, linkedin: e.target.value }))}
                  placeholder="https://linkedin.com/in/username"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                GitHub Profile URL
              </label>
              <div style={{ position: 'relative' }}>
                <Github size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="url"
                  value={profileData.github}
                  onChange={(e) => setProfileData(prev => ({ ...prev, github: e.target.value }))}
                  placeholder="https://github.com/username"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                LeetCode Profile URL
              </label>
              <div style={{ position: 'relative' }}>
                <Code size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="url"
                  value={profileData.leetcode}
                  onChange={(e) => setProfileData(prev => ({ ...prev, leetcode: e.target.value }))}
                  placeholder="https://leetcode.com/u/username"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>
          </div>

          {/* Bio / Summary Textarea with Character Limit */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Summary / Bio
              </label>
              <span style={{
                fontSize: '0.725rem',
                color: profileData.summary.length >= MAX_SUMMARY_LENGTH ? 'var(--hard-color)' : 'var(--text-dim)'
              }}>
                {profileData.summary.length} / {MAX_SUMMARY_LENGTH} characters
              </span>
            </div>
            <textarea
              maxLength={MAX_SUMMARY_LENGTH}
              rows={4}
              value={profileData.summary}
              onChange={(e) => setProfileData(prev => ({ ...prev, summary: e.target.value }))}
              placeholder="Write a brief introduction about your interview targets and background..."
              style={{
                width: '100%',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem',
                color: 'var(--text-main)',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.875rem',
                outline: 'none',
                resize: 'none'
              }}
            />
          </div>

          {/* Submit Action */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
            <button type="submit" className="btn btn-primary" style={{ padding: '0.65rem 1.4rem', fontSize: '0.875rem' }}>
              <Save size={16} /> Save Profile Changes
            </button>

            {savedSuccess && (
              <span style={{ fontSize: '0.825rem', color: 'var(--easy-color)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={16} /> Profile saved successfully!
              </span>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
