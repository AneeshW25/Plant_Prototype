import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  backendSignIn,
  backendSignUp,
  backendSignOut,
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

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Session and role derived from local offline database
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Initialize session from local storage on mount
  useEffect(() => {
    let isMounted = true;

    function checkCurrentSession() {
      try {
        const activeUser = getActiveOfflineSession();
        if (activeUser && activeUser.role && isMounted) {
          setUser(activeUser);
          setUserRole(activeUser.role.toLowerCase());
          setLoading(false);
          return;
        }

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

    return () => {
      isMounted = false;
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

      setActiveOfflineSession(res.user);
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

      setActiveOfflineSession(res.user);
      setUser(res.user);
      setUserRole(res.user.role);
      setAuthSuccess('Account registered successfully! Profile saved locally.');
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

    const res = await backendSignIn({ identifier: demo.email, password: demo.password });

    if (res.success && res.user) {
      setActiveOfflineSession(res.user);
      setUser(res.user);
      setUserRole(res.user.role);
      setLoading(false);
      setAuthSuccess(`Logged in as ${res.user.displayName}! Profile active in local database.`);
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
      clearActiveOfflineSession();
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
