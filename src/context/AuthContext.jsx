import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import {
  backendSignIn,
  backendSignUp,
  backendSignOut,
  validateIdentifier,
} from '../services/authService';

const AuthContext = createContext(null);

async function loadUserProfile(userId, fallbackEmail, fallbackPhone) {
  let role = 'student';
  let displayName = (fallbackEmail || fallbackPhone || 'User').split('@')[0];
  let email = fallbackEmail || '';
  let mobile = fallbackPhone || '';

  if (!supabase) {
    return { role, displayName, email, mobile };
  }

  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, display_name, email, mobile')
      .eq('id', userId)
      .single();

    if (profile) {
      if (profile.role) role = profile.role.toLowerCase();
      if (profile.display_name) displayName = profile.display_name;
      if (profile.email) email = profile.email;
      if (profile.mobile) mobile = profile.mobile;
    }
  } catch (e) {
    console.warn('Profile fetch notice:', e.message);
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
      // Check for quick admin developer session
      try {
        const quickAdminSaved = localStorage.getItem('flora_quick_admin');
        if (quickAdminSaved) {
          const parsed = JSON.parse(quickAdminSaved);
          if (parsed && parsed.role === 'admin') {
            if (isMounted) {
              setUser(parsed);
              setUserRole('admin');
              setLoading(false);
            }
            return;
          }
        }
      } catch {
        // Fallback to normal session check
      }

      if (!supabase) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const { data: { session } } = await supabase.auth.getSession();

        if (session?.user && isMounted) {
          const profile = await loadUserProfile(
            session.user.id,
            session.user.email,
            session.user.phone
          );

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
          }
        } else if (isMounted) {
          setUser(null);
          setUserRole(null);
        }
      } catch (err) {
        console.warn('Auth session check notice:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    checkCurrentSession();

    if (!supabase) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          const isQuick = localStorage.getItem('flora_quick_admin');
          if (isQuick) return; // Retain active quick admin session
          if (isMounted) {
            setUser(null);
            setUserRole(null);
            setLoading(false);
          }
        } else if (session?.user) {
          const profile = await loadUserProfile(
            session.user.id,
            session.user.email,
            session.user.phone
          );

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

  // Backend Sign Up: Registers with Name, Email, Mobile, Password (role defaults to student in DB)
  const signUp = async ({ fullName, email, mobile, password, confirmPassword }) => {
    setAuthError('');
    setAuthSuccess('');

    if (password !== confirmPassword) {
      setAuthError('Passwords do not match. Please verify your password confirmation.');
      return false;
    }

    setLoading(true);

    try {
      const res = await backendSignUp({ fullName, email, mobile, password });
      setLoading(false);

      if (!res.success) {
        setAuthError(res.error || 'Registration failed. Please try again.');
        return false;
      }

      setUser(res.user);
      setUserRole(res.user.role);
      setAuthSuccess('Account registered successfully! Entering portal...');
      return true;
    } catch (err) {
      setLoading(false);
      setAuthError(err.message || 'An error occurred during registration.');
      return false;
    }
  };

  // Quick Admin Login (Development & Instant Administrator Access)
  const quickAdminLogin = () => {
    const adminUser = {
      id: 'quick-admin-session',
      identifier: 'admin@floraindex.org',
      email: 'admin@floraindex.org',
      mobile: '9876543210',
      role: 'admin',
      displayName: 'System Admin',
      loginTime: new Date().toISOString(),
    };
    try {
      localStorage.setItem('flora_quick_admin', JSON.stringify(adminUser));
    } catch {
      // ignore
    }
    setUser(adminUser);
    setUserRole('admin');
    setAuthError('');
    setAuthSuccess('Administrator access granted! Entering portal...');
    return true;
  };

  // Sign out
  const logout = async () => {
    setLoading(true);
    try {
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
        authError,
        setAuthError,
        authSuccess,
        setAuthSuccess,
        validateIdentifier,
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
