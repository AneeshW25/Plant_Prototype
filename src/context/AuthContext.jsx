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
import {
  getActiveOfflineSession,
  setActiveOfflineSession,
  clearActiveOfflineSession,
} from '../services/offlineDb';
import {
  ROLES,
  PERMISSIONS,
  hasRolePermission,
  normalizeRole,
} from '../utils/rbac';
import { clearPlantSessionData } from '../services/plantService';

const AuthContext = createContext(null);

function clearLegacyPersistentAuth() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem('flora_quick_session');
    window.localStorage.removeItem('flora_quick_admin');
    window.localStorage.removeItem('flora_db_active_session_v1');
    Object.keys(window.localStorage).forEach((key) => {
      if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
        window.localStorage.removeItem(key);
      }
    });
  } catch {
    // Ignore storage cleanup errors
  }
}

function clearPreviousSessionData() {
  clearLegacyPersistentAuth();
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage?.clear();
    }
  } catch {
    // Ignore storage cleanup errors
  }
  clearActiveOfflineSession();
  clearPlantSessionData();
}

async function loadUserProfile(sessionUser) {
  if (!sessionUser) {
    return { role: ROLES.STUDENT, displayName: 'User', email: '', mobile: '' };
  }

  let role = normalizeRole(sessionUser.user_metadata?.role);
  let displayName =
    sessionUser.user_metadata?.display_name ||
    sessionUser.user_metadata?.full_name ||
    (sessionUser.email || sessionUser.phone || 'User').split('@')[0];
  let email = sessionUser.email || '';
  let mobile = sessionUser.phone || sessionUser.user_metadata?.mobile || '';

  if (!supabase) {
    return { role, displayName, email, mobile };
  }

  try {
    const profile = await syncUserProfile(sessionUser);
    if (profile) {
      if (profile.role) role = normalizeRole(profile.role);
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
  // Session and role derived from Supabase Auth & local offline database
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [sessionVersion, setSessionVersion] = useState(0);
  const [loading, setLoading] = useState(true);

  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Initialize session for the current tab (always starts signed out by default on new visits)
  useEffect(() => {
    let isMounted = true;

    async function checkCurrentSession() {
      clearLegacyPersistentAuth();

      if (supabase) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user && isMounted) {
            const profile = await loadUserProfile(session.user);
            if (isMounted) {
              const appUser = {
                id: session.user.id,
                identifier: session.user.email || session.user.phone || 'User',
                email: profile.email || session.user.email || '',
                mobile: profile.mobile || session.user.phone || '',
                role: profile.role,
                displayName: profile.displayName,
              };
              setActiveOfflineSession(appUser);
              setUser(appUser);
              setUserRole(profile.role);
              setLoading(false);
              return;
            }
          }
        } catch (err) {
          console.warn('Live session check notice:', err);
        }
      }

      try {
        const activeUser = getActiveOfflineSession();
        if (activeUser && activeUser.role && isMounted) {
          setUser(activeUser);
          setUserRole(normalizeRole(activeUser.role));
          setLoading(false);
          return;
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

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        const activeOffline = getActiveOfflineSession();
        if (activeOffline) return;
        if (isMounted) {
          setUser(null);
          setUserRole(null);
          setLoading(false);
        }
      } else if (session?.user) {
        const previousOffline = getActiveOfflineSession();
        const sameAccount =
          previousOffline &&
          (previousOffline.id === session.user.id ||
            (previousOffline.email &&
              session.user.email &&
              previousOffline.email.toLowerCase() === session.user.email.toLowerCase()));
        if (previousOffline && !sameAccount) {
          clearPreviousSessionData();
          setSessionVersion((v) => v + 1);
        }
        const profile = await loadUserProfile(session.user);
        if (isMounted) {
          const appUser = {
            id: session.user.id,
            identifier: session.user.email || session.user.phone || 'User',
            email: profile.email || session.user.email || '',
            mobile: profile.mobile || session.user.phone || '',
            role: profile.role,
            displayName: profile.displayName,
          };
          setActiveOfflineSession(appUser);
          setUser(appUser);
          setUserRole(profile.role);
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const resetSessionBeforeAuth = async () => {
    clearPreviousSessionData();
    setUser(null);
    setUserRole(null);
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore prior sign-out notice
      }
    }
  };

  const activateAuthenticatedUser = (nextUser, successMessage) => {
    setActiveOfflineSession(nextUser);
    setUser(nextUser);
    setUserRole(nextUser.role);
    setSessionVersion((v) => v + 1);
    setLoading(false);
    setAuthSuccess(successMessage);
  };

  // Backend Sign In
  const login = async ({ identifier, password }) => {
    setAuthError('');
    setAuthSuccess('');
    setLoading(true);
    await resetSessionBeforeAuth();

    try {
      const res = await backendSignIn({ identifier, password });
      if (!res.success) {
        setLoading(false);
        setAuthError(res.error || 'Authentication failed. Please check your credentials.');
        return false;
      }

      activateAuthenticatedUser(res.user, `Welcome back, ${res.user.displayName || res.user.identifier}!`);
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
    await resetSessionBeforeAuth();

    try {
      const res = await backendSignUp({ fullName, email, mobile, password, role });
      if (!res.success) {
        setLoading(false);
        setAuthError(res.error || 'Registration failed. Please try again.');
        return false;
      }

      activateAuthenticatedUser(res.user, 'Account registered successfully! Profile saved locally.');
      return true;
    } catch (err) {
      setLoading(false);
      setAuthError(err.message || 'An error occurred during registration.');
      return false;
    }
  };

  // Quick 1-Click Role Login (Authenticates against offline database)
  const quickLoginAs = async (targetRole = 'student') => {
    const roleNormalized = (targetRole || 'student').toLowerCase();
    const demo = DEMO_CREDENTIALS[roleNormalized] || DEMO_CREDENTIALS.student;

    setLoading(true);
    setAuthError('');
    setAuthSuccess('');
    await resetSessionBeforeAuth();

    const res = await backendSignIn({ identifier: demo.email, password: demo.password });

    if (res.success && res.user) {
      activateAuthenticatedUser(res.user, `Logged in as ${res.user.displayName}! Profile active in local database.`);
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
    clearPreviousSessionData();
    await backendSignOut();
    setUser(null);
    setUserRole(null);
    setSessionVersion((v) => v + 1);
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

  const normalizedRole = user ? normalizeRole(userRole) : null;
  const isAuthenticated = Boolean(user);
  const isAdmin = normalizedRole === ROLES.ADMIN;
  const isBotanist = normalizedRole === ROLES.BOTANIST;
  const isStudent = normalizedRole === ROLES.STUDENT;
  const canView = true;
  const canMail = isAuthenticated && hasRolePermission(normalizedRole, PERMISSIONS.MAIL);
  const canModify = isAuthenticated && hasRolePermission(normalizedRole, PERMISSIONS.MODIFY);
  const hasPermission = (permission) => {
    if (permission === PERMISSIONS.VIEW) return true;
    return isAuthenticated && hasRolePermission(normalizedRole, permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userRole: normalizedRole,
        sessionVersion,
        isAuthenticated,
        isAdmin,
        isBotanist,
        isStudent,
        canView,
        canMail,
        canModify,
        hasPermission,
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
