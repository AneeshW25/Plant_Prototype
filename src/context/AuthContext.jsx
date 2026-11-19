import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const SESSION_KEY = 'flora_auth_user';
const USERS_DB_KEY = 'flora_users_database';

// Format validation helper for Email or Mobile
export function validateIdentifier(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Email or mobile number is required.' };
  }

  // Email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (emailRegex.test(trimmed)) {
    return { valid: true, type: 'email', value: trimmed.toLowerCase() };
  }

  // Mobile number format check (supports 10-14 digits, optional leading +)
  const phoneClean = trimmed.replace(/[\s\-\(\)]/g, '');
  const phoneRegex = /^(\+?[0-9]{1,3})?[0-9]{10}$/;
  if (phoneRegex.test(phoneClean)) {
    return { valid: true, type: 'mobile', value: phoneClean };
  }

  return {
    valid: false,
    error: 'Please enter a valid email address (e.g. name@example.com) or a 10-digit mobile number.',
  };
}

export function AuthProvider({ children }) {
  // Current active user session
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Synchronize session to localStorage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (e) {
      console.warn('LocalStorage error in AuthProvider:', e);
    }
  }, [user]);

  // Retrieve stored user accounts
  const getStoredUsers = () => {
    try {
      const raw = localStorage.getItem(USERS_DB_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  // Sign In (Login): Validates credentials and checks registered role
  const login = ({ identifier, password, role }) => {
    setAuthError('');
    setAuthSuccess('');

    const validation = validateIdentifier(identifier);
    if (!validation.valid) {
      setAuthError(validation.error);
      return false;
    }

    const cleanPass = (password || '').trim();
    if (!cleanPass) {
      setAuthError('Please enter your password.');
      return false;
    }

    const users = getStoredUsers();
    const existing = users.find(
      (u) => u.identifier.toLowerCase() === validation.value.toLowerCase()
    );

    if (!existing) {
      setAuthError(
        'No account found with this email or mobile number. Please register under the "Create Account" tab.'
      );
      return false;
    }

    if (existing.password !== cleanPass) {
      setAuthError('Incorrect password. Please verify your credentials and try again.');
      return false;
    }

    // Role verification: ensure the role matches the user's registered role
    if (role && existing.role && existing.role.toLowerCase() !== role.toLowerCase()) {
      setAuthError(
        `Role mismatch: This account is registered as "${existing.role}", not "${role}". Please select the correct role.`
      );
      return false;
    }

    const sessionUser = {
      id: existing.id,
      identifier: existing.identifier,
      identifierType: existing.identifierType,
      role: existing.role,
      displayName: existing.displayName || existing.identifier,
      loginTime: new Date().toISOString(),
    };

    setUser(sessionUser);
    setAuthSuccess(`Welcome back, ${sessionUser.displayName}!`);
    return true;
  };

  // Sign Up (Register): Creates a persistent new account
  const signUp = ({ identifier, password, confirmPassword, role = 'Botanist' }) => {
    setAuthError('');
    setAuthSuccess('');

    const validation = validateIdentifier(identifier);
    if (!validation.valid) {
      setAuthError(validation.error);
      return false;
    }

    const cleanPass = (password || '').trim();
    const cleanConfirm = (confirmPassword || '').trim();

    if (!cleanPass) {
      setAuthError('Please enter a password.');
      return false;
    }

    if (cleanPass.length < 6) {
      setAuthError('Password must be at least 6 characters long for security.');
      return false;
    }

    if (cleanPass !== cleanConfirm) {
      setAuthError('Passwords do not match. Please re-type your password confirmation.');
      return false;
    }

    const users = getStoredUsers();
    const isTaken = users.some(
      (u) => u.identifier.toLowerCase() === validation.value.toLowerCase()
    );

    if (isTaken) {
      setAuthError(
        'An account with this email or mobile number is already registered. Please switch to the "Sign In" tab.'
      );
      return false;
    }

    const cleanRole = role || 'Botanist';
    const displayName =
      validation.type === 'email'
        ? validation.value.split('@')[0]
        : `User (${validation.value.slice(-4)})`;

    const newUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      identifier: validation.value,
      identifierType: validation.type,
      password: cleanPass,
      role: cleanRole,
      displayName,
      createdAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(USERS_DB_KEY, JSON.stringify([...users, newUser]));
    } catch (e) {
      console.error('Could not save user to storage:', e);
      setAuthError('Failed to store account locally. Please check browser storage permissions.');
      return false;
    }

    // Auto-login upon registration
    const sessionUser = {
      id: newUser.id,
      identifier: newUser.identifier,
      identifierType: newUser.identifierType,
      role: newUser.role,
      displayName: newUser.displayName,
      loginTime: new Date().toISOString(),
    };

    setUser(sessionUser);
    setAuthSuccess('Account registered successfully! Entering portal...');
    return true;
  };

  // Sign out
  const logout = () => {
    setUser(null);
    setAuthError('');
    setAuthSuccess('');
  };

  const isAuthenticated = Boolean(user);
  const userRole = user?.role || 'Guest';

  return (
    <AuthContext.Provider
      value={{
        user,
        userRole,
        isAuthenticated,
        isAdmin: userRole === 'Admin',
        login,
        signUp,
        logout,
        authError,
        setAuthError,
        authSuccess,
        setAuthSuccess,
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
