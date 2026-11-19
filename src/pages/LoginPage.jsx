import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Leaf,
  Mail,
  Lock,
  Shield,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AVAILABLE_ROLES = [
  { id: 'Admin', label: 'Admin', description: 'Full access to manage catalog, taxonomy, and system records' },
  { id: 'Botanist', label: 'Botanist / Contributor', description: 'Can document, contribute and edit flora morphology data' },
  { id: 'Student', label: 'Student / Viewer', description: 'Access to research catalog and comparison matrix' },
];

export default function LoginPage() {
  const { login, signUp, authError, setAuthError, authSuccess, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  // Mode: 'signin' or 'signup'
  const [mode, setMode] = useState('signin');

  // Form Fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('Botanist');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated, redirect
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    setAuthError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (mode === 'signin') {
      const ok = login({ identifier, password, role });
      setIsSubmitting(false);
      if (ok) {
        setTimeout(() => navigate(from, { replace: true }), 350);
      }
    } else {
      const ok = signUp({ identifier, password, confirmPassword, role });
      setIsSubmitting(false);
      if (ok) {
        setTimeout(() => navigate(from, { replace: true }), 600);
      }
    }
  };

  return (
    <div className="login-gateway-page">
      <div className="login-gateway-card">
        {/* Brand & Portal Header */}
        <div className="login-gateway-header">
          <div className="login-emblem-wrap">
            <Leaf size={28} className="login-leaf-icon" />
            <div className="login-emblem-glow" />
          </div>
          <h1 className="login-portal-title">FloraIndex</h1>
          <p className="login-portal-sub">Taxonomy & Morphology Research Portal</p>
          <div className="login-portal-badge">Authentication Required</div>
        </div>

        {/* Tab Switcher: Sign In vs Create Account */}
        <div className="login-tab-selector" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => handleModeSwitch('signin')}
            className={`login-tab-btn ${mode === 'signin' ? 'active' : ''}`}
          >
            <LogIn size={15} />
            <span>Sign In</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => handleModeSwitch('signup')}
            className={`login-tab-btn ${mode === 'signup' ? 'active' : ''}`}
          >
            <UserPlus size={15} />
            <span>Create Account</span>
          </button>
        </div>

        {/* Error Alert */}
        {authError && (
          <div className="login-alert-banner error" role="alert">
            <AlertCircle size={16} className="alert-icon" />
            <span>{authError}</span>
          </div>
        )}

        {/* Success Alert */}
        {authSuccess && (
          <div className="login-alert-banner success" role="status">
            <CheckCircle2 size={16} className="alert-icon" />
            <span>{authSuccess}</span>
          </div>
        )}

        {/* Login / Sign Up Form */}
        <form onSubmit={handleSubmit} className="login-gateway-form" noValidate>
          {/* Field: Email or Mobile Number */}
          <div className="form-field-group">
            <label htmlFor="user-identifier" className="field-label">
              Email or Mobile Number <span className="required-star">*</span>
            </label>
            <div className="field-input-wrapper">
              <Mail size={16} className="field-icon" />
              <input
                id="user-identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. botanist@flora.org or 9876543210"
                autoComplete="username"
                required
                className="gateway-input"
              />
            </div>
            <span className="field-helper-text">
              Accepts a standard email address or a 10-digit mobile number.
            </span>
          </div>

          {/* Field: Role */}
          <div className="form-field-group">
            <label htmlFor="user-role" className="field-label">
              {mode === 'signin' ? 'Signing in as Role' : 'Select Account Role'}{' '}
              <span className="required-star">*</span>
            </label>
            <div className="field-input-wrapper">
              <Shield size={16} className="field-icon" />
              <select
                id="user-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="gateway-input gateway-select"
                required
              >
                {AVAILABLE_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <span className="field-helper-text">
              {AVAILABLE_ROLES.find((r) => r.id === role)?.description}
            </span>
          </div>

          {/* Field: Password */}
          <div className="form-field-group">
            <label htmlFor="user-password" className="field-label">
              Password <span className="required-star">*</span>
            </label>
            <div className="field-input-wrapper">
              <Lock size={16} className="field-icon" />
              <input
                id="user-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                className="gateway-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="field-eye-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Field: Confirm Password (Sign Up only) */}
          {mode === 'signup' && (
            <div className="form-field-group">
              <label htmlFor="user-confirm-password" className="field-label">
                Confirm Password <span className="required-star">*</span>
              </label>
              <div className="field-input-wrapper">
                <Lock size={16} className="field-icon" />
                <input
                  id="user-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                  className="gateway-input"
                />
              </div>
            </div>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="gateway-submit-btn"
          >
            {isSubmitting ? (
              'Verifying...'
            ) : mode === 'signin' ? (
              <>
                <LogIn size={16} />
                <span>Sign In as {role}</span>
              </>
            ) : (
              <>
                <UserPlus size={16} />
                <span>Create Account & Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Footer switch prompt */}
        <div className="gateway-footer-switch">
          {mode === 'signin' ? (
            <p>
              Don't have an account yet?{' '}
              <button
                type="button"
                onClick={() => handleModeSwitch('signup')}
                className="footer-switch-btn"
              >
                Create one now
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => handleModeSwitch('signin')}
                className="footer-switch-btn"
              >
                Sign In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
