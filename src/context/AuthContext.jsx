import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import {
  backendSignIn,
  backendSignUp,
  backendSignOut,
  syncUserProfile,
  validateIdentifier,
  initiateMfaPasswordReset,
  resendMfaCode,
  verifyMfaResetCodes,
  completeMfaPasswordReset,
  maskEmail,
  maskMobile,
  DEMO_CREDENTIALS,
} from '../services/authService';

const AuthContext = createContext(null);

async function loadUserProfile(sessionUser) {
  if (!sessionUser) {
    return { role: 'student', displayName: 'User', email: '', mobile: '' };
  }

  let role = 'student';
  let displayName = (sessionUser.email || sessionUser.phone || 'User').split('@')[0];
  let email = sessionUser.email || '';
  let mobile = sessionUser.phone || '';

  if (!supabase) {
    return { role, displayName, email, mobile };
  }

  try {
    const profile = await syncUserProfile(sessionUser);
    if (profile) {
      if (profile.role) role = profile.role.toLowerCase();
      if (profile.display_name) displayName = profile.display_name;
      if (profile.email) email = profile.email;
      if (profile.mobile) mobile = profile.mobile;
    }
  } catch (e) {
    console.warn('Profile sync notice:', e.message);
  }

  return { role, displayName, email, mobile };
}

export function AuthProvider({ children }) {
  // Session and role derived strictly from Supabase Auth & PostgreSQL profiles
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Initialize session from Supabase on mount
  useEffect(() => {
    let isMounted = true;

    async function checkCurrentSession() {
      // 1. Check live Supabase Auth session first
      if (supabase) {
        try {
          const { data: { session } } = await supabase.auth.getSession();

          if (session?.user && isMounted) {
            const profile = await loadUserProfile(session.user);

            if (isMounted) {
              setUser({
                id: session.user.id,
                identifier: session.user.email || session.user.phone || 'User',
                email: profile.email || session.user.email || '',
                mobile: profile.mobile || session.user.phone || '',
                role: profile.role,
                displayName: profile.displayName,
              });
              setUserRole(profile.role);
              setLoading(false);
              return;
            }
          }
        } catch (err) {
          console.warn('Live session check notice:', err);
        }
      }

      // 2. Fallback to quick role session if offline or unseeded
      try {
        const quickSaved = localStorage.getItem('flora_quick_session') || localStorage.getItem('flora_quick_admin');
        if (quickSaved) {
          const parsed = JSON.parse(quickSaved);
          if (parsed && parsed.role && isMounted) {
            setUser(parsed);
            setUserRole(parsed.role.toLowerCase());
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fallback
      }

      if (isMounted) {
        setUser(null);
        setUserRole(null);
        setLoading(false);
      }
    }

    checkCurrentSession();

    if (!supabase) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          const isQuick = localStorage.getItem('flora_quick_session') || localStorage.getItem('flora_quick_admin');
          if (isQuick) return; // Retain active quick session
          if (isMounted) {
            setUser(null);
            setUserRole(null);
            setLoading(false);
          }
        } else if (session?.user) {
          const profile = await loadUserProfile(session.user);

          if (isMounted) {
            setUser({
              id: session.user.id,
              identifier: session.user.email || session.user.phone || 'User',
              email: profile.email || session.user.email || '',
              mobile: profile.mobile || session.user.phone || '',
              role: profile.role,
              displayName: profile.displayName,
            });
            setUserRole(profile.role);
            setLoading(false);
          }
        }
      }
    );

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // Backend Sign In
  const login = async ({ identifier, password }) => {
    setAuthError('');
    setAuthSuccess('');
    setLoading(true);

    try {
      const res = await backendSignIn({ identifier, password });
      setLoading(false);

      if (!res.success) {
        setAuthError(res.error || 'Authentication failed. Please check your credentials.');
        return false;
      }

      setUser(res.user);
      setUserRole(res.user.role);
      setAuthSuccess(`Welcome back, ${res.user.displayName || res.user.identifier}!`);
      return true;
    } catch (err) {
      setLoading(false);
      setAuthError(err.message || 'An error occurred during authentication.');
      return false;
    }
  };

  // Backend Sign Up: Registers with Name, Email, Mobile, Password, and Role (student by default, or botanist)
  const signUp = async ({ fullName, email, mobile, password, confirmPassword, role = 'student' }) => {
    setAuthError('');
    setAuthSuccess('');

    if (password !== confirmPassword) {
      setAuthError('Passwords do not match. Please verify your password confirmation.');
      return false;
    }

    setLoading(true);

    try {
      const res = await backendSignUp({ fullName, email, mobile, password, role });
      setLoading(false);

      if (!res.success) {
        setAuthError(res.error || 'Registration failed. Please try again.');
        return false;
      }

      setUser(res.user);
      setUserRole(res.user.role);
      if (res.needsVerification) {
        setAuthSuccess(res.message || 'Account registered! Please verify your email.');
      } else {
        setAuthSuccess('Account registered successfully! Profile saved in Supabase.');
      }
      return true;
    } catch (err) {
      setLoading(false);
      setAuthError(err.message || 'An error occurred during registration.');
      return false;
    }
  };

  // Quick 1-Click Role Login (Authenticates against offline database & Supabase)
  const quickLoginAs = async (targetRole = 'student') => {
    const roleNormalized = (targetRole || 'student').toLowerCase();
    const demo = DEMO_CREDENTIALS[roleNormalized] || DEMO_CREDENTIALS.student;

    setLoading(true);
    setAuthError('');
    setAuthSuccess('');

    // Sign in via backendSignIn (uses offline database + cloud sync)
    const res = await backendSignIn({ identifier: demo.email, password: demo.password });

    if (res.success && res.user) {
      setUser(res.user);
      setUserRole(res.user.role);
      setLoading(false);
      setAuthSuccess(`Logged in as ${res.user.displayName}! Profile active in database.`);
      return true;
    }

    setLoading(false);
    return false;
  };

  const quickStudentLogin = () => quickLoginAs('student');
  const quickBotanistLogin = () => quickLoginAs('botanist');
  const quickAdminLogin = () => quickLoginAs('admin');

  // Sign out
  const logout = async () => {
    setLoading(true);
    try {
      localStorage.removeItem('flora_quick_session');
      localStorage.removeItem('flora_quick_admin');
    } catch {
      // ignore
    }
    await backendSignOut();
    setUser(null);
    setUserRole(null);
    setAuthError('');
    setAuthSuccess('');
    setLoading(false);
  };

  // MFA for Forgot Password wrappers
  const initiateMfaForgot = async (identifier) => {
    setAuthError('');
    setAuthSuccess('');
    return await initiateMfaPasswordReset(identifier);
  };

  const verifyMfaForgot = async ({ challengeId, emailCode, mobileCode }) => {
    setAuthError('');
    setAuthSuccess('');
    return await verifyMfaResetCodes({ challengeId, emailCode, mobileCode });
  };

  const resendMfaForgot = async ({ challengeId, factor }) => {
    return await resendMfaCode({ challengeId, factor });
  };

  const completeMfaForgot = async ({ challengeId, resetToken, newPassword, confirmPassword }) => {
    setAuthError('');
    setAuthSuccess('');
    return await completeMfaPasswordReset({ challengeId, resetToken, newPassword, confirmPassword });
  };

  const isAuthenticated = Boolean(user);
  const isAdmin = (userRole || '').toLowerCase() === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        userRole,
        isAuthenticated,
        isAdmin,
        loading,
        login,
        signUp,
        logout,
        quickAdminLogin,
        quickLoginAs,
        quickStudentLogin,
        quickBotanistLogin,
        authError,
        setAuthError,
        authSuccess,
        setAuthSuccess,
        validateIdentifier,
        initiateMfaForgot,
        verifyMfaForgot,
        resendMfaForgot,
        completeMfaForgot,
        maskEmail,
        maskMobile,
      }}
    >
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
