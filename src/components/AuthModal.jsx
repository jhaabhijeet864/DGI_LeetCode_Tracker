import React, { useState } from 'react';
import {
  X, Lock, Mail, User, Key, UserCheck, AlertCircle, CheckCircle2,
  ArrowLeft, GraduationCap, Hash, Code2, GitBranch
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthModal() {
  const {
    isAuthModalOpen, closeAuthModal, authMode, setAuthMode,
    login, signInWithGoogle, academicLogin, signup, guestLogin,
    sendPasswordResetOTP, verifyPasswordResetOTP, updatePasswordAndLogin,
    authError, authSuccessMsg, isAuthLoading, resetState
  } = useAuth();

  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [batch, setBatch] = useState('Batch 2028');
  const [department, setDepartment] = useState('Department of Artificial Intelligence & Machine Learning (AI & ML)');
  const [leetcodeUsername, setLeetcodeUsername] = useState('');
  const [githubUsername, setGithubUsername] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [localError, setLocalError] = useState('');

  if (!isAuthModalOpen) return null;

  const displayError = localError || authError;

  const handleAcademicLoginSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!username || !password) {
      setLocalError('Please enter your institutional Username and Password.');
      return;
    }
    await academicLogin(username, password);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!email || !password) {
      setLocalError('Please enter both email and password.');
      return;
    }
    await login(email, password);
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!name.trim() || !email.trim() || !password) {
      setLocalError('Please fill in your Full Name, Email, and Password.');
      return;
    }
    if (!rollNumber.trim()) {
      setLocalError('Please enter your University / Institutional Roll Number.');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }
    await signup(name, email, password, 'student', {
      roll_number: rollNumber.trim().toUpperCase(),
      batch,
      department,
      leetcode_username: leetcodeUsername.trim().replace(/^https?:\/\/(www\.)?leetcode\.com\/(u\/)?/i, '').replace(/\/$/, ''),
      github_username: githubUsername.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/$/, '')
    });
  };

  const handleSendOtpSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!email) {
      setLocalError('Please enter your registered email address.');
      return;
    }
    await sendPasswordResetOTP(email);
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!otpCode || otpCode.length < 6) {
      setLocalError('Please enter the 6-digit OTP code.');
      return;
    }
    await verifyPasswordResetOTP(otpCode);
  };

  const handleUpdatePasswordSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!password || !confirmPassword) {
      setLocalError('Please fill in both password fields.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match. Please verify.');
      return;
    }
    if (password.length < 8) {
      setLocalError('New password must be at least 8 characters long.');
      return;
    }
    await updatePasswordAndLogin(password);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(12px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.25rem',
      overflowY: 'auto'
    }}>
      <div className="glass-card animate-fade-in" style={{
        width: '100%',
        maxWidth: authMode === 'signup' ? '480px' : '430px',
        maxHeight: '92vh',
        overflowY: 'auto',
        padding: '1.85rem',
        borderRadius: 'var(--radius-lg)',
        position: 'relative',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.6)',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)'
      }}>
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          style={{
            position: 'absolute',
            top: '1.1rem',
            right: '1.1rem',
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '0.25rem'
          }}
        >
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.1rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '10px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '0.65rem'
          }}>
            {authMode === 'academic_login' ? (
              <GraduationCap size={22} color="#f97316" />
            ) : (
              <Lock size={20} color="var(--text-main)" />
            )}
          </div>

          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
            {authMode === 'academic_login' && 'Faculty & H.O.D. Portal Login'}
            {authMode === 'login' && 'Log In to Account'}
            {authMode === 'signup' && 'Student & Organization Sign-Up'}
            {authMode === 'forgot_email' && 'Reset Your Password'}
            {authMode === 'forgot_otp' && 'Verify 6-Digit OTP Code'}
            {authMode === 'forgot_new_password' && 'Set New Password'}
          </h2>

          <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Department of Artificial Intelligence & Machine Learning (DGI)
          </p>
        </div>

        {/* Auth Mode Navigation Tabs */}
        {(authMode === 'login' || authMode === 'signup' || authMode === 'academic_login') && (
          <div style={{
            display: 'flex',
            gap: '0.3rem',
            background: 'var(--bg-secondary)',
            padding: '0.25rem',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1.1rem'
          }}>
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setLocalError(''); }}
              className={`btn ${authMode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '0.45rem', fontSize: '0.775rem' }}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('signup'); setLocalError(''); }}
              className={`btn ${authMode === 'signup' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '0.45rem', fontSize: '0.775rem' }}
            >
              Cohort Sign Up
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('academic_login'); setLocalError(''); }}
              className={`btn ${authMode === 'academic_login' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '0.45rem', fontSize: '0.775rem' }}
            >
              Faculty / H.O.D.
            </button>
          </div>
        )}

        {/* Status Banners */}
        {displayError && (
          <div style={{
            padding: '0.55rem 0.75rem',
            background: 'var(--hard-bg)',
            border: '1px solid var(--hard-border)',
            color: 'var(--hard-color)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.8rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}>
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{displayError}</span>
          </div>
        )}

        {authSuccessMsg && (
          <div style={{
            padding: '0.55rem 0.75rem',
            background: 'var(--easy-bg)',
            border: '1px solid var(--easy-border)',
            color: 'var(--easy-color)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.8rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}>
            <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
            <span>{authSuccessMsg}</span>
          </div>
        )}

        {/* FORM ACADEMIC PORTAL: FACULTY & HOD LOGIN */}
        {authMode === 'academic_login' && (
          <form onSubmit={handleAcademicLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Faculty / H.O.D. Username or Email
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="e.g. priyanka_asthana or mukesh_bhardwaj"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Institutional Passcode
              </label>
              <div style={{ position: 'relative' }}>
                <Key size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <button type="submit" disabled={isAuthLoading} className="btn btn-primary" style={{ padding: '0.65rem', marginTop: '0.3rem', fontSize: '0.875rem' }}>
              {isAuthLoading ? 'Authenticating...' : 'Log In to Faculty / H.O.D. Portal'}
            </button>
          </form>
        )}

        {/* FORM 1: STUDENT / STANDARD LOG IN */}
        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Email Address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => { setAuthMode('forgot_email'); setLocalError(''); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    fontSize: '0.725rem',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  Forgot Password?
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <Key size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <button type="submit" disabled={isAuthLoading} className="btn btn-primary" style={{ padding: '0.65rem', marginTop: '0.3rem', fontSize: '0.875rem' }}>
              {isAuthLoading ? 'Authenticating...' : 'Log In'}
            </button>
          </form>
        )}

        {/* FORM 2: UNLOCKED ORGANIZATION & AIML COHORT SIGN UP */}
        {authMode === 'signup' && (
          <form onSubmit={handleSignupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  Full Name *
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-search"
                    style={{ paddingLeft: '2.2rem', fontSize: '0.8rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  University Roll No. *
                </label>
                <div style={{ position: 'relative' }}>
                  <Hash size={14} color="#f97316" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    placeholder="2028-AIML-042"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    className="input-search"
                    style={{ paddingLeft: '2.2rem', fontSize: '0.8rem', fontFamily: 'monospace', fontWeight: 700 }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  Branch / Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '0.65rem', fontSize: '0.775rem', cursor: 'pointer' }}
                >
                  <option value="Department of Artificial Intelligence & Machine Learning (AI & ML)">AI & ML Department</option>
                  <option value="Department of Computer Science & Engineering (CSE)">CSE Department</option>
                  <option value="Department of Information Technology (IT)">IT Department</option>
                  <option value="Department of Electronics & Communication (ECE)">ECE Department</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  Batch Cohort
                </label>
                <select
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '0.65rem', fontSize: '0.775rem', cursor: 'pointer' }}
                >
                  <option value="Batch 2028">Batch 2028</option>
                  <option value="Batch 2027">Batch 2027</option>
                  <option value="Batch 2029">Batch 2029</option>
                  <option value="Batch 2030">Batch 2030</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  LeetCode Username
                </label>
                <div style={{ position: 'relative' }}>
                  <Code2 size={14} color="#f97316" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    placeholder="leetcode_handle"
                    value={leetcodeUsername}
                    onChange={(e) => setLeetcodeUsername(e.target.value)}
                    className="input-search"
                    style={{ paddingLeft: '2.2rem', fontSize: '0.8rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  GitHub Username
                </label>
                <div style={{ position: 'relative' }}>
                  <GitBranch size={14} color="#22c55e" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    placeholder="github_handle"
                    value={githubUsername}
                    onChange={(e) => setGithubUsername(e.target.value)}
                    className="input-search"
                    style={{ paddingLeft: '2.2rem', fontSize: '0.8rem' }}
                  />
                </div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                Email Address *
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="email"
                  placeholder="student@dronacharya.info or personal email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.2rem', fontSize: '0.8rem' }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <label style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Password *
                </label>
                <span style={{ fontSize: '0.675rem', color: password.length > 0 && password.length < 8 ? 'var(--hard-color)' : 'var(--text-dim)' }}>
                  Must be 8+ characters
                </span>
              </div>
              <div style={{ position: 'relative' }}>
                <Key size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.2rem', fontSize: '0.8rem' }}
                />
              </div>
            </div>

            <button type="submit" disabled={isAuthLoading} className="btn btn-primary" style={{ padding: '0.65rem', marginTop: '0.2rem', fontSize: '0.85rem' }}>
              {isAuthLoading ? 'Enrolling in Cohort...' : 'Create Account & Join AIML Cohort'}
            </button>
          </form>
        )}

        {/* FORM 3: FORGOT PASSWORD - STEP 1 EMAIL */}
        {authMode === 'forgot_email' && (
          <form onSubmit={handleSendOtpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
              Enter your registered email address below. We will send a 6-digit OTP verification code to reset your password.
            </p>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Registered Email Address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <button type="submit" disabled={isAuthLoading} className="btn btn-primary" style={{ padding: '0.65rem', marginTop: '0.3rem', fontSize: '0.875rem' }}>
              {isAuthLoading ? 'Sending Code...' : 'Send Reset OTP Code'}
            </button>

            <button
              type="button"
              onClick={() => { setAuthMode('login'); setLocalError(''); }}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.775rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', marginTop: '0.5rem' }}
            >
              <ArrowLeft size={14} /> Back to Sign In
            </button>
          </form>
        )}

        {/* FORM 4: FORGOT PASSWORD - STEP 2 ENTER OTP */}
        {authMode === 'forgot_otp' && (
          <form onSubmit={handleVerifyOtpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
              Enter the 6-digit OTP code sent to <strong>{resetState.email || email}</strong>.
            </p>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                6-Digit OTP Code
              </label>
              <div style={{ position: 'relative' }}>
                <Key size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem', letterSpacing: '0.25em', fontWeight: 700 }}
                />
              </div>
            </div>

            <button type="submit" disabled={isAuthLoading} className="btn btn-primary" style={{ padding: '0.65rem', marginTop: '0.3rem', fontSize: '0.875rem' }}>
              {isAuthLoading ? 'Verifying...' : 'Verify OTP Code'}
            </button>

            <button
              type="button"
              onClick={() => { setAuthMode('forgot_email'); setLocalError(''); }}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.775rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', marginTop: '0.5rem' }}
            >
              <ArrowLeft size={14} /> Change Email
            </button>
          </form>
        )}

        {/* FORM 5: FORGOT PASSWORD - STEP 3 NEW PASSWORD */}
        {authMode === 'forgot_new_password' && (
          <form onSubmit={handleUpdatePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
              Enter and confirm your new password below.
            </p>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                New Password
              </label>
              <div style={{ position: 'relative' }}>
                <Key size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Confirm New Password
              </label>
              <div style={{ position: 'relative' }}>
                <Key size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <button type="submit" disabled={isAuthLoading} className="btn btn-primary" style={{ padding: '0.65rem', marginTop: '0.3rem', fontSize: '0.875rem' }}>
              {isAuthLoading ? 'Updating Password...' : 'Update Password & Log In'}
            </button>
          </form>
        )}

        {(authMode === 'login' || authMode === 'signup') && (
          <>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              margin: '0.9rem 0',
              color: 'var(--text-dim)',
              fontSize: '0.725rem'
            }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
              <span>OR</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={guestLogin}
                className="btn btn-secondary"
                style={{ width: '100%', padding: '0.5rem', fontSize: '0.775rem' }}
              >
                <UserCheck size={14} />
                Guest Access
              </button>

              <button
                type="button"
                onClick={signInWithGoogle}
                className="btn btn-secondary"
                style={{ width: '100%', padding: '0.5rem', fontSize: '0.775rem' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25C22.56 11.47 22.49 10.73 22.37 10H12V14.26H17.92C17.67 15.63 16.89 16.78 15.75 17.55V20.3H19.32C21.41 18.37 22.56 15.57 22.56 12.25Z" fill="#4285F4"/>
                  <path d="M12 23C14.97 23 17.47 22.02 19.32 20.3L15.75 17.55C14.75 18.23 13.48 18.63 12 18.63C9.13 18.63 6.69 16.69 5.81 14.1H2.13V16.94C3.96 20.57 7.7 23 12 23Z" fill="#34A853"/>
                  <path d="M5.81 14.1C5.58 13.43 5.46 12.72 5.46 12C5.46 11.28 5.58 10.57 5.81 9.9V7.06H2.13C1.37 8.57 0.94 10.24 0.94 12C0.94 13.76 1.37 15.43 2.13 16.94L5.81 14.1Z" fill="#FBBC05"/>
                  <path d="M12 5.37C13.62 5.37 15.07 5.93 16.21 7.02L19.39 3.84C17.47 2.05 14.97 1 12 1C7.7 1 3.96 3.43 2.13 7.06L5.81 9.9C6.69 7.31 9.13 5.37 12 5.37Z" fill="#EA4335"/>
                </svg>
                Google Sign-In
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
