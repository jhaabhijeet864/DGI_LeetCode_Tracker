import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { academicDataService } from '../services/academicDataService';

const AuthContext = createContext(null);
const STORAGE_KEY_AUTH = 'dgi_auth_user';
const STORAGE_KEY_ROLE = 'dgi_auth_role';
const STAFF_ROLES = ['faculty', 'professor', 'hod', 'org_admin', 'superadmin'];

function mapSupabaseSessionUser(sessionUser) {
  // Never trust client-writable user_metadata.role for staff privileges; default to 'student' unless app_metadata sets a role
  const appRole = sessionUser.app_metadata?.role;
  const assignedRole = appRole || 'student';
  return {
    id: sessionUser.id,
    name: sessionUser.user_metadata?.full_name || sessionUser.email?.split('@')[0] || 'Candidate',
    email: sessionUser.email,
    role: assignedRole,
    avatar: sessionUser.user_metadata?.avatar_url || '',
    leetcode_username: sessionUser.user_metadata?.leetcode_username || '',
    github_username: sessionUser.user_metadata?.github_username || '',
    linkedin_username: sessionUser.user_metadata?.linkedin_username || '',
    roll_number: sessionUser.user_metadata?.roll_number || '',
    department: sessionUser.user_metadata?.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
    batch: sessionUser.user_metadata?.batch || 'Batch 2028',
    languages: sessionUser.user_metadata?.languages || '',
    targetCompanies: sessionUser.user_metadata?.targetCompanies || '',
    summary: sessionUser.user_metadata?.summary || '',
    createdAt: sessionUser.created_at
  };
}

async function resolveSupabaseUserWithRole(sessionUser, options = {}) {
  const { preferMetadataFields = false } = options;
  const baseUser = mapSupabaseSessionUser(sessionUser);
  if (!isSupabaseConfigured || !supabase || !sessionUser?.id) {
    return { user: { ...baseUser, role: 'student' }, isProfileBacked: false };
  }

  try {
    const { data: profileRow, error } = await supabase
      .from('academic_profiles')
      .select('role, full_name, department_name, batch_name, roll_number, leetcode_username, github_username, linkedin_username, avatar_url')
      .eq('user_id', sessionUser.id)
      .maybeSingle();

    if (!error && profileRow) {
      const meta = sessionUser.user_metadata || {};
      const pickEditable = (metaHasKey, metaVal, profileVal) => {
        if (preferMetadataFields && metaHasKey) {
          return metaVal ?? '';
        }
        return profileVal ?? metaVal ?? '';
      };

      const dbRole = profileRow.role;
      const appMetaRole = sessionUser.app_metadata?.role;
      const effectiveRole = STAFF_ROLES.includes(dbRole)
        ? dbRole
        : (STAFF_ROLES.includes(appMetaRole) ? appMetaRole : (dbRole || 'student'));

      // If server-only app_metadata grants staff role but academic_profiles still has non-staff role ('student'), synchronize academic_profiles
      if (STAFF_ROLES.includes(appMetaRole) && !STAFF_ROLES.includes(dbRole)) {
        try {
          await supabase
            .from('academic_profiles')
            .update({ role: appMetaRole, updated_at: new Date().toISOString() })
            .eq('user_id', sessionUser.id);
        } catch (e) {}
      }

      return {
        user: {
          ...baseUser,
          role: effectiveRole,
          name: preferMetadataFields && meta.full_name ? baseUser.name : (profileRow.full_name || baseUser.name),
          department: preferMetadataFields && meta.department ? baseUser.department : (profileRow.department_name || baseUser.department),
          batch: preferMetadataFields && meta.batch ? baseUser.batch : (profileRow.batch_name || baseUser.batch),
          roll_number: preferMetadataFields && meta.roll_number ? baseUser.roll_number : (profileRow.roll_number || baseUser.roll_number),
          leetcode_username: pickEditable('leetcode_username' in meta, baseUser.leetcode_username, profileRow.leetcode_username),
          github_username: pickEditable('github_username' in meta, baseUser.github_username, profileRow.github_username),
          linkedin_username: pickEditable('linkedin_username' in meta, baseUser.linkedin_username, profileRow.linkedin_username),
          avatar: preferMetadataFields && meta.avatar_url ? baseUser.avatar : (profileRow.avatar_url || baseUser.avatar)
        },
        isProfileBacked: true
      };
    }

    if (!error && !profileRow && STAFF_ROLES.includes(sessionUser.app_metadata?.role)) {
      const staffRole = sessionUser.app_metadata.role;
      try {
        const { error: upsertErr } = await supabase.from('academic_profiles').upsert({
          user_id: sessionUser.id,
          role: staffRole,
          full_name: baseUser.name,
          email: baseUser.email || '',
          updated_at: new Date().toISOString()
        });
        if (!upsertErr) {
          return {
            user: { ...baseUser, role: staffRole },
            isProfileBacked: true
          };
        }
      } catch (e) {}
      return {
        user: { ...baseUser, role: staffRole },
        isProfileBacked: true
      };
    }
  } catch (e) {}

  // Lookup failure or missing profile row: never preserve metadata faculty role
  return { user: { ...baseUser, role: 'student' }, isProfileBacked: false };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AUTH);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (parsed?.isGuest) {
        localStorage.removeItem(STORAGE_KEY_AUTH);
        return null;
      }
      return parsed;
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
  const [authMode, setAuthMode] = useState('login');
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isAuthInitializing, setIsAuthInitializing] = useState(() => Boolean(isSupabaseConfigured && supabase));
  const [toast, setToast] = useState(null);
  const isVerifyingFacultyLoginRef = useRef(false);
  const sessionGenerationRef = useRef(0);
  const latestAuthEventIdRef = useRef(0);

  const [resetState, setResetState] = useState({
    email: '',
    otpCode: ''
  });

  const showToast = (message, type = 'success', duration = 3500) => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, duration);
  };

  // Synchronize Supabase Auth Session on mount
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsAuthInitializing(false);
      return;
    }
    let isMounted = true;

    try {
      const startGen = sessionGenerationRef.current;
      const startEventSeq = latestAuthEventIdRef.current;
      supabase.auth.getSession().then(async ({ data: { session }, error }) => {
        if (!isMounted) return;
        if (error) {
          setIsAuthInitializing(false);
          return;
        }
        if (session?.user) {
          const { user: mappedUser } = await resolveSupabaseUserWithRole(session.user);
          if (!isMounted || sessionGenerationRef.current !== startGen || latestAuthEventIdRef.current !== startEventSeq) {
            return;
          }
          setUser(mappedUser);
          setRole(mappedUser.role);
          if (!STAFF_ROLES.includes(mappedUser.role)) {
            academicDataService.registerOrSyncStudent(mappedUser);
          }
        } else {
          // Session expired or absent: clear any stale Supabase-backed identity or staff role in localStorage
          if (!isMounted || sessionGenerationRef.current !== startGen || latestAuthEventIdRef.current !== startEventSeq) {
            return;
          }
          setUser(prev => {
            if (!prev) return null;
            const isLocalOfflineUser = String(prev.id || '').startsWith('usr_') && !STAFF_ROLES.includes(prev.role);
            if (!isLocalOfflineUser) {
              try {
                localStorage.removeItem(STORAGE_KEY_AUTH);
                localStorage.removeItem(STORAGE_KEY_ROLE);
              } catch (e) {}
              return null;
            }
            return prev;
          });
          setRole('student');
        }
        if (isMounted) setIsAuthInitializing(false);
      }).catch(() => {
        if (isMounted) setIsAuthInitializing(false);
      });
    } catch (e) {
      setIsAuthInitializing(false);
    }

    try {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (isVerifyingFacultyLoginRef.current) return;
        const eventSeq = ++latestAuthEventIdRef.current;

        if (_event === 'SIGNED_OUT') {
          sessionGenerationRef.current += 1;
          if (!isMounted) return;
          setUser(null);
          setRole('student');
          return;
        }

        if (session?.user) {
          const gen = sessionGenerationRef.current;
          const { user: mappedUser } = await resolveSupabaseUserWithRole(session.user, {
            preferMetadataFields: _event === 'USER_UPDATED'
          });
          if (!isMounted || sessionGenerationRef.current !== gen || latestAuthEventIdRef.current !== eventSeq) {
            return;
          }
          setUser(mappedUser);
          setRole(mappedUser.role);
          if (!STAFF_ROLES.includes(mappedUser.role)) {
            academicDataService.registerOrSyncStudent(mappedUser);
          }
        }
      });

      return () => {
        isMounted = false;
        subscription?.unsubscribe();
      };
    } catch (e) {
      return () => {
        isMounted = false;
      };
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
    } catch (e) {}
  }, [user, role]);

  const createLocalUser = (name, email, assignedRole, extraMetadata = {}) => {
    const newUser = {
      id: 'usr_' + Date.now(),
      name: name || email.split('@')[0],
      email: email,
      role: assignedRole,
      roll_number: extraMetadata.roll_number || '',
      batch: extraMetadata.batch || 'Batch 2028',
      department: extraMetadata.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)',
      leetcode_username: extraMetadata.leetcode_username || '',
      github_username: extraMetadata.github_username || '',
      createdAt: new Date().toISOString()
    };
    setUser(newUser);
    setRole(assignedRole);
    academicDataService.registerOrSyncStudent(newUser);
    setIsAuthModalOpen(false);
    return true;
  };

  // 🔒 Strictly Guarded Faculty / H.O.D. Login (Email + Password via Supabase Auth + Staff Role Verification)
  const academicLogin = async (email, password) => {
    setAuthError('');
    setAuthSuccessMsg('');

    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !password) {
      setAuthError('Please enter a valid Faculty / H.O.D. email address and password.');
      return false;
    }

    if (!isSupabaseConfigured || !supabase) {
      setAuthError('Faculty authentication requires cloud authentication (Supabase) to be configured.');
      return false;
    }

    setIsAuthLoading(true);
    isVerifyingFacultyLoginRef.current = true;
    const gen = ++sessionGenerationRef.current;

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password
      });

      if (sessionGenerationRef.current !== gen) {
        setIsAuthLoading(false);
        isVerifyingFacultyLoginRef.current = false;
        return false;
      }

      if (error || !data?.session?.user) {
        setIsAuthLoading(false);
        isVerifyingFacultyLoginRef.current = false;
        setAuthError(error?.message || 'Access Denied. Invalid faculty email or password.');
        return false;
      }

      const { user: resolvedUser, isProfileBacked } = await resolveSupabaseUserWithRole(data.session.user);
      if (sessionGenerationRef.current !== gen) {
        setIsAuthLoading(false);
        isVerifyingFacultyLoginRef.current = false;
        return false;
      }

      if (!isProfileBacked || !STAFF_ROLES.includes(resolvedUser.role)) {
        try {
          await supabase.auth.signOut();
        } catch (e) {}
        setIsAuthLoading(false);
        isVerifyingFacultyLoginRef.current = false;
        setAuthError('Access Denied. This account is not authorized as Faculty or H.O.D.');
        return false;
      }

      setIsAuthLoading(false);
      isVerifyingFacultyLoginRef.current = false;
      setUser(resolvedUser);
      setRole(resolvedUser.role);
      setIsAuthModalOpen(false);
      showToast(`Welcome, ${resolvedUser.name}! Logged in as ${resolvedUser.role.toUpperCase()}.`);
      academicDataService.syncFromSupabase();
      return true;
    } catch (err) {
      setIsAuthLoading(false);
      isVerifyingFacultyLoginRef.current = false;
      setAuthError(err.message || 'Unable to verify faculty credentials.');
      return false;
    }
  };

  // Standard Email Login
  const login = async (email, password) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase) {
      const gen = ++sessionGenerationRef.current;
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (sessionGenerationRef.current !== gen) {
          setIsAuthLoading(false);
          return false;
        }

        if (error) {
          setIsAuthLoading(false);
          setAuthError(error.message || 'Failed to sign in with Supabase.');
          return false;
        }

        if (data.session?.user) {
          const { user: mappedUser } = await resolveSupabaseUserWithRole(data.session.user);
          if (sessionGenerationRef.current !== gen) {
            setIsAuthLoading(false);
            return false;
          }
          setIsAuthLoading(false);
          setUser(mappedUser);
          setRole(mappedUser.role);
          if (!STAFF_ROLES.includes(mappedUser.role)) {
            academicDataService.registerOrSyncStudent(mappedUser);
          }
          setIsAuthModalOpen(false);
          showToast(`Welcome back, ${mappedUser.name}!`);
          return true;
        }
        setIsAuthLoading(false);
      } catch (err) {
        setIsAuthLoading(false);
        setAuthError(err.message || 'An unexpected error occurred during login.');
        return false;
      }
    } else {
      setIsAuthLoading(false);
      const name = email.split('@')[0];
      createLocalUser(name, email, 'student');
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
        const { error } = await supabase.auth.signInWithOAuth({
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

  // Step 1: Send Password Reset OTP (Strictly via Supabase Auth — no client-side OTP spoofing)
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

        setAuthSuccessMsg(`A password recovery code has been sent to ${email}. Check your inbox.`);
        setAuthMode('forgot_otp');
        return true;
      } catch (e) {
        setIsAuthLoading(false);
        setAuthError(e.message || 'Unable to send recovery email at this time.');
        return false;
      }
    } else {
      setIsAuthLoading(false);
      setAuthError('Password recovery requires cloud authentication to be configured.');
      return false;
    }
  };

  // Step 2: Verify Password Reset OTP
  const verifyPasswordResetOTP = async (otpCode) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    if (isSupabaseConfigured && supabase) {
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
        setAuthError(e.message || 'Failed to verify OTP code.');
        return false;
      }
    } else {
      setIsAuthLoading(false);
      setAuthError('OTP verification requires cloud authentication.');
      return false;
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
        setAuthError(e.message || 'Failed to update password.');
        return false;
      }
    } else {
      setIsAuthLoading(false);
      setAuthError('Cloud authentication is required to update passwords.');
      return false;
    }
  };

  // Unlocked Institutional & Student Cohort Signup with Automatic Live Handle Sync
  const signup = async (name, email, password, assignedRole = 'student', academicMeta = {}) => {
    setAuthError('');
    setAuthSuccessMsg('');
    setIsAuthLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const cleanRoll = (academicMeta.roll_number || '').trim().toUpperCase();
    const cleanBatch = academicMeta.batch || 'Batch 2028';
    const cleanDept = academicMeta.department || 'Department of Artificial Intelligence & Machine Learning (AI & ML)';
    const cleanLc = (academicMeta.leetcode_username || '').trim();
    const cleanGh = (academicMeta.github_username || '').trim();

    if (isSupabaseConfigured && supabase) {
      const gen = ++sessionGenerationRef.current;
      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              role: assignedRole,
              roll_number: cleanRoll,
              department: cleanDept,
              batch: cleanBatch,
              leetcode_username: cleanLc,
              github_username: cleanGh
            }
          }
        });

        setIsAuthLoading(false);
        if (sessionGenerationRef.current !== gen) {
          return false;
        }

        if (error) {
          if (error.message?.toLowerCase().includes('rate limit') || error.message?.toLowerCase().includes('rate_limit')) {
            setAuthError('Supabase email rate limit exceeded. Turn OFF "Confirm email" in Supabase Dashboard (Auth > Providers > Email) to enable unlimited instant student signups.');
          } else {
            setAuthError(error.message);
          }
          return false;
        }

        if (data.user) {
          if (data.user.identities && data.user.identities.length === 0) {
            setAuthError('An account with this email address already exists. Please log in instead.');
            return false;
          }

          const mappedUser = {
            id: data.user.id,
            name: cleanName,
            email: cleanEmail,
            role: assignedRole,
            roll_number: cleanRoll,
            batch: cleanBatch,
            department: cleanDept,
            avatar: '',
            leetcode_username: cleanLc,
            github_username: cleanGh,
            createdAt: data.user.created_at || new Date().toISOString()
          };

          setUser(mappedUser);
          setRole(assignedRole);
          const registeredStudent = academicDataService.registerOrSyncStudent(mappedUser);

          // Immediately sync live LeetCode/GitHub stats if handles were provided at signup
          if (registeredStudent && (cleanLc || cleanGh)) {
            academicDataService.syncLiveStudentProfile(registeredStudent.roll_number, {
              leetcode_username: cleanLc,
              github_username: cleanGh
            });
          }

          setIsAuthModalOpen(false);
          showToast(`Welcome, ${cleanName}! Enrolled in ${cleanBatch} cohort.`);
          return true;
        }
      } catch (err) {
        setIsAuthLoading(false);
        setAuthError(err.message || 'An error occurred while connecting to Supabase.');
        return false;
      }
    } else {
      setIsAuthLoading(false);
      createLocalUser(cleanName, cleanEmail, assignedRole, {
        roll_number: cleanRoll,
        batch: cleanBatch,
        department: cleanDept,
        leetcode_username: cleanLc,
        github_username: cleanGh
      });
      showToast(`Welcome, ${cleanName}! Enrolled in ${cleanBatch} cohort.`);
      return true;
    }
  };

  // Update user profile data in Supabase & Local state
  const updateUserProfile = async (updates) => {
    const updatedUser = {
      ...user,
      ...updates,
      roll_number: updates.roll_number || updates.rollNumber || user?.roll_number || ''
    };
    setUser(updatedUser);
    academicDataService.registerOrSyncStudent(updatedUser);

    let cloudSaveFailed = false;
    if (isSupabaseConfigured && supabase && user?.id && !user.isGuest) {
      try {
        const newAvatar = updates.avatar || user.avatar;
        const safeAvatar = newAvatar && newAvatar.length < 35000 ? newAvatar : null;
        const { error: updateErr } = await supabase.auth.updateUser({
          data: {
            full_name: updates.name || user.name,
            avatar_url: safeAvatar,
            leetcode_username: updates.leetcode_username ?? user.leetcode_username,
            github_username: updates.github_username ?? user.github_username,
            linkedin_username: updates.linkedin_username ?? user.linkedin_username,
            roll_number: updatedUser.roll_number,
            department: updates.department || user.department,
            batch: updates.batch || user.batch,
            languages: updates.languages || user.languages,
            targetCompanies: updates.targetCompanies || user.targetCompanies,
            summary: updates.summary || user.summary
          }
        });
        if (updateErr) {
          cloudSaveFailed = true;
        }
      } catch (e) {
        cloudSaveFailed = true;
      }
    }

    if (cloudSaveFailed) {
      showToast('Profile saved locally, but cloud session sync encountered an error.', 'error');
    } else {
      showToast('Profile changes saved successfully.');
    }
    return updatedUser;
  };

  const completeLogout = async () => {
    sessionGenerationRef.current += 1;
    setIsAuthLoading(true);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (e) {}
    }
    sessionGenerationRef.current += 1;

    // 1. Purge Auth State
    localStorage.removeItem(STORAGE_KEY_AUTH);
    localStorage.removeItem(STORAGE_KEY_ROLE);

    // 2. Purge User Profile, Avatars, Tracker & Topic Progress
    try {
      if (user?.id) {
        localStorage.removeItem(`dgi_user_profile_${user.id}`);
        localStorage.removeItem(`dgi_target_companies_${user.id}`);
        localStorage.removeItem(`dgi_solved_${user.id}`);
        localStorage.removeItem(`dgi_bookmarks_${user.id}`);
        localStorage.removeItem(`dgi_activity_${user.id}`);
      }
      if (user?.email) {
        const cleanEmail = user.email.trim().toLowerCase();
        localStorage.removeItem(`dgi_user_profile_${user.email}`);
        localStorage.removeItem(`dgi_target_companies_${user.email}`);
        localStorage.removeItem(`dgi_target_companies_${cleanEmail}`);
        localStorage.removeItem(`dgi_solved_${cleanEmail}`);
        localStorage.removeItem(`dgi_bookmarks_${cleanEmail}`);
        localStorage.removeItem(`dgi_activity_${cleanEmail}`);
      }
      localStorage.removeItem('dgi_user_profile_data');
      localStorage.removeItem('dgi_solved_activity_history');
      localStorage.removeItem('dgi_user_topic_progress');
      localStorage.removeItem('algovault_solved_problems');
      localStorage.removeItem('algovault_bookmarked_problems');
      localStorage.removeItem('dgi_academic_students_store');
      localStorage.removeItem('dgi_academic_assignments_store');

      Object.keys(localStorage).forEach(key => {
        if (
          key.startsWith('dgi_user_profile_') ||
          key.startsWith('dgi_sync_cache_') ||
          key.startsWith('dgi_lc_sync_time_')
        ) {
          localStorage.removeItem(key);
        }
      });
    } catch (e) {}

    // 3. Clear local avatar and roster synchronization in academic service (prevents shared-PC roster leak)
    try {
      academicDataService.clearLocalProfileSync();
      academicDataService.students = [];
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
      isInstitutionalUser: role === 'faculty' || role === 'professor' || role === 'hod' || role === 'org_admin',
      login,
      signInWithGoogle,
      academicLogin,
      signup,
      updateUserProfile,
      sendPasswordResetOTP,
      verifyPasswordResetOTP,
      updatePasswordAndLogin,
      resetState,
      logout,
      completeLogout,
      isAuthModalOpen,
      authMode,
      setAuthMode,
      authError,
      authSuccessMsg,
      isAuthLoading,
      isAuthInitializing,
      openAuthModal,
      closeAuthModal,
      showToast,
      isSupabaseConfigured
    }}>
      {children}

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
