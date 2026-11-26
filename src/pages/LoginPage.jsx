import React, { useState, useEffect } from 'react';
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
  KeyRound,
  ShieldCheck,
  Smartphone,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  GraduationCap,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validateEmail, validateMobile, validateIdentifier } from '../services/authService';
import ThemeToggle from '../components/ThemeToggle';

export default function LoginPage() {
  const {
    login,
    signUp,
    quickLoginAs,
    authError,
    setAuthError,
    authSuccess,
    setAuthSuccess,
    isAuthenticated,
    initiateMfaForgot,
    verifyMfaForgot,
    resendMfaForgot,
    completeMfaForgot,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  // Mode: 'signin', 'signup', or 'forgot'
  const [mode, setMode] = useState('signin');

  // Form Fields - Sign In
  const [identifier, setIdentifier] = useState('');

  // Form Fields - Sign Up (Name, Email, Mobile, Role)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regRole, setRegRole] = useState('student');

  // Common Fields
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ==========================================
  // MFA FORGOT PASSWORD STATE
  // ==========================================
  // Steps: 'identify' -> 'verify_mfa' -> 'new_password'
  const [forgotStep, setForgotStep] = useState('identify');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [mfaChallenge, setMfaChallenge] = useState(null);
  const [mfaEmailCode, setMfaEmailCode] = useState('');
  const [mfaMobileCode, setMfaMobileCode] = useState('');
  const [mfaResetToken, setMfaResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const [showDemoCodeBox, setShowDemoCodeBox] = useState(true);

  // If already authenticated, redirect
  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  // Resend countdown timer effect
  useEffect(() => {
    let timer = null;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [resendCooldown]);

  const handleQuickRoleLogin = async (targetRole = 'student') => {
    setIsSubmitting(true);
    setAuthError('');
    setAuthSuccess('');
    try {
      const ok = await quickLoginAs(targetRole);
      setIsSubmitting(false);
      if (ok) {
        setTimeout(() => navigate(from, { replace: true }), 500);
      }
    } catch {
      setIsSubmitting(false);
    }
  };

  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    setAuthError('');
    setAuthSuccess('');
    if (newMode === 'forgot') {
      setForgotStep('identify');
      if (identifier) setForgotIdentifier(identifier);
    }
  };

  // Switch to forgot password from sign in
  const handleStartForgotPassword = () => {
    setMode('forgot');
    setForgotStep('identify');
    setAuthError('');
    setAuthSuccess('');
    if (identifier) {
      setForgotIdentifier(identifier);
    }
  };

  // Sign In / Sign Up submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    try {
      if (mode === 'signin') {
        const idCheck = validateIdentifier(identifier);
        if (!idCheck.valid) {
          setAuthError(idCheck.error);
          return;
        }

        setIsSubmitting(true);
        const ok = await login({ identifier, password });
        setIsSubmitting(false);
        if (ok) {
          setTimeout(() => navigate(from, { replace: true }), 350);
        }
      } else if (mode === 'signup') {
        const emailCheck = validateEmail(regEmail);
        if (!emailCheck.valid) {
          setAuthError(emailCheck.error);
          return;
        }

        const mobileCheck = validateMobile(regMobile);
        if (!mobileCheck.valid) {
          setAuthError(mobileCheck.error);
          return;
        }

        setIsSubmitting(true);
        const ok = await signUp({
          fullName: regName,
          email: regEmail,
          mobile: regMobile,
          password,
          confirmPassword,
          role: regRole,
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

  // ==========================================
  // MFA FORGOT PASSWORD HANDLERS
  // ==========================================

  // Step 1: Initiate MFA Password Recovery
  const handleInitiateMfa = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setIsSubmitting(true);

    try {
      const res = await initiateMfaForgot(forgotIdentifier);
      setIsSubmitting(false);

      if (!res.success) {
        setAuthError(res.error || 'Unable to initiate MFA recovery. Please check your identifier.');
        return;
      }

      setMfaChallenge(res);
      setMfaEmailCode('');
      setMfaMobileCode('');
      setResendCooldown(30);
      setForgotStep('verify_mfa');
      setAuthSuccess('Two-factor verification codes dispatched to your registered email and mobile.');
    } catch (err) {
      setIsSubmitting(false);
      setAuthError(err.message || 'An error occurred during MFA initialization.');
    }
  };

  // Step 2: Verify Dual Factors (Email OTP + Mobile SMS OTP)
  const handleVerifyDualFactors = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (!mfaChallenge?.challengeId) {
      setAuthError('MFA session expired. Please restart recovery.');
      setForgotStep('identify');
      return;
    }

    if (!mfaEmailCode.trim() || mfaEmailCode.trim().length !== 6) {
      setAuthError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    if (!mfaMobileCode.trim() || mfaMobileCode.trim().length !== 6) {
      setAuthError('Please enter the 6-digit SMS verification code sent to your mobile.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await verifyMfaForgot({
        challengeId: mfaChallenge.challengeId,
        emailCode: mfaEmailCode.trim(),
        mobileCode: mfaMobileCode.trim(),
      });

      setIsSubmitting(false);

      if (!res.success) {
        setAuthError(res.error || 'MFA verification failed. Please check both codes.');
        return;
      }

      setMfaResetToken(res.resetToken);
      setForgotStep('new_password');
      setAuthSuccess('Multi-Factor verification confirmed! Please set your new password.');
    } catch (err) {
      setIsSubmitting(false);
      setAuthError(err.message || 'An error occurred during verification.');
    }
  };

  // Resend individual factor or both
  const handleResendFactor = async (factor) => {
    if (resendCooldown > 0 || !mfaChallenge?.challengeId) return;
    setIsResending(true);
    setAuthError('');

    try {
      const res = await resendMfaForgot({
        challengeId: mfaChallenge.challengeId,
        factor,
      });

      setIsResending(false);

      if (!res.success) {
        setAuthError(res.error || 'Failed to resend verification code.');
        return;
      }

      setResendCooldown(30);
      if (res.demoCodes) {
        setMfaChallenge((prev) => ({
          ...prev,
          demoCodes: res.demoCodes,
        }));
      }
      setAuthSuccess(res.message || 'New verification code dispatched.');
    } catch (err) {
      setIsResending(false);
      setAuthError(err.message || 'Failed to resend code.');
    }
  };

  // Autofill test demo codes for easy evaluation/testing
  const handleAutofillDemoCodes = () => {
    if (mfaChallenge?.demoCodes) {
      setMfaEmailCode(mfaChallenge.demoCodes.emailOtp || '');
      setMfaMobileCode(mfaChallenge.demoCodes.mobileOtp || '');
      setAuthError('');
      setAuthSuccess('Test demonstration codes filled. Click "Verify Both Factors & Proceed".');
    }
  };

  // Step 3: Complete Password Reset
  const handleCompletePasswordReset = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (newPassword.length < 6) {
      setAuthError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setAuthError('Passwords do not match. Please ensure both fields are identical.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await completeMfaForgot({
        challengeId: mfaChallenge.challengeId,
        resetToken: mfaResetToken,
        newPassword,
        confirmPassword: confirmNewPassword,
      });

      setIsSubmitting(false);

      if (!res.success) {
        setAuthError(res.error || 'Failed to update password.');
        return;
      }

      setAuthSuccess('Password reset successfully via Multi-Factor Verification! Redirecting to Sign In...');
      setTimeout(() => {
        setMode('signin');
        if (mfaChallenge?.email) {
          setIdentifier(mfaChallenge.email);
        }
        setPassword('');
        setForgotStep('identify');
        setMfaChallenge(null);
        setMfaEmailCode('');
        setMfaMobileCode('');
        setNewPassword('');
        setConfirmNewPassword('');
      }, 1500);
    } catch (err) {
      setIsSubmitting(false);
      setAuthError(err.message || 'An error occurred while resetting your password.');
    }
  };

  return (
    <div className="login-gateway-page">
      {/* Top Bar with Theme Mode Switch */}
      <div className="login-gateway-topbar">
        <ThemeToggle />
      </div>

      <div className="login-gateway-card">
        {/* Brand & Portal Header */}
        <div className="login-gateway-header">
          <div className="login-emblem-wrap">
            {mode === 'forgot' ? (
              <ShieldCheck size={28} className="login-leaf-icon" />
            ) : (
              <Leaf size={28} className="login-leaf-icon" />
            )}
            <div className="login-emblem-glow" />
          </div>
          <h1 className="login-portal-title">
            {mode === 'forgot' ? 'MFA Password Recovery' : 'FloraIndex'}
          </h1>
          <p className="login-portal-sub">
            {mode === 'forgot'
              ? 'Multi-Factor Identity Verification'
              : 'Taxonomy & Morphology Research Portal'}
          </p>
          <div className="login-portal-badge">
            {mode === 'forgot' ? 'Dual-Channel MFA Protected' : 'Authentication Required'}
          </div>
        </div>

        {/* Tab Switcher: Sign In vs Create Account (Hidden during Forgot Password flow) */}
        {mode !== 'forgot' ? (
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
        ) : (
          /* MFA Step Progress Bar */
          <div className="mfa-progress-tracker" aria-label="Password Reset Progress">
            <div className={`mfa-step-node ${forgotStep === 'identify' ? 'active' : 'completed'}`}>
              <span className="step-num">1</span>
              <span className="step-label">Identify</span>
            </div>
            <div className={`mfa-step-connector ${forgotStep !== 'identify' ? 'completed' : ''}`} />
            <div className={`mfa-step-node ${forgotStep === 'verify_mfa' ? 'active' : forgotStep === 'new_password' ? 'completed' : ''}`}>
              <span className="step-num">2</span>
              <span className="step-label">Dual MFA</span>
            </div>
            <div className={`mfa-step-connector ${forgotStep === 'new_password' ? 'completed' : ''}`} />
            <div className={`mfa-step-node ${forgotStep === 'new_password' ? 'active' : ''}`}>
              <span className="step-num">3</span>
              <span className="step-label">Reset</span>
            </div>
          </div>
        )}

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

        {/* ========================================================
            VIEW 1: SIGN IN & SIGN UP FORM
           ======================================================== */}
        {mode !== 'forgot' && (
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
                  Enter your registered email (with '@' and domain) or 10-digit mobile number.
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
                    Must contain &quot;@&quot; and a valid domain (e.g. user@flora.org).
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
                      inputMode="numeric"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={regMobile}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setRegMobile(digits);
                      }}
                      placeholder="e.g. 9876543210 (10 digits)"
                      autoComplete="tel"
                      required
                      className="gateway-input"
                    />
                  </div>
                  <span className="field-helper-text">
                    Must be exactly 10 digits with no letters or special characters.
                  </span>
                </div>

                <div className="form-field-group">
                  <label htmlFor="reg-role" className="field-label">
                    Account Role <span className="required-star">*</span>
                  </label>
                  <div className="field-input-wrapper">
                    <Shield size={16} className="field-icon" />
                    <select
                      id="reg-role"
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value)}
                      className="gateway-input gateway-select"
                    >
                      <option value="student">Student (Default Viewer & Explorer)</option>
                      <option value="botanist">Botanist (Taxonomy & Morphology Contributor)</option>
                    </select>
                  </div>
                  <span className="field-helper-text">
                    By default, accounts are created as Student. Select Botanist for research contributions.
                  </span>
                </div>
              </>
            )}

            {/* Field: Password */}
            <div className="form-field-group">
              <div className="field-label-row">
                <label htmlFor="user-password" className="field-label">
                  Password <span className="required-star">*</span>
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={handleStartForgotPassword}
                    className="forgot-password-link"
                    title="Recover password with Multi-Factor Authentication"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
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
        )}

        {/* Instant Role Access (Student or Botanist by default, Admin option) */}
        {mode === 'signin' && (
          <div className="quick-access-section">
            <div className="login-quick-access-divider">
              <span>Instant Login • Choose Default Role</span>
            </div>

            <div className="quick-roles-container">
              {/* Default Option: Student */}
              <button
                type="button"
                onClick={() => handleQuickRoleLogin('student')}
                className="btn-quick-role student"
                title="Default: 1-Click Login as Student (Explore catalog & morphology)"
              >
                <div className="quick-role-main">
                  <div className="quick-role-icon-box student">
                    <GraduationCap size={18} />
                  </div>
                  <div className="quick-role-text-group">
                    <span className="quick-role-name">Login as Student</span>
                    <span className="quick-role-desc">Default Viewer & Taxonomy Explorer</span>
                  </div>
                </div>
                <span className="quick-role-tag student">Default</span>
              </button>

              {/* Botanist Option */}
              <button
                type="button"
                onClick={() => handleQuickRoleLogin('botanist')}
                className="btn-quick-role botanist"
                title="1-Click Login as Botanist (Taxonomy and morphology contributor)"
              >
                <div className="quick-role-main">
                  <div className="quick-role-icon-box botanist">
                    <Leaf size={18} />
                  </div>
                  <div className="quick-role-text-group">
                    <span className="quick-role-name">Login as Botanist</span>
                    <span className="quick-role-desc">Morphology & Plant Data Contributor</span>
                  </div>
                </div>
                <span className="quick-role-tag botanist">Botanist</span>
              </button>

              {/* Admin Option */}
              <button
                type="button"
                onClick={() => handleQuickRoleLogin('admin')}
                className="btn-quick-role admin"
                title="1-Click Login as Administrator"
              >
                <div className="quick-role-main">
                  <div className="quick-role-icon-box admin">
                    <ShieldAlert size={17} />
                  </div>
                  <div className="quick-role-text-group">
                    <span className="quick-role-name">Login as Admin</span>
                    <span className="quick-role-desc">Full System Administration</span>
                  </div>
                </div>
                <span className="quick-role-tag admin">Admin</span>
              </button>
            </div>

            <div style={{
              marginTop: '12px',
              padding: '10px 14px',
              borderRadius: '8px',
              fontSize: '11px',
              background: 'var(--color-surface-sunken, rgba(0,0,0,0.03))',
              border: '1px solid var(--color-border-subtle, rgba(0,0,0,0.08))',
              color: 'var(--color-text-muted, #666)',
              lineHeight: 1.5
            }}>
              <strong>Default Database Accounts:</strong><br />
              • Student: <code>student@floraindex.org</code> (Mobile: <code>9876543210</code>) / Pass: <code>StudentPass123!</code><br />
              • Botanist: <code>botanist@floraindex.org</code> (Mobile: <code>9876543211</code>) / Pass: <code>BotanistPass123!</code><br />
              <span style={{ opacity: 0.85 }}>Run <code>tools/supabase-auth-schema.sql</code> in Supabase to sync these accounts into your <code>profiles</code> table.</span>
            </div>
          </div>
        )}

        {/* ========================================================
            VIEW 2: MFA FORGOT PASSWORD - STEP 1 (IDENTIFY)
           ======================================================== */}
        {mode === 'forgot' && forgotStep === 'identify' && (
          <form onSubmit={handleInitiateMfa} className="login-gateway-form" noValidate>
            <div className="mfa-intro-banner">
              <ShieldCheck size={20} className="mfa-intro-icon" />
              <div>
                <h3 className="mfa-intro-title">Two-Factor Protected Recovery</h3>
                <p className="mfa-intro-desc">
                  To protect your account, password reset requires simultaneous verification through both your registered email and mobile channels.
                </p>
              </div>
            </div>

            <div className="form-field-group">
              <label htmlFor="mfa-identifier" className="field-label">
                Registered Email or Mobile Number <span className="required-star">*</span>
              </label>
              <div className="field-input-wrapper">
                <Mail size={16} className="field-icon" />
                <input
                  id="mfa-identifier"
                  type="text"
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="e.g. botanist@flora.org or 9876543210"
                  autoComplete="username"
                  required
                  autoFocus
                  className="gateway-input"
                />
              </div>
              <span className="field-helper-text">
                Enter your email with &quot;@&quot; and domain, or 10-digit mobile number (no letters).
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="gateway-submit-btn"
            >
              {isSubmitting ? (
                'Dispatching Codes...'
              ) : (
                <>
                  <ShieldCheck size={16} />
                  <span>Send Multi-Factor Verification Codes</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('signin')}
              className="mfa-back-link"
            >
              <ArrowLeft size={14} />
              <span>Back to Sign In</span>
            </button>
          </form>
        )}

        {/* ========================================================
            VIEW 2: MFA FORGOT PASSWORD - STEP 2 (DUAL FACTOR VERIFICATION)
           ======================================================== */}
        {mode === 'forgot' && forgotStep === 'verify_mfa' && (
          <form onSubmit={handleVerifyDualFactors} className="login-gateway-form" noValidate>
            <div className="mfa-dual-instructions">
              <p>
                Please enter the <strong>6-digit codes</strong> sent to both registered communication channels below:
              </p>
            </div>

            {/* Factor 1 Card: Email Code */}
            <div className="mfa-factor-card">
              <div className="mfa-factor-header">
                <div className="mfa-factor-title-wrap">
                  <Mail size={16} className="mfa-factor-icon email" />
                  <span className="mfa-factor-label">Factor 1: Email Code</span>
                </div>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isResending}
                  onClick={() => handleResendFactor('email')}
                  className="mfa-resend-inline-btn"
                  title="Resend email code"
                >
                  <RefreshCw size={12} className={isResending ? 'spinning' : ''} />
                  <span>{resendCooldown > 0 ? `${resendCooldown}s` : 'Resend'}</span>
                </button>
              </div>

              <div className="mfa-factor-channel">
                Dispatched to: <code>{mfaChallenge?.emailMasked || 'Registered Email'}</code>
              </div>

              <div className="mfa-factor-input-wrap">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={mfaEmailCode}
                  onChange={(e) => setMfaEmailCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                  placeholder="------"
                  className="mfa-otp-input"
                  required
                  autoFocus
                />
              </div>
            </div>

            {/* Factor 2 Card: Mobile SMS Code */}
            <div className="mfa-factor-card">
              <div className="mfa-factor-header">
                <div className="mfa-factor-title-wrap">
                  <Smartphone size={16} className="mfa-factor-icon phone" />
                  <span className="mfa-factor-label">Factor 2: Mobile SMS Code</span>
                </div>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isResending}
                  onClick={() => handleResendFactor('mobile')}
                  className="mfa-resend-inline-btn"
                  title="Resend SMS code"
                >
                  <RefreshCw size={12} className={isResending ? 'spinning' : ''} />
                  <span>{resendCooldown > 0 ? `${resendCooldown}s` : 'Resend'}</span>
                </button>
              </div>

              <div className="mfa-factor-channel">
                Dispatched to: <code>{mfaChallenge?.mobileMasked || 'Registered Mobile'}</code>
              </div>

              <div className="mfa-factor-input-wrap">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={mfaMobileCode}
                  onChange={(e) => setMfaMobileCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                  placeholder="------"
                  className="mfa-otp-input"
                  required
                />
              </div>
            </div>

            {/* Developer / Testing Demo Helper Box */}
            {mfaChallenge?.demoCodes && (
              <div className="mfa-demo-box">
                <div className="mfa-demo-header">
                  <div className="mfa-demo-title">
                    <Sparkles size={13} />
                    <span>Evaluation / Test Simulation Codes</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDemoCodeBox(!showDemoCodeBox)}
                    className="mfa-demo-toggle-btn"
                  >
                    {showDemoCodeBox ? 'Hide' : 'Show'}
                  </button>
                </div>

                {showDemoCodeBox && (
                  <div className="mfa-demo-body">
                    <div className="mfa-demo-codes-row">
                      <div className="mfa-demo-code-pill">
                        <span className="code-type">Email:</span>
                        <span className="code-value">{mfaChallenge.demoCodes.emailOtp}</span>
                      </div>
                      <div className="mfa-demo-code-pill">
                        <span className="code-type">SMS:</span>
                        <span className="code-value">{mfaChallenge.demoCodes.mobileOtp}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAutofillDemoCodes}
                      className="btn-autofill-demo"
                    >
                      Autofill Both Verification Codes
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="gateway-submit-btn"
            >
              {isSubmitting ? (
                'Validating Factors...'
              ) : (
                <>
                  <KeyRound size={16} />
                  <span>Verify Both Factors & Proceed</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setForgotStep('identify')}
              className="mfa-back-link"
            >
              <ArrowLeft size={14} />
              <span>Use a different identifier</span>
            </button>
          </form>
        )}

        {/* ========================================================
            VIEW 2: MFA FORGOT PASSWORD - STEP 3 (NEW PASSWORD)
           ======================================================== */}
        {mode === 'forgot' && forgotStep === 'new_password' && (
          <form onSubmit={handleCompletePasswordReset} className="login-gateway-form" noValidate>
            <div className="mfa-success-badge-card">
              <ShieldCheck size={24} className="mfa-success-icon" />
              <div>
                <h4 className="mfa-success-title">MFA Verification Confirmed</h4>
                <p className="mfa-success-desc">
                  Both independent factors successfully confirmed. Please enter your new password below.
                </p>
              </div>
            </div>

            {/* New Password */}
            <div className="form-field-group">
              <label htmlFor="mfa-new-password" className="field-label">
                New Password <span className="required-star">*</span>
              </label>
              <div className="field-input-wrapper">
                <Lock size={16} className="field-icon" />
                <input
                  id="mfa-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
                  required
                  autoFocus
                  className="gateway-input"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="field-eye-btn"
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="form-field-group">
              <label htmlFor="mfa-confirm-password" className="field-label">
                Confirm New Password <span className="required-star">*</span>
              </label>
              <div className="field-input-wrapper">
                <Lock size={16} className="field-icon" />
                <input
                  id="mfa-confirm-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repeat new password"
                  autoComplete="new-password"
                  required
                  className="gateway-input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="gateway-submit-btn"
            >
              {isSubmitting ? (
                'Updating Password...'
              ) : (
                <>
                  <Lock size={16} />
                  <span>Update Password & Return to Sign In</span>
                </>
              )}
            </button>
          </form>
        )}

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
          ) : mode === 'signup' ? (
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
          ) : (
            <p>
              Remember your password?{' '}
              <button
                type="button"
                onClick={() => handleModeSwitch('signin')}
                className="footer-switch-btn"
              >
                Sign In to Portal
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
