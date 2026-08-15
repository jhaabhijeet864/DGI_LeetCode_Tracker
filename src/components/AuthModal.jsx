import React, { useState } from 'react';
import { X, Lock, Mail, User, Key, UserCheck, AlertCircle, CheckCircle2, ShieldAlert, ArrowLeft, GraduationCap, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthModal() {
  const { 
    isAuthModalOpen, closeAuthModal, authMode, setAuthMode, 
    login, academicLogin, signup, guestLogin, sendPasswordResetOTP, verifyPasswordResetOTP, updatePasswordAndLogin,
    authError, authSuccessMsg, isAuthLoading, resetState 
  } = useAuth();

  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
    if (!name || !email || !password) {
      setLocalError('Please fill in all required fields.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }
    await signup(name, email, password);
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
    if (password.length < 6) {
      setLocalError('New password must be at least 6 characters long.');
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
      padding: '1.5rem'
    }}>
      <div className="glass-card animate-fade-in" style={{
        width: '100%',
        maxWidth: '430px',
        padding: '2rem',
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
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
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
              <GraduationCap size={22} color="var(--text-main)" />
            ) : (
              <Lock size={20} color="var(--text-main)" />
            )}
          </div>

          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
            {authMode === 'academic_login' && 'Institutional Portal Login'}
            {authMode === 'login' && 'Log In to Account'}
            {authMode === 'signup' && 'Create Free Account'}
            {authMode === 'forgot_email' && 'Reset Your Password'}
            {authMode === 'forgot_otp' && 'Verify 6-Digit OTP Code'}
            {authMode === 'forgot_new_password' && 'Set New Password'}
          </h2>

          {authMode === 'academic_login' && (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
              Authorized Department Access Only • Password: <strong>Dgign@123</strong>
            </p>
          )}
        </div>

        {/* Auth Mode Navigation Tabs (Visible only during standard Login / Signup) */}
        {(authMode === 'login' || authMode === 'signup') && (
          <div style={{
            display: 'flex',
            gap: '0.35rem',
            background: 'var(--bg-secondary)',
            padding: '0.25rem',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1.1rem'
          }}>
            <button
              onClick={() => { setAuthMode('login'); setLocalError(''); }}
              className={`btn ${authMode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '0.45rem', fontSize: '0.825rem' }}
            >
              Log In
            </button>
            <button
              onClick={() => { setAuthMode('signup'); setLocalError(''); }}
              className={`btn ${authMode === 'signup' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '0.45rem', fontSize: '0.825rem' }}
            >
              Sign Up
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
            <AlertCircle size={15} />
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
            <CheckCircle2 size={15} />
            <span>{authSuccessMsg}</span>
          </div>
        )}

        {/* FORM ACADEMIC PORTAL: USERNAME + PASSWORD ONLY (NO SIGN UP) */}
        {authMode === 'academic_login' && (
          <form onSubmit={handleAcademicLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Authorized Institutional Username
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="e.g. Mukesh Bhardwaj or mukesh_bhardwaj"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <Key size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  placeholder="Dgign@123"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            {/* Authorized Faculty Selectors (Click to fill) */}
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.65rem',
              fontSize: '0.725rem',
              color: 'var(--text-muted)'
            }}>
              <div style={{ fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-main)' }}>
                Authorized Member Logins (Click to autofill):
              </div>
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => { setUsername('mukesh_bhardwaj'); setPassword('Dgign@123'); }}
                  className="badge badge-neutral"
                  style={{ cursor: 'pointer' }}
                >
                  Mukesh Bhardwaj (Faculty)
                </button>
                <button
                  type="button"
                  onClick={() => { setUsername('ankita_sharma'); setPassword('Dgign@123'); }}
                  className="badge badge-neutral"
                  style={{ cursor: 'pointer' }}
                >
                  Ankita Sharma (Faculty)
                </button>
                <button
                  type="button"
                  onClick={() => { setUsername('priyanka_asthana'); setPassword('Dgign@123'); }}
                  className="badge badge-neutral"
                  style={{ cursor: 'pointer' }}
                >
                  Priyanka Asthana (HOD)
                </button>
              </div>
            </div>

            <button type="submit" disabled={isAuthLoading} className="btn btn-primary" style={{ padding: '0.65rem', marginTop: '0.3rem', fontSize: '0.875rem' }}>
              {isAuthLoading ? 'Authenticating...' : 'Log In to Academic Portal'}
            </button>
          </form>
        )}

        {/* FORM 1: LOG IN */}
        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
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
                    fontWeight: 600,
                    transition: 'color 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-main)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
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

        {/* FORM 2: SIGN UP */}
        {authMode === 'signup' && (
          <form onSubmit={handleSignupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Full Name
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-search"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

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
                <span style={{ fontSize: '0.675rem', color: password.length > 0 && password.length < 6 ? 'var(--hard-color)' : 'var(--text-dim)' }}>
                  Must be 6+ characters
                </span>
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
              {isAuthLoading ? 'Creating Account...' : 'Create Account'}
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
              margin: '1.1rem 0',
              color: 'var(--text-dim)',
              fontSize: '0.725rem'
            }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
              <span>OR</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
            </div>

            {/* Quick Guest Access */}
            <button
              onClick={guestLogin}
              className="btn btn-secondary"
              style={{ width: '100%', padding: '0.55rem', fontSize: '0.825rem' }}
            >
              <UserCheck size={15} />
              Quick Guest Access
            </button>
          </>
        )}
      </div>
    </div>
  );
}
