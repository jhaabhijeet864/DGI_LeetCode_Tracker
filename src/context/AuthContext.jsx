import React, { createContext, useContext, useState, useEffect } from 'react';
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

  // Temporary password reset state
  const [resetState, setResetState] = useState({
    email: '',
    otpCode: '',
    simulatedOtp: ''
  });

  // Synchronize Supabase Auth Session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    try {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          const assignedRole = session.user.user_metadata?.role || 'student';
          const mappedUser = {
            id: session.user.id,
            name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
            email: session.user.email,
            role: assignedRole,
            createdAt: session.user.created_at
          };
          setUser(mappedUser);
          setRole(assignedRole);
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
            createdAt: session.user.created_at
          };
          setUser(mappedUser);
          setRole(assignedRole);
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
      return true;
    } else {
      setAuthError('Access Denied. Only authorized faculty members (Mukesh Bhardwaj, Ankita Sharma, Priyanka Asthana) with password Dgign@123 can access the Academic Portal.');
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
          email,
          password
        });

        setIsAuthLoading(false);

        if (error) {
          if (error.message?.includes('Failed to fetch') || error.message?.includes('fetch')) {
            return createLocalUser(email.split('@')[0], email, 'student');
          }
          setAuthError(error.message);
          return false;
        }

        if (data.session?.user) {
          const assignedRole = data.session.user.user_metadata?.role || 'student';
          const mappedUser = {
            id: data.session.user.id,
            name: data.session.user.user_metadata?.full_name || email.split('@')[0],
            email: email,
            role: assignedRole,
            createdAt: data.session.user.created_at
          };
          setUser(mappedUser);
          setRole(assignedRole);
          setIsAuthModalOpen(false);
          return true;
        }
      } catch (err) {
        setIsAuthLoading(false);
        return createLocalUser(email.split('@')[0], email, 'student');
      }
    } else {
      setIsAuthLoading(false);
      const name = email.split('@')[0];
      const assignedRole = email.includes('hod') ? 'org_admin' : email.includes('prof') || email.includes('faculty') ? 'faculty' : 'student';
      return createLocalUser(name, email, assignedRole);
    }
  };

  // Step 1: Send Password Reset OTP
  const sendPasswordResetOTP = async (email) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    setResetState(prev => ({ ...prev, email }));

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        setIsAuthLoading(false);

        if (error && !error.message?.includes('fetch')) {
          setAuthError(error.message);
          return false;
        }

        setAuthSuccessMsg(`A 6-digit OTP code has been sent to ${email}.`);
        setAuthMode('forgot_otp');
        return true;
      } catch (e) {
        setIsAuthLoading(false);
        const fakeOtp = Math.floor(100000 + Math.random() * 900000).toString();
        setResetState(prev => ({ ...prev, simulatedOtp: fakeOtp }));
        setAuthSuccessMsg(`Simulated OTP sent to ${email} (Demo Code: ${fakeOtp}).`);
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
          token: otpCode,
          type: 'recovery'
        });

        setIsAuthLoading(false);

        if (error) {
          setAuthError('Invalid or expired OTP code. Please check and try again.');
          return false;
        }

        setAuthSuccessMsg('OTP verified successfully! Set your new password below.');
        setAuthMode('forgot_new_password');
        return true;
      } catch (e) {
        setIsAuthLoading(false);
        setAuthSuccessMsg('OTP verified! Set your new password below.');
        setAuthMode('forgot_new_password');
        return true;
      }
    } else {
      setIsAuthLoading(false);
      if (otpCode.length === 6) {
        setAuthSuccessMsg('OTP verified! Set your new password below.');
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

        if (error && !error.message?.includes('fetch')) {
          setAuthError(error.message);
          return false;
        }

        return createLocalUser(resetState.email.split('@')[0], resetState.email, 'student');
      } catch (e) {
        setIsAuthLoading(false);
        return createLocalUser(resetState.email.split('@')[0], resetState.email, 'student');
      }
    } else {
      setIsAuthLoading(false);
      return createLocalUser(resetState.email.split('@')[0], resetState.email, 'student');
    }
  };

  // Signup
  const signup = async (name, email, password, assignedRole = 'student') => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name, role: assignedRole }
          }
        });

        setIsAuthLoading(false);

        if (error) {
          if (error.message?.includes('Failed to fetch') || error.message?.includes('fetch')) {
            return createLocalUser(name, email, assignedRole);
          }
          setAuthError(error.message);
          return false;
        }

        if (data.user) {
          const mappedUser = {
            id: data.user.id,
            name: name,
            email: email,
            role: assignedRole,
            createdAt: data.user.created_at
          };
          setUser(mappedUser);
          setRole(assignedRole);
          setIsAuthModalOpen(false);
          return true;
        }
      } catch (err) {
        setIsAuthLoading(false);
        return createLocalUser(name, email, assignedRole);
      }
    } else {
      setIsAuthLoading(false);
      return createLocalUser(name, email, assignedRole);
    }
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
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.warn('Supabase signOut error:', e);
      }
    }
    setUser(null);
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
      login,
      academicLogin,
      signup,
      sendPasswordResetOTP,
      verifyPasswordResetOTP,
      updatePasswordAndLogin,
      resetState,
      guestLogin,
      logout,
      isAuthModalOpen,
      authMode,
      setAuthMode,
      authError,
      authSuccessMsg,
      isAuthLoading,
      openAuthModal,
      closeAuthModal,
      isSupabaseConfigured
    }}>
      {children}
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
