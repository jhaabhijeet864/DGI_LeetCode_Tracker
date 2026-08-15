import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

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
  const [authMode, setAuthMode] = useState('login'); // 'login', 'signup'
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Synchronize Supabase Auth Session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    // Fetch initial session safely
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

    // Listen to session changes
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

  // Save session state to localStorage for offline / fallback persistence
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

  // Standard Login
  const login = async (email, password) => {
    setAuthError('');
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
            console.warn('Supabase fetch error during login, creating local session');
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
        console.warn('Supabase login exception caught:', err);
        setIsAuthLoading(false);
        return createLocalUser(email.split('@')[0], email, 'student');
      }
    } else {
      setIsAuthLoading(false);
      const name = email.split('@')[0];
      const assignedRole = email.includes('hod') ? 'org_admin' : email.includes('prof') ? 'professor' : 'student';
      return createLocalUser(name, email, assignedRole);
    }
  };

  // Google OAuth Sign In
  const loginWithGoogle = async () => {
    setAuthError('');
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin
          }
        });
        if (error) {
          setAuthError(error.message);
        }
      } catch (e) {
        guestLogin();
      }
    } else {
      guestLogin();
    }
  };

  // Signup
  const signup = async (name, email, password, assignedRole = 'student') => {
    setAuthError('');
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
            console.warn('Supabase fetch error during signup, creating local session');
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
        console.warn('Supabase signup exception caught:', err);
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
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthError('');
  };

  return (
    <AuthContext.Provider value={{
      user,
      role,
      isAuthenticated: !!user,
      login,
      loginWithGoogle,
      signup,
      guestLogin,
      logout,
      isAuthModalOpen,
      authMode,
      setAuthMode,
      authError,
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
