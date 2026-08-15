import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const AuthContext = createContext(null);
const STORAGE_KEY_AUTH = 'dgi_auth_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AUTH);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login', 'signup'
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Synchronize Supabase Auth Session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    // Fetch initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const mappedUser = {
          id: session.user.id,
          name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
          email: session.user.email,
          createdAt: session.user.created_at
        };
        setUser(mappedUser);
      }
    });

    // Listen to session changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const mappedUser = {
          id: session.user.id,
          name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
          email: session.user.email,
          createdAt: session.user.created_at
        };
        setUser(mappedUser);
      } else if (_event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Save session state to localStorage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEY_AUTH);
      }
    } catch (e) {
      console.error('Error persisting auth session', e);
    }
  }, [user]);

  // Real Supabase Login
  const login = async (email, password) => {
    setAuthError('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      setIsAuthLoading(false);

      if (error) {
        setAuthError(error.message);
        return false;
      }

      if (data.session?.user) {
        const mappedUser = {
          id: data.session.user.id,
          name: data.session.user.user_metadata?.full_name || email.split('@')[0],
          email: email,
          createdAt: data.session.user.created_at
        };
        setUser(mappedUser);
        setIsAuthModalOpen(false);
        return true;
      }
    } else {
      setIsAuthLoading(false);
      const name = email.split('@')[0];
      const newUser = {
        id: 'usr_' + Date.now(),
        name: name.charAt(0).toUpperCase() + name.slice(1),
        email: email,
        createdAt: new Date().toISOString()
      };
      setUser(newUser);
      setIsAuthModalOpen(false);
      return true;
    }
  };

  // Google OAuth Sign In
  const loginWithGoogle = async () => {
    setAuthError('');
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) {
        setAuthError(error.message);
      }
    } else {
      // Fallback guest login
      guestLogin();
    }
  };

  // Real Supabase Signup
  const signup = async (name, email, password) => {
    setAuthError('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name }
        }
      });

      setIsAuthLoading(false);

      if (error) {
        setAuthError(error.message);
        return false;
      }

      if (data.user) {
        const mappedUser = {
          id: data.user.id,
          name: name,
          email: email,
          createdAt: data.user.created_at
        };
        setUser(mappedUser);
        setIsAuthModalOpen(false);
        return true;
      }
    } else {
      setIsAuthLoading(false);
      const newUser = {
        id: 'usr_' + Date.now(),
        name: name,
        email: email,
        createdAt: new Date().toISOString()
      };
      setUser(newUser);
      setIsAuthModalOpen(false);
      return true;
    }
  };

  const guestLogin = () => {
    const guestUser = {
      id: 'usr_guest',
      name: 'Guest Candidate',
      email: 'guest@dgi.com',
      isGuest: true,
      createdAt: new Date().toISOString()
    };
    setUser(guestUser);
    setIsAuthModalOpen(false);
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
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
