import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera, User, Linkedin, Github, Code2, CheckCircle2, Save,
  ExternalLink, GitBranch, ShieldCheck,
  Edit3, Hash, Building2,
  GraduationCap, Terminal, Target, LogOut, Database, RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { academicDataService } from '../services/academicDataService';
import { profileSyncService } from '../services/profileSyncService';
import { CompanyReadinessCards } from './CompanyReadinessCards';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/jpg']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB max raw input before canvas compression

function compressImageToDataUrl(file, maxSize = 160, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image content'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxSize) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            }
          } else if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas context unavailable'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          if (!compressedDataUrl || compressedDataUrl.length > 50 * 1024) {
            reject(new Error('Compressed image exceeds 35 KB limit'));
            return;
          }
          resolve(compressedDataUrl);
        } catch (err) {
          reject(new Error('Failed to compress image: ' + err.message));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function HistoricalSyncModal({ isOpen, onClose, onSync }) {
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState('');
  const [successCount, setSuccessCount] = useState(null);

  if (!isOpen) return null;

  const handleParse = () => {
    try {
      setError('');
      setSuccessCount(null);

      const data = JSON.parse(jsonText);
      if (!data.stat_status_pairs || !Array.isArray(data.stat_status_pairs)) {
        throw new Error("Invalid format. Expected 'stat_status_pairs' array in JSON.");
      }

      const solvedProblems = data.stat_status_pairs.filter(p => p.status === 'ac');
      const slugs = solvedProblems.map(p => p.stat?.question__title_slug).filter(Boolean);

      if (slugs.length === 0) {
        throw new Error('No accepted (ac) problems found in the provided JSON.');
      }

      setSuccessCount(slugs.length);
      onSync(slugs);
    } catch (e) {
      setError('Failed to parse: ' + e.message);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '12px', maxWidth: '600px', width: '100%', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Database size={20} color="#f97316" />
          Sync Historical LeetCode Data
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.5 }}>
          To import your full historical solved problem slugs directly from your browser session:
          <br />1. Open <a href="https://leetcode.com/api/problems/algorithms/" target="_blank" rel="noreferrer" style={{ color: '#f97316', textDecoration: 'underline' }}>this LeetCode API link</a> in a new tab (make sure you are logged in).
          <br />2. Select All (Ctrl+A), Copy, and Paste the raw JSON text below.
        </p>
        <textarea
          style={{ width: '100%', height: '160px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.75rem', color: '#e2e8f0', fontFamily: 'monospace', fontSize: '0.75rem' }}
          placeholder='{"user_name": "...", "stat_status_pairs": [...]}'
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
        />
        {error && <div style={{ padding: '0.75rem', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.875rem', borderRadius: '4px' }}>{error}</div>}
        {successCount !== null && <div style={{ padding: '0.75rem', backgroundColor: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', color: '#4ade80', fontSize: '0.875rem', borderRadius: '4px' }}>Successfully parsed {successCount} solved problems!</div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
          <button onClick={onClose} style={{ padding: '0.5rem 1rem', color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}>Cancel</button>
          <button onClick={handleParse} className="btn-primary" style={{ padding: '0.5rem 1rem', borderRadius: '8px', fontWeight: 500 }}>Sync Data</button>
        </div>
      </div>
    </div>
  );
}

// Authentic LeetCode Logo SVG
function LeetCodeIcon({ size = 16 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" fill="#FFA116" />
    </svg>
  );
}

const getProfileStorageKey = (u) => u?.id ? `dgi_user_profile_${u.id}` : (u?.email ? `dgi_user_profile_${u.email}` : 'dgi_user_profile_guest');

function deriveUniqueRollNumber(user) {
  if (user?.roll_number && user.roll_number !== '2028-AIML-001') return user.roll_number;
  const batchMatch = (user?.batch || '').match(/\b(202[5-9]|203[0-9])\b/);
  const year = batchMatch ? batchMatch[1] : '2028';
  if (user?.id && /^[0-9a-f]{8}-/i.test(user.id)) {
    return `${year}-AIML-${user.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
  }
  const seed = user?.email || user?.id || String(Date.now());
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  }
  const suffix = String((Math.abs(hash) % 899) + 101).padStart(3, '0');
  return `${year}-AIML-${suffix}`;
}

export function ProfileView({ companies, solvedSet, problemsMap, syncLeetCodeData }) {
  const { user, updateUserProfile, completeLogout, showToast } = useAuth();
  const navigate = useNavigate();
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [confirmLogoutMode, setConfirmLogoutMode] = useState(false);
  const [isSyncingHandles, setIsSyncingHandles] = useState(false);

  const [profileData, setProfileData] = useState(() => {
    const defaultRoll = deriveUniqueRollNumber(user);
    const defaultData = {
      avatar: user?.avatar || '',
      name: user?.name || '',
      rollNumber: defaultRoll,
      department: user?.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
      batch: user?.batch ? user.batch.replace(/\s*\([^)]*\)/g, '').trim() : 'Batch 2028',
      languages: user?.languages || 'Python, C++, PyTorch',
      targetCompanies: user?.targetCompanies || 'Google, Microsoft, Amazon, Meta, NVIDIA',
      linkedin: user?.linkedin_username || '',
      github: user?.github_username || '',
      leetcode: user?.leetcode_username || '',
      summary: user?.summary || 'DSA Enthusiast & AI/ML Engineering candidate grinding top company interview questions at DGI.'
    };
    try {
      const key = getProfileStorageKey(user);
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          avatar: user?.avatar || parsed.avatar || defaultData.avatar,
          name: user?.name || parsed.name || defaultData.name,
          rollNumber: user?.roll_number || (parsed.rollNumber && parsed.rollNumber !== '2028-AIML-001' ? parsed.rollNumber : defaultData.rollNumber),
          department: user?.department || parsed.department || defaultData.department,
          batch: user?.batch || parsed.batch || defaultData.batch,
          languages: user?.languages || parsed.languages || defaultData.languages,
          targetCompanies: user?.targetCompanies || parsed.targetCompanies || defaultData.targetCompanies,
          linkedin: user?.linkedin_username || parsed.linkedin || defaultData.linkedin,
          github: user?.github_username || parsed.github || defaultData.github,
          leetcode: user?.leetcode_username || parsed.leetcode || defaultData.leetcode,
          summary: user?.summary || parsed.summary || defaultData.summary
        };
      }
      return defaultData;
    } catch (e) {
      return defaultData;
    }
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const MAX_SUMMARY_LENGTH = 280;

  useEffect(() => {
    if (!user) {
      setProfileData({
        avatar: '',
        name: '',
        rollNumber: '',
        department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
        batch: 'Batch 2028 (3rd Year)',
        languages: 'Python, C++',
        targetCompanies: 'Google, Microsoft, Amazon',
        linkedin: '',
        github: '',
        leetcode: '',
        summary: ''
      });
      return;
    }

    try {
      const key = getProfileStorageKey(user);
      const saved = localStorage.getItem(key);
      const parsedSaved = saved ? JSON.parse(saved) : {};
      const defaultRoll = deriveUniqueRollNumber(user);

      setProfileData({
        ...parsedSaved,
        name: user.name || parsedSaved.name || '',
        avatar: user.avatar || parsedSaved.avatar || '',
        leetcode: user.leetcode_username || parsedSaved.leetcode || '',
        github: user.github_username || parsedSaved.github || '',
        linkedin: user.linkedin_username || parsedSaved.linkedin || '',
        rollNumber: user.roll_number || (parsedSaved.rollNumber && parsedSaved.rollNumber !== '2028-AIML-001' ? parsedSaved.rollNumber : defaultRoll),
        department: user.department || parsedSaved.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
        batch: user.batch ? user.batch.replace(/\s*\([^)]*\)/g, '').trim() : (parsedSaved.batch ? parsedSaved.batch.replace(/\s*\([^)]*\)/g, '').trim() : 'Batch 2028'),
        languages: user.languages || parsedSaved.languages || 'Python, C++, PyTorch',
        targetCompanies: user.targetCompanies || parsedSaved.targetCompanies || 'Google, Microsoft, Amazon, Meta, NVIDIA',
        summary: user.summary || parsedSaved.summary || 'DSA Enthusiast & AI/ML Engineering candidate grinding top company interview questions at DGI.'
      });
    } catch (e) {}
  }, [user]);

  function getLeetCodeHandle(url) {
    if (!url) return '';
    const clean = url.trim().replace(/\/$/, '');
    const parts = clean.split('/');
    return parts[parts.length - 1];
  }

  function getGitHubHandle(url) {
    if (!url) return '';
    const clean = url.trim().replace(/\/$/, '');
    const parts = clean.split('/');
    return parts[parts.length - 1];
  }

  // Continuous Background Sync
  useEffect(() => {
    let mounted = true;
    const triggerSync = async () => {
      const lcHandle = getLeetCodeHandle(profileData.leetcode);
      if (lcHandle && syncLeetCodeData) {
        const slugs = await profileSyncService.fetchRecentSubmissions(lcHandle);
        if (mounted && slugs && slugs.length > 0) {
          syncLeetCodeData(slugs);
        }
      }
    };

    if (profileData.leetcode) {
      triggerSync();
    }

    return () => { mounted = false; };
  }, [profileData.leetcode, syncLeetCodeData]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      if (showToast) showToast('Please upload a valid JPG, PNG, or WebP image file.', 'error');
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      if (showToast) showToast('Image file must be under 5 MB.', 'error');
      return;
    }

    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 160, 0.82);
      setProfileData(prev => ({ ...prev, avatar: compressedDataUrl }));
    } catch (err) {
      if (showToast) showToast('Could not process the selected image.', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSyncingHandles(true);
    try {
      const lcHandle = getLeetCodeHandle(profileData.leetcode);
      const ghHandle = getGitHubHandle(profileData.github);

      const handleUpdateRes = academicDataService.updateStudentHandles(profileData.rollNumber, {
        user_id: user?.id,
        email: user?.email,
        new_roll_number: profileData.rollNumber,
        batch: profileData.batch,
        leetcode_username: lcHandle,
        github_username: ghHandle,
        linkedin_username: profileData.linkedin,
        avatar: profileData.avatar
      });

      if (handleUpdateRes?.error) {
        if (showToast) showToast(handleUpdateRes.error, 'error');
        setIsSyncingHandles(false);
        return;
      }

      const key = getProfileStorageKey(user);
      localStorage.setItem(key, JSON.stringify(profileData));

      if (updateUserProfile) {
        await updateUserProfile({
          name: profileData.name,
          avatar: profileData.avatar,
          leetcode_username: lcHandle,
          github_username: ghHandle,
          linkedin_username: profileData.linkedin,
          rollNumber: profileData.rollNumber,
          roll_number: profileData.rollNumber,
          department: profileData.department,
          batch: profileData.batch,
          languages: profileData.languages,
          targetCompanies: profileData.targetCompanies,
          summary: profileData.summary
        });
      }

      if (lcHandle || ghHandle) {
        await academicDataService.syncLiveStudentProfile(
          profileData.rollNumber,
          {
            user_id: user?.id,
            email: user?.email,
            leetcode_username: lcHandle,
            github_username: ghHandle,
            linkedin_username: profileData.linkedin
          },
          { user_id: user?.id, email: user?.email }
        );
      }

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.error('Error saving profile data');
    } finally {
      setIsSyncingHandles(false);
    }
  };

  const handleCompleteDeviceLogout = async () => {
    if (!confirmLogoutMode) {
      setConfirmLogoutMode(true);
      return;
    }
    setConfirmLogoutMode(false);
    await completeLogout();
    navigate('/');
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '2rem',
      maxWidth: '1100px',
      margin: '0 auto',
      paddingBottom: '3rem'
    }}>
      {/* MAIN CANDIDATE PROFILE BANNER CARD WITH INLINE CONTAINED GLOW */}
      <div className="glass-card" style={{
        padding: '2.25rem 2.5rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid rgba(249, 115, 22, 0.35)',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 12px 32px rgba(249, 115, 22, 0.1)'
      }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: '5%',
          right: '5%',
          height: '2px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(249, 115, 22, 0.85) 50%, transparent 100%)',
          pointerEvents: 'none'
        }} />

        <div style={{
          position: 'absolute',
          top: '-25%',
          right: '-10%',
          width: '520px',
          height: '150%',
          background: 'radial-gradient(circle at 90% 20%, rgba(249, 115, 22, 0.28) 0%, rgba(234, 88, 12, 0.10) 45%, transparent 75%)',
          pointerEvents: 'none',
          filter: 'blur(22px)'
        }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
          {/* Avatar with Orange Border Glow Ring & Camera Badge */}
          <div style={{ position: 'relative' }}>
            <div style={{
              width: '108px',
              height: '108px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.25) 0%, var(--bg-secondary) 100%)',
              border: '2px solid rgba(249, 115, 22, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(249, 115, 22, 0.3)',
              flexShrink: 0
            }}>
              {profileData.avatar ? (
                <img src={profileData.avatar} alt="User Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{
                  fontSize: '2.2rem',
                  fontWeight: 800,
                  color: '#f97316'
                }}>
                  {(profileData.name || user?.name || 'CP').split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
              )}
            </div>

            <label style={{
              position: 'absolute',
              bottom: '2px',
              right: '2px',
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: '#ea580c',
              border: '2px solid var(--bg-card)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 4px 10px rgba(0,0,0,0.4)',
              transition: 'transform 0.15s ease'
            }} title="Upload Profile Photo (.jpg, .png, .webp)">
              <Camera size={16} color="#ffffff" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {/* User Information & Badges */}
          <div style={{ flex: 1, minWidth: '260px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
                {profileData.name || user?.name || 'Candidate Profile'}
              </h1>
              <span className="badge badge-accent" style={{ fontSize: '0.8rem', color: '#f97316', borderColor: 'rgba(249, 115, 22, 0.4)', fontWeight: 800 }}>
                Verified Candidate
              </span>
              <span className="badge badge-neutral" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                {profileData.rollNumber}
              </span>
              <span className="badge badge-neutral" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                {profileData.batch || 'Batch 2028'}
              </span>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.35rem', fontWeight: 600 }}>
              {profileData.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)'}
            </p>

            <p style={{ color: 'var(--text-main)', fontSize: '0.85rem', marginTop: '0.65rem', lineHeight: 1.45, fontStyle: profileData.summary ? 'normal' : 'italic' }}>
              "{profileData.summary || 'Add your career summary and interview targets below...'}"
            </p>
          </div>
        </div>

        {/* CONNECTED HANDLES STRIP WITH BRAND LOGOS */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-secondary)',
          padding: '1rem 1.35rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          marginTop: '1.75rem',
          flexWrap: 'wrap',
          gap: '1rem',
          position: 'relative',
          zIndex: 1
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <ShieldCheck size={18} color="var(--easy-color)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Platforms
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <a
              href={profileData.leetcode ? (profileData.leetcode.startsWith('http') ? profileData.leetcode : `https://leetcode.com/u/${profileData.leetcode}`) : 'https://leetcode.com'}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{
                padding: '0.45rem 0.85rem',
                fontSize: '0.825rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 600,
                color: 'var(--text-main)',
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)'
              }}
              title="Open LeetCode Profile"
            >
              <LeetCodeIcon size={16} />
              <span>{profileData.leetcode ? `@${getLeetCodeHandle(profileData.leetcode)}` : 'LeetCode'}</span>
              <ExternalLink size={12} color="var(--text-muted)" />
            </a>

            <a
              href={profileData.github ? (profileData.github.startsWith('http') ? profileData.github : `https://github.com/${profileData.github}`) : 'https://github.com'}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{
                padding: '0.45rem 0.85rem',
                fontSize: '0.825rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 600,
                color: 'var(--text-main)',
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)'
              }}
              title="Open GitHub Profile"
            >
              <Github size={16} color="var(--text-main)" />
              <span>{profileData.github ? `@${getGitHubHandle(profileData.github)}` : 'GitHub'}</span>
              <ExternalLink size={12} color="var(--text-muted)" />
            </a>

            <a
              href={profileData.linkedin ? (profileData.linkedin.startsWith('http') ? profileData.linkedin : `https://linkedin.com/in/${profileData.linkedin}`) : 'https://linkedin.com'}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{
                padding: '0.45rem 0.85rem',
                fontSize: '0.825rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 600,
                color: 'var(--text-main)',
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)'
              }}
              title="Open LinkedIn Profile"
            >
              <Linkedin size={16} color="#0a66c2" />
              <span>LinkedIn</span>
              <ExternalLink size={12} color="var(--text-muted)" />
            </a>
          </div>
        </div>
      </div>

      {/* TARGET COMPANY READINESS OVERVIEW */}
      <CompanyReadinessCards companies={companies} solvedSet={solvedSet} problemsMap={problemsMap} />

      {/* EDIT PROFILE FORM CARD WITH EXPANDED INPUT SECTIONS */}
      <form onSubmit={handleSave} className="glass-card" style={{ padding: '2rem 2.25rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Edit3 size={18} color="#f97316" />
              Edit Academic Profile & Candidate Handles
            </h3>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Update your institutional roll number, department batch, primary tech stack, target goals, and coding handles.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          {/* ROW 1: CANDIDATE NAME & ROLL NUMBER */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.1rem' }}>
            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Candidate Full Name
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={profileData.name}
                  onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter your full name"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                University / Institutional Roll Number
              </label>
              <div style={{ position: 'relative' }}>
                <Hash size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={15}
                  value={profileData.rollNumber}
                  onChange={(e) => setProfileData(prev => ({ ...prev, rollNumber: e.target.value.replace(/\D/g, '') }))}
                  placeholder="e.g. 2402301530000"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem', fontFamily: 'monospace', fontWeight: 700 }}
                />
              </div>
            </div>
          </div>

          {/* ROW 2: UNLOCKED DEPARTMENT/BRANCH & ACADEMIC BATCH */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.1rem' }}>
            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                <Building2 size={14} color="#f97316" /> Academic Branch / Department
              </label>
              <select
                value={profileData.department}
                onChange={(e) => setProfileData(prev => ({ ...prev, department: e.target.value }))}
                className="input-search"
                style={{ paddingLeft: '0.9rem', fontWeight: 600, cursor: 'pointer' }}
              >
                <option value="Department of Artificial Intelligence & Machine Learning (AI & ML)">Department of Artificial Intelligence & Machine Learning (AI & ML)</option>
                <option value="Department of Computer Science & Engineering (CSE)">Department of Computer Science & Engineering (CSE)</option>
                <option value="Department of Information Technology (IT)">Department of Information Technology (IT)</option>
                <option value="Department of Electronics & Communication (ECE)">Department of Electronics & Communication (ECE)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                <GraduationCap size={14} color="#f97316" /> Academic Batch Cohort
              </label>
              <select
                value={profileData.batch}
                onChange={(e) => setProfileData(prev => ({ ...prev, batch: e.target.value }))}
                className="input-search"
                style={{ paddingLeft: '0.9rem', fontWeight: 600, cursor: 'pointer' }}
              >
                <option value="Batch 2028">Batch 2028 • 3rd Year</option>
                <option value="Batch 2027">Batch 2027 • 4th Year</option>
                <option value="Batch 2029">Batch 2029 • 2nd Year</option>
                <option value="Batch 2030">Batch 2030 • 1st Year</option>
              </select>
            </div>
          </div>

          {/* ROW 3: PRIMARY LANGUAGES & TARGET COMPANIES */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.1rem' }}>
            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Primary Programming Languages & Frameworks
              </label>
              <div style={{ position: 'relative' }}>
                <Terminal size={15} color="#22c55e" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={profileData.languages}
                  onChange={(e) => setProfileData(prev => ({ ...prev, languages: e.target.value }))}
                  placeholder="e.g. Python, C++, PyTorch, React"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Target Interview Companies / FAANG Goals
              </label>
              <div style={{ position: 'relative' }}>
                <Target size={15} color="#a855f7" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={profileData.targetCompanies}
                  onChange={(e) => setProfileData(prev => ({ ...prev, targetCompanies: e.target.value }))}
                  placeholder="e.g. Google, Microsoft, Amazon, Meta"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>
          </div>

          {/* ROW 4: SOCIAL LINKS GRID WITH BRAND LOGOS */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.1rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.35rem' }}>
                <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <LeetCodeIcon size={14} /> LeetCode Profile URL / Handle
                </label>
                {profileData.leetcode && (
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setIsSyncModalOpen(true); }}
                    style={{ fontSize: '0.7rem', color: '#f97316', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Sync Historical Data
                  </button>
                )}
              </div>
              <div style={{ position: 'relative' }}>
                <Code2 size={15} color="#f97316" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={profileData.leetcode}
                  onChange={(e) => setProfileData(prev => ({ ...prev, leetcode: e.target.value }))}
                  placeholder="https://leetcode.com/u/username or username"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                <GitBranch size={14} color="#22c55e" /> GitHub Profile URL / Handle
              </label>
              <div style={{ position: 'relative' }}>
                <GitBranch size={15} color="#22c55e" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={profileData.github}
                  onChange={(e) => setProfileData(prev => ({ ...prev, github: e.target.value }))}
                  placeholder="https://github.com/username or username"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                <Linkedin size={14} color="#0a66c2" /> LinkedIn Profile URL / Handle
              </label>
              <div style={{ position: 'relative' }}>
                <Linkedin size={15} color="#0a66c2" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={profileData.linkedin}
                  onChange={(e) => setProfileData(prev => ({ ...prev, linkedin: e.target.value }))}
                  placeholder="https://linkedin.com/in/username"
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>
          </div>

          {/* ROW 5: BIO / SUMMARY TEXTAREA */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Candidate Summary & Specialization Bio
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
              placeholder="Write a brief introduction about your interview targets, Machine Learning focus, and DSA background..."
              style={{
                width: '100%',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.85rem',
                color: 'var(--text-main)',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.875rem',
                outline: 'none',
                resize: 'none'
              }}
            />
          </div>

          {/* Submit Action & Complete Logout */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="submit"
                disabled={isSyncingHandles}
                className="btn btn-primary"
                style={{ padding: '0.65rem 1.6rem', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
              >
                {isSyncingHandles ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
                {isSyncingHandles ? 'Saving & Syncing Handles...' : 'Save Academic Profile Updates'}
              </button>

              <button
                type="button"
                onClick={handleCompleteDeviceLogout}
                className="btn btn-secondary"
                style={{
                  padding: '0.65rem 1.35rem',
                  fontSize: '0.875rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  color: 'var(--hard-color)',
                  borderColor: 'rgba(239, 68, 68, 0.35)',
                  background: 'rgba(239, 68, 68, 0.05)'
                }}
              >
                <LogOut size={16} />
                {confirmLogoutMode ? 'Click Again to Confirm Device Logout' : 'Complete Device Logout'}
              </button>
            </div>

            {savedSuccess && (
              <span style={{ fontSize: '0.85rem', color: 'var(--easy-color)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                <CheckCircle2 size={16} /> Profile changes saved & synced to institutional cohort!
              </span>
            )}
          </div>
        </div>
      </form>

      <HistoricalSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        onSync={(slugs) => {
          if (syncLeetCodeData) {
            syncLeetCodeData(slugs);
            setIsSyncModalOpen(false);
          }
        }}
      />
    </div>
  );
}
