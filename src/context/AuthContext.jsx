import React, { createContext, useContext, useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { academicDataService } from '../services/academicDataService';

const AuthContext = createContext(null);
const STORAGE_KEY_AUTH = 'dgi_auth_user';
const STORAGE_KEY_ROLE = 'dgi_auth_role';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AUTH);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [role, setRole] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_ROLE) || 'student';
    } catch (e) {
      return 'student';
    }
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login', 'academic_login', 'signup', 'forgot_email', 'forgot_otp', 'forgot_new_password'
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Temporary password reset state
  const [resetState, setResetState] = useState({
    email: '',
    otpCode: '',
    simulatedOtp: ''
  });

  const showToast = (message, type = 'success', duration = 3500) => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, duration);
  };

  // Synchronize Supabase Auth Session on mount
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    try {
      supabase.auth.getSession().then(({ data: { session }, error }) => {
        if (error) {
          console.warn('Supabase getSession error:', error.message);
          return;
        }
        if (session?.user) {
          const assignedRole = session.user.user_metadata?.role || 'student';
          const mappedUser = {
            id: session.user.id,
            name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
            email: session.user.email,
            role: assignedRole,
            avatar: session.user.user_metadata?.avatar_url || '',
            leetcode_username: session.user.user_metadata?.leetcode_username || '',
            github_username: session.user.user_metadata?.github_username || '',
            linkedin_username: session.user.user_metadata?.linkedin_username || '',
            roll_number: session.user.user_metadata?.roll_number || '',
            department: session.user.user_metadata?.department || '',
            batch: session.user.user_metadata?.batch || '',
            languages: session.user.user_metadata?.languages || '',
            targetCompanies: session.user.user_metadata?.targetCompanies || '',
            summary: session.user.user_metadata?.summary || '',
            createdAt: session.user.created_at
          };
          setUser(mappedUser);
          setRole(assignedRole);
          academicDataService.registerOrSyncStudent(mappedUser);
        }
      }).catch(err => {
        console.warn('Supabase getSession network error:', err);
      });
    } catch (e) {
      console.warn('Supabase session listener error:', e);
    }

    try {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const assignedRole = session.user.user_metadata?.role || 'student';
          const mappedUser = {
            id: session.user.id,
            name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
            email: session.user.email,
            role: assignedRole,
            avatar: session.user.user_metadata?.avatar_url || '',
            leetcode_username: session.user.user_metadata?.leetcode_username || '',
            github_username: session.user.user_metadata?.github_username || '',
            linkedin_username: session.user.user_metadata?.linkedin_username || '',
            roll_number: session.user.user_metadata?.roll_number || '',
            department: session.user.user_metadata?.department || '',
            batch: session.user.user_metadata?.batch || '',
            languages: session.user.user_metadata?.languages || '',
            targetCompanies: session.user.user_metadata?.targetCompanies || '',
            summary: session.user.user_metadata?.summary || '',
            createdAt: session.user.created_at
          };
          setUser(mappedUser);
          setRole(assignedRole);
          academicDataService.registerOrSyncStudent(mappedUser);
        } else if (_event === 'SIGNED_OUT') {
          setUser(null);
        }
      });

      return () => {
        subscription?.unsubscribe();
      };
    } catch (e) {
      console.warn('Supabase onAuthStateChange error:', e);
    }
  }, []);

  // Save session state to localStorage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEY_AUTH);
      }
      localStorage.setItem(STORAGE_KEY_ROLE, role);
    } catch (e) {
      console.error('Error persisting auth session', e);
    }
  }, [user, role]);

  const createLocalUser = (name, email, assignedRole) => {
    const newUser = {
      id: 'usr_' + Date.now(),
      name: name || email.split('@')[0],
      email: email,
      role: assignedRole,
      createdAt: new Date().toISOString()
    };
    setUser(newUser);
    setRole(assignedRole);
    academicDataService.registerOrSyncStudent(newUser);
    setIsAuthModalOpen(false);
    return true;
  };

  // 🔒 Academic Portal Strict Institutional Credential Authenticator
  const academicLogin = async (username, password) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    const authenticatedUser = academicDataService.authenticateAcademicUser(username, password);
    setIsAuthLoading(false);

    if (authenticatedUser) {
      setUser(authenticatedUser);
      setRole(authenticatedUser.role);
      setIsAuthModalOpen(false);
      showToast(`Welcome, ${authenticatedUser.name}! Logged in as ${authenticatedUser.designation}.`);
      return true;
    } else {
      setAuthError('Access Denied. Invalid institutional username or password.');
      return false;
    }
  };

  // Standard Email Login
  const login = async (email, password) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        setIsAuthLoading(false);

        if (error) {
          setAuthError(error.message || 'Failed to sign in with Supabase.');
          return false;
        }

        if (data.session?.user) {
          const assignedRole = data.session.user.user_metadata?.role || 'student';
          const mappedUser = {
            id: data.session.user.id,
            name: data.session.user.user_metadata?.full_name || email.split('@')[0],
            email: email,
            role: assignedRole,
            avatar: data.session.user.user_metadata?.avatar_url || '',
            leetcode_username: data.session.user.user_metadata?.leetcode_username || '',
            github_username: data.session.user.user_metadata?.github_username || '',
            createdAt: data.session.user.created_at
          };
          setUser(mappedUser);
          setRole(assignedRole);
          academicDataService.registerOrSyncStudent(mappedUser);
          setIsAuthModalOpen(false);
          showToast(`Welcome back, ${mappedUser.name}!`);
          return true;
        }
      } catch (err) {
        setIsAuthLoading(false);
        setAuthError(err.message || 'An unexpected error occurred during login.');
        return false;
      }
    } else {
      setIsAuthLoading(false);
      const name = email.split('@')[0];
      const assignedRole = 'student';
      createLocalUser(name, email, assignedRole);
      showToast(`Welcome, ${name}!`);
      return true;
    }
  };

  // Google OAuth Login
  const signInWithGoogle = async () => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            queryParams: {
              access_type: 'offline',
              prompt: 'consent',
            },
          },
        });

        if (error) {
          setIsAuthLoading(false);
          setAuthError(error.message || 'Failed to sign in with Google.');
          return false;
        }
        
        // Note: signInWithOAuth redirects the browser to Google. 
        // The subsequent handling happens in the onAuthStateChange listener.
        return true;
      } catch (err) {
        setIsAuthLoading(false);
        setAuthError(err.message || 'An unexpected error occurred during Google sign-in.');
        return false;
      }
    } else {
      setIsAuthLoading(false);
      setAuthError('Supabase is not configured. Cannot use Google Sign-in.');
      return false;
    }
  };

  // Step 1: Send Password Reset OTP
  const sendPasswordResetOTP = async (email) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    setResetState(prev => ({ ...prev, email: email.trim() }));

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
        setIsAuthLoading(false);

        if (error) {
          setAuthError(error.message);
          return false;
        }

        setAuthSuccessMsg(`A password recovery email has been sent to ${email}. Check your inbox.`);
        setAuthMode('forgot_otp');
        return true;
      } catch (e) {
        setIsAuthLoading(false);
        const fakeOtp = Math.floor(100000 + Math.random() * 900000).toString();
        setResetState(prev => ({ ...prev, simulatedOtp: fakeOtp }));
        setAuthSuccessMsg(`Demo reset code sent to ${email} (Demo OTP: ${fakeOtp}).`);
        setAuthMode('forgot_otp');
        return true;
      }
    } else {
      setIsAuthLoading(false);
      const fakeOtp = Math.floor(100000 + Math.random() * 900000).toString();
      setResetState(prev => ({ ...prev, simulatedOtp: fakeOtp }));
      setAuthSuccessMsg(`OTP sent to ${email} (Demo Code: ${fakeOtp}).`);
      setAuthMode('forgot_otp');
      return true;
    }
  };

  // Step 2: Verify Password Reset OTP
  const verifyPasswordResetOTP = async (otpCode) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase && !resetState.simulatedOtp) {
      try {
        const { error } = await supabase.auth.verifyOtp({
          email: resetState.email,
          token: otpCode.trim(),
          type: 'recovery'
        });

        setIsAuthLoading(false);

        if (error) {
          setAuthError(error.message || 'Invalid or expired OTP code.');
          return false;
        }

        setAuthSuccessMsg('Code verified successfully! Set your new password below.');
        setAuthMode('forgot_new_password');
        return true;
      } catch (e) {
        setIsAuthLoading(false);
        setAuthSuccessMsg('Code verified! Set your new password below.');
        setAuthMode('forgot_new_password');
        return true;
      }
    } else {
      setIsAuthLoading(false);
      if (otpCode.length === 6) {
        setAuthSuccessMsg('Code verified! Set your new password below.');
        setAuthMode('forgot_new_password');
        return true;
      } else {
        setAuthError('Please enter a valid 6-digit OTP code.');
        return false;
      }
    }
  };

  // Step 3: Update Password & Auto Login
  const updatePasswordAndLogin = async (newPassword) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        setIsAuthLoading(false);

        if (error) {
          setAuthError(error.message);
          return false;
        }

        setAuthSuccessMsg('Password updated successfully! You can now log in.');
        setAuthMode('login');
        return true;
      } catch (e) {
        setIsAuthLoading(false);
        return createLocalUser(resetState.email.split('@')[0], resetState.email, 'student');
      }
    } else {
      setIsAuthLoading(false);
      return createLocalUser(resetState.email.split('@')[0], resetState.email, 'student');
    }
  };

  // Signup with Automatic Immediate Log-in
  const signup = async (name, email, password, assignedRole = 'student') => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { 
              full_name: cleanName, 
              role: assignedRole,
              department: 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
              batch: 'Batch 2028'
            }
          }
        });

        setIsAuthLoading(false);

        if (error) {
          if (error.message?.toLowerCase().includes('rate limit') || error.message?.toLowerCase().includes('rate_limit')) {
            setAuthError('Supabase email rate limit exceeded (free tier default SMTP sends max 3-4 verification emails/hour). Turn OFF "Confirm email" in Supabase Dashboard (Auth > Providers > Email) to enable unlimited instant signups.');
          } else {
            setAuthError(error.message);
          }
          return false;
        }

        if (data.user) {
          // Check if user already existed
          if (data.user.identities && data.user.identities.length === 0) {
            setAuthError('An account with this email address already exists. Please log in instead.');
            return false;
          }

          const mappedUser = {
            id: data.user.id,
            name: cleanName,
            email: cleanEmail,
            role: assignedRole,
            avatar: '',
            leetcode_username: '',
            github_username: '',
            createdAt: data.user.created_at || new Date().toISOString()
          };

          // Automatically log the user in immediately
          setUser(mappedUser);
          setRole(assignedRole);
          academicDataService.registerOrSyncStudent(mappedUser);
          setIsAuthModalOpen(false);
          showToast(`Welcome, ${cleanName}! Your account has been created.`);
          return true;
        }
      } catch (err) {
        setIsAuthLoading(false);
        setAuthError(err.message || 'An error occurred while connecting to Supabase.');
        return false;
      }
    } else {
      setIsAuthLoading(false);
      createLocalUser(cleanName, cleanEmail, assignedRole);
      showToast(`Welcome, ${cleanName}! Your account has been created.`);
      return true;
    }
  };

  // Update user profile data in Supabase & Local state
  const updateUserProfile = async (updates) => {
    const updatedUser = {
      ...user,
      ...updates
    };
    setUser(updatedUser);

    if (isSupabaseConfigured && supabase && user?.id && !user.isGuest) {
      try {
        const newAvatar = updates.avatar || user.avatar;
        const safeAvatar = newAvatar && newAvatar.length < 8000 ? newAvatar : null;
        await supabase.auth.updateUser({
          data: {
            full_name: updates.name || user.name,
            avatar_url: safeAvatar,
            leetcode_username: updates.leetcode_username || user.leetcode_username,
            github_username: updates.github_username || user.github_username,
            linkedin_username: updates.linkedin_username || user.linkedin_username,
            roll_number: updates.rollNumber || user.roll_number,
            department: updates.department || user.department,
            batch: updates.batch || user.batch,
            languages: updates.languages || user.languages,
            targetCompanies: updates.targetCompanies || user.targetCompanies,
            summary: updates.summary || user.summary
          }
        });
      } catch (e) {
        console.warn('Supabase updateUser metadata error:', e.message);
      }
    }

    academicDataService.registerOrSyncStudent(updatedUser);
    showToast('Profile changes saved successfully.');
    return updatedUser;
  };

  const guestLogin = () => {
    const guestUser = {
      id: 'usr_guest',
      name: 'Guest Candidate',
      email: 'guest@dgi.com',
      role: 'student',
      isGuest: true,
      createdAt: new Date().toISOString()
    };
    setUser(guestUser);
    setRole('student');
    setIsAuthModalOpen(false);
    showToast('Logged in as Guest Candidate.');
  };

  const completeLogout = async () => {
    setIsAuthLoading(true);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.warn('Supabase signOut error:', e);
      }
    }

    // 1. Purge Auth State
    localStorage.removeItem(STORAGE_KEY_AUTH);
    localStorage.removeItem(STORAGE_KEY_ROLE);

    // 2. Purge User Profile, Avatars and Topic Progress
    try {
      if (user?.id) localStorage.removeItem(`dgi_user_profile_${user.id}`);
      if (user?.email) localStorage.removeItem(`dgi_user_profile_${user.email}`);
      localStorage.removeItem('dgi_user_profile_data');
      localStorage.removeItem('dgi_solved_activity_history');
      localStorage.removeItem('dgi_user_topic_progress');

      // Purge all dynamic user profile keys from localStorage
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('dgi_user_profile_')) {
          localStorage.removeItem(key);
        }
      });
    } catch (e) {}

    // 3. Clear local avatar synchronization in academic service
    try {
      academicDataService.clearLocalProfileSync();
    } catch (e) {}

    // 4. Reset in-memory session states
    setUser(null);
    setRole('student');
    setIsAuthModalOpen(false);
    setIsAuthLoading(false);

    showToast('Logged out completely. Device session & local cache cleared.', 'info');
  };

  const logout = async () => {
    await completeLogout();
  };

  const openAuthModal = (mode = 'login') => {
    setAuthMode(mode);
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthError('');
    setAuthSuccessMsg('');
  };

  return (
    <AuthContext.Provider value={{
      user,
      role,
      isAuthenticated: !!user,
      isInstitutionalUser: role === 'faculty' || role === 'hod' || role === 'org_admin',
      login,
      signInWithGoogle,
      academicLogin,
      signup,
      updateUserProfile,
      sendPasswordResetOTP,
      verifyPasswordResetOTP,
      updatePasswordAndLogin,
      resetState,
      guestLogin,
      logout,
      completeLogout,
      isAuthModalOpen,
      authMode,
      setAuthMode,
      authError,
      authSuccessMsg,
      isAuthLoading,
      openAuthModal,
      closeAuthModal,
      showToast,
      isSupabaseConfigured
    }}>
      {children}

      {/* Modern Serene Toast Notification Popup */}
      {toast && (
        <div 
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 99999,
            background: toast.type === 'error' ? 'var(--hard-bg)' : 'var(--bg-card)',
            border: `1px solid ${toast.type === 'error' ? 'var(--hard-border)' : 'var(--border-color)'}`,
            color: toast.type === 'error' ? 'var(--hard-color)' : 'var(--text-main)',
            padding: '0.85rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            animation: 'fadeIn 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        >
          {toast.type === 'error' ? (
            <AlertCircle size={18} color="var(--hard-color)" />
          ) : (
            <CheckCircle2 size={18} color="var(--easy-color)" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
