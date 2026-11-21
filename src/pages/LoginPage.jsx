import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Leaf,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  LogIn,
  UserPlus,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

export default function LoginPage() {
  const { login, signUp, quickAdminLogin, authError, setAuthError, authSuccess, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  // Mode: 'signin' or 'signup'
  const [mode, setMode] = useState('signin');

  // Form Fields - Sign In
  const [identifier, setIdentifier] = useState('');

  // Form Fields - Sign Up (Name, Email, Mobile)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regMobile, setRegMobile] = useState('');

  // Common Fields
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated, redirect
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleQuickAdminLogin = () => {
    quickAdminLogin();
    setTimeout(() => navigate(from, { replace: true }), 350);
  };

  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    setAuthError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (mode === 'signin') {
        const ok = await login({ identifier, password });
        setIsSubmitting(false);
        if (ok) {
          setTimeout(() => navigate(from, { replace: true }), 350);
        }
      } else {
        const ok = await signUp({
          fullName: regName,
          email: regEmail,
          mobile: regMobile,
          password,
          confirmPassword,
        });
        setIsSubmitting(false);
        if (ok) {
          setTimeout(() => navigate(from, { replace: true }), 600);
        }
      }
    } catch {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-gateway-page">
      {/* Top Bar with Mode Switch (Dark / Light) */}
      <div className="login-gateway-topbar">
        <ThemeToggle />
      </div>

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
          {/* SIGN IN: Email or Mobile Number */}
          {mode === 'signin' ? (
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
                  placeholder="Enter registered email or mobile"
                  autoComplete="username"
                  required
                  className="gateway-input"
                />
              </div>
              <span className="field-helper-text">
                Enter your registered email address or 10-digit mobile number.
              </span>
            </div>
          ) : (
            /* SIGN UP: Name, Email, and Mobile Number */
            <>
              <div className="form-field-group">
                <label htmlFor="reg-name" className="field-label">
                  Full Name <span className="required-star">*</span>
                </label>
                <div className="field-input-wrapper">
                  <User size={16} className="field-icon" />
                  <input
                    id="reg-name"
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Dr. Carl Linnaeus"
                    autoComplete="name"
                    required
                    className="gateway-input"
                  />
                </div>
                <span className="field-helper-text">
                  Your name displayed on your profile and contributions.
                </span>
              </div>

              <div className="form-field-group">
                <label htmlFor="reg-email" className="field-label">
                  Email Address <span className="required-star">*</span>
                </label>
                <div className="field-input-wrapper">
                  <Mail size={16} className="field-icon" />
                  <input
                    id="reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="e.g. user@flora.org"
                    autoComplete="email"
                    required
                    className="gateway-input"
                  />
                </div>
                <span className="field-helper-text">
                  Used for account identification and notifications.
                </span>
              </div>

              <div className="form-field-group">
                <label htmlFor="reg-mobile" className="field-label">
                  Mobile Number <span className="required-star">*</span>
                </label>
                <div className="field-input-wrapper">
                  <Phone size={16} className="field-icon" />
                  <input
                    id="reg-mobile"
                    type="tel"
                    value={regMobile}
                    onChange={(e) => setRegMobile(e.target.value)}
                    placeholder="e.g. 9876543210"
                    autoComplete="tel"
                    required
                    className="gateway-input"
                  />
                </div>
                <span className="field-helper-text">
                  10-digit mobile number.
                </span>
              </div>
            </>
          )}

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
                <span>Sign In</span>
              </>
            ) : (
              <>
                <UserPlus size={16} />
                <span>Create Account</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Admin Access (Instant Administrator Login Button) */}
        <div className="login-quick-access-divider">
          <span>Or Quick Administrator Access</span>
        </div>

        <button
          type="button"
          onClick={handleQuickAdminLogin}
          className="btn-quick-admin-access"
          title="Instant 1-Click Login: Enter portal with Administrator privileges"
        >
          <ShieldAlert size={16} />
          <span>Quick Login (Admin Access)</span>
          <span className="quick-admin-badge">Admin</span>
        </button>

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
