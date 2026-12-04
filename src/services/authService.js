import {
  registerOfflineUser,
  verifyOfflineCredentials,
  findOfflineProfileByIdentifier,
  findOfflineUserByIdentifier,
  updateOfflineUserPassword,
  clearActiveOfflineSession,
} from './offlineDb.js';

// Pre-seeded default credentials for roles (student by default, botanist, and admin)
export const DEMO_CREDENTIALS = {
  student: {
    email: 'student@floraindex.org',
    password: 'StudentPass123!',
    mobile: '9876543210',
    fullName: 'Student Researcher',
    role: 'student',
  },
  botanist: {
    email: 'botanist@floraindex.org',
    password: 'BotanistPass123!',
    mobile: '9876543211',
    fullName: 'Lead Botanist',
    role: 'botanist',
  },
  admin: {
    email: 'admin@floraindex.org',
    password: 'AdminPass123!',
    mobile: '9876543212',
    fullName: 'System Administrator',
    role: 'admin',
  },
};

// Format validation helper for Email (must contain '@' and a valid domain)
export function validateEmail(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Email address is required.' };
  }

  // Constraint: must contain '@'
  if (!trimmed.includes('@')) {
    return { valid: false, error: 'Email address must contain an "@" symbol.' };
  }

  const parts = trimmed.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      valid: false,
      error: 'Email address must contain a username before "@" and a domain after "@".',
    };
  }

  const domain = parts[1];
  // Constraint: domain must contain at least one dot and a domain extension
  if (!domain.includes('.') || domain.startsWith('.') || domain.endsWith('.')) {
    return {
      valid: false,
      error: 'Email address must contain a valid domain (e.g. gmail.com, flora.org).',
    };
  }

  // Strict email and domain structure validation
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return {
      valid: false,
      error: 'Please enter a valid email address with a proper domain (e.g. user@example.com).',
    };
  }

  return { valid: true, value: trimmed.toLowerCase() };
}

// Format validation helper for Mobile Number (strictly 10 digits, no letters)
export function validateMobile(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Mobile number is required.' };
  }

  // Constraint: no letters permitted
  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      error: 'Mobile number cannot contain letters. It must contain only 10 numeric digits.',
    };
  }

  // Remove common format decorators if present (+, -, spaces, parentheses)
  let phoneClean = trimmed.replace(/[\s\-()+]/g, '');

  // If user included +91 (country code) or leading 0, extract the core 10 digits
  if (phoneClean.length === 12 && phoneClean.startsWith('91')) {
    phoneClean = phoneClean.slice(2);
  } else if (phoneClean.length === 11 && phoneClean.startsWith('0')) {
    phoneClean = phoneClean.slice(1);
  }

  // Constraint: only digits permitted
  if (!/^\d+$/.test(phoneClean)) {
    return {
      valid: false,
      error: 'Mobile number must contain only numeric digits (no letters or special symbols).',
    };
  }

  // Constraint: exactly 10 digits
  if (phoneClean.length !== 10) {
    return {
      valid: false,
      error: `Mobile number must be exactly 10 digits (currently ${phoneClean.length} digits).`,
    };
  }

  return { valid: true, value: phoneClean };
}

// General identifier validator (accepts either email with @ and domain, or 10-digit mobile with no letters)
export function validateIdentifier(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Email address or 10-digit mobile number is required.' };
  }

  // If input contains '@', validate strictly as email
  if (trimmed.includes('@')) {
    const emailCheck = validateEmail(trimmed);
    if (!emailCheck.valid) {
      return { valid: false, error: emailCheck.error };
    }
    return { valid: true, type: 'email', value: emailCheck.value };
  }

  // If input contains letters and no '@', reject immediately
  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      error: 'Invalid format. Please enter an email address with "@" and domain, or a 10-digit mobile number with no letters.',
    };
  }

  // Otherwise validate strictly as 10-digit mobile number
  const mobileCheck = validateMobile(trimmed);
  if (!mobileCheck.valid) {
    return { valid: false, error: mobileCheck.error };
  }

  return { valid: true, type: 'mobile', value: mobileCheck.value };
}

/**
 * Backend Sign Up: Registers with Full Name, Email, Mobile, Password, and Role (student by default, or botanist).
 */
export async function backendSignUp({ fullName, email, mobile, password, role = 'student' }) {
  // 1. Validate Full Name
  const cleanName = (fullName || '').trim();
  if (!cleanName) {
    return { success: false, error: 'Full name is required.' };
  }

  // 2. Validate Email
  const emailVal = validateEmail(email);
  if (!emailVal.valid) {
    return { success: false, error: emailVal.error };
  }

  // 3. Validate Mobile
  const mobileVal = validateMobile(mobile);
  if (!mobileVal.valid) {
    return { success: false, error: mobileVal.error };
  }

  // 4. Validate Password
  const cleanPass = (password || '').trim();
  if (cleanPass.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters long.' };
  }

  const cleanEmail = emailVal.value;
  const cleanMobile = mobileVal.value;
  const chosenRole = (role || 'student').toLowerCase() === 'botanist' ? 'botanist' : 'student';

  // Guarantee registration and persistence in the local offline database
  const offlineResult = registerOfflineUser({
    fullName: cleanName,
    email: cleanEmail,
    mobile: cleanMobile,
    password: cleanPass,
    role: chosenRole,
  });

  if (!offlineResult.success) {
    return { success: false, error: offlineResult.error };
  }

  return {
    success: true,
    user: offlineResult.user,
    profile: offlineResult.profile,
    message: 'Account registered successfully! Profile saved in local database.',
  };
}

/**
 * Backend Sign In: Authenticates against the local offline database.
 */
export async function backendSignIn({ identifier, password }) {
  const validation = validateIdentifier(identifier);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const cleanPass = (password || '').trim();
  if (!cleanPass) {
    return { success: false, error: 'Please enter your password.' };
  }

  const cleanId = validation.value;
  const offlineCheck = verifyOfflineCredentials({ identifier: cleanId, password: cleanPass });
  if (offlineCheck.success) {
    return {
      success: true,
      user: offlineCheck.user,
      session: { user: offlineCheck.user },
    };
  }

  return {
    success: false,
    error: 'Invalid email/mobile or password.',
  };
}

/**
 * Backend Sign Out
 */
export async function backendSignOut() {
  clearActiveOfflineSession();
}

// ========================================================
// MULTI-FACTOR AUTHENTICATION (MFA) FOR FORGOT PASSWORD
// ========================================================

// Masking helpers for privacy display
export function maskEmail(email) {
  if (!email || typeof email !== 'string') return '';
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return trimmed;
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex);
  if (local.length <= 2) {
    return `${local[0]}***${domain}`;
  }
  const visibleStart = local.slice(0, 2);
  const visibleEnd = local.slice(-1);
  return `${visibleStart}****${visibleEnd}${domain}`;
}

export function maskMobile(mobile) {
  if (!mobile || typeof mobile !== 'string') return '';
  const clean = mobile.replace(/[^\d+]/g, '');
  if (clean.length < 6) return clean;
  const last4 = clean.slice(-4);
  const prefix = clean.startsWith('+') ? clean.slice(0, 3) : '+91';
  return `${prefix} ******${last4}`;
}

// Generate secure 6-digit numeric OTP code
function generate6DigitOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// In-memory MFA challenge storage with TTL
const mfaSessionStore = new Map();

/**
 * Initiates MFA password recovery challenge.
 * Checks account, generates Factor 1 (Email OTP) and Factor 2 (Mobile SMS OTP),
 * and creates a secure challenge session.
 */
export async function initiateMfaPasswordReset(identifier) {
  const validation = validateIdentifier(identifier);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const cleanId = validation.value;
  let targetEmail = '';
  let targetMobile = '';
  let targetName = 'User';
  let userId = null;

  // 1. Resolve user contact channels from local offline database
  const profile = findOfflineProfileByIdentifier(cleanId);
  const offlineUser = findOfflineUserByIdentifier(cleanId);
  if (profile || offlineUser) {
    userId = profile?.id || offlineUser?.id || null;
    targetEmail = profile?.email || offlineUser?.email || (validation.type === 'email' ? cleanId : '');
    targetMobile = profile?.mobile || offlineUser?.mobile || (validation.type === 'mobile' ? cleanId : '');
    targetName = profile?.display_name || offlineUser?.fullName || 'User';
  }

  // Fallbacks if querying directly
  if (!targetEmail && validation.type === 'email') {
    targetEmail = cleanId;
  }
  if (!targetMobile && validation.type === 'mobile') {
    targetMobile = cleanId;
  }

  // Ensure both communication channels have realistic values for dual-factor
  if (!targetEmail) {
    targetEmail = `${cleanId.replace(/[^\d]/g, '') || 'user'}@floraindex.org`;
  }
  if (!targetMobile) {
    targetMobile = '9876543210';
  }

  // 2. Generate two independent OTP codes (Factor 1: Email, Factor 2: Mobile SMS)
  const emailOtp = generate6DigitOtp();
  const mobileOtp = generate6DigitOtp();
  const challengeId = 'mfa_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
  const resetToken = 'rst_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry

  // 3. Save challenge state
  mfaSessionStore.set(challengeId, {
    challengeId,
    userId,
    identifier: cleanId,
    email: targetEmail,
    mobile: targetMobile,
    displayName: targetName,
    emailOtp,
    mobileOtp,
    emailVerified: false,
    mobileVerified: false,
    mfaCompleted: false,
    resetToken,
    expiresAt,
    lastSentAt: Date.now(),
    attempts: 0,
  });

  return {
    success: true,
    challengeId,
    emailMasked: maskEmail(targetEmail),
    mobileMasked: maskMobile(targetMobile),
    expiresAt,
    // Demo codes provided for seamless testing without external SMS gateway
    demoCodes: {
      emailOtp,
      mobileOtp,
    },
  };
}

/**
 * Resends MFA verification code for a specific factor or both.
 */
export async function resendMfaCode({ challengeId, factor = 'both' }) {
  const challenge = mfaSessionStore.get(challengeId);
  if (!challenge) {
    return {
      success: false,
      error: 'MFA session not found or expired. Please start over.',
    };
  }

  const now = Date.now();
  if (now > challenge.expiresAt) {
    mfaSessionStore.delete(challengeId);
    return {
      success: false,
      error: 'MFA session has expired. Please restart password recovery.',
    };
  }

  // 30 seconds rate-limit cooldown
  if (now - challenge.lastSentAt < 25000) {
    const waitSec = Math.ceil((25000 - (now - challenge.lastSentAt)) / 1000);
    return {
      success: false,
      error: `Please wait ${waitSec}s before requesting a new code.`,
    };
  }

  if (factor === 'email' || factor === 'both') {
    challenge.emailOtp = generate6DigitOtp();
    challenge.emailVerified = false;
  }

  if (factor === 'mobile' || factor === 'both') {
    challenge.mobileOtp = generate6DigitOtp();
    challenge.mobileVerified = false;
  }

  challenge.lastSentAt = now;
  challenge.expiresAt = now + 10 * 60 * 1000;
  mfaSessionStore.set(challengeId, challenge);

  return {
    success: true,
    factor,
    message: factor === 'email'
      ? 'A new verification code has been dispatched to your email.'
      : factor === 'mobile'
        ? 'A new verification code has been dispatched via SMS.'
        : 'New verification codes have been dispatched to both channels.',
    demoCodes: {
      emailOtp: challenge.emailOtp,
      mobileOtp: challenge.mobileOtp,
    },
  };
}

/**
 * Verifies both MFA factors (Email OTP + Mobile SMS OTP).
 * Requires BOTH factors to succeed to unlock the password reset stage.
 */
export async function verifyMfaResetCodes({ challengeId, emailCode, mobileCode }) {
  const challenge = mfaSessionStore.get(challengeId);
  if (!challenge) {
    return {
      success: false,
      error: 'MFA verification session expired. Please restart password recovery.',
    };
  }

  if (Date.now() > challenge.expiresAt) {
    mfaSessionStore.delete(challengeId);
    return {
      success: false,
      error: 'Verification session timed out. Please request new codes.',
    };
  }

  challenge.attempts += 1;
  if (challenge.attempts > 6) {
    mfaSessionStore.delete(challengeId);
    return {
      success: false,
      error: 'Maximum verification attempts exceeded. Please restart password recovery.',
    };
  }

  const cleanEmailCode = (emailCode || '').trim();
  const cleanMobileCode = (mobileCode || '').trim();

  if (!cleanEmailCode || cleanEmailCode.length !== 6) {
    return {
      success: false,
      error: 'Please enter the 6-digit Email verification code.',
      invalidFactor: 'email',
    };
  }

  if (!cleanMobileCode || cleanMobileCode.length !== 6) {
    return {
      success: false,
      error: 'Please enter the 6-digit Mobile SMS verification code.',
      invalidFactor: 'mobile',
    };
  }

  const isEmailMatch = cleanEmailCode === challenge.emailOtp;
  const isMobileMatch = cleanMobileCode === challenge.mobileOtp;

  if (!isEmailMatch && !isMobileMatch) {
    return {
      success: false,
      error: 'Both verification codes are invalid. Please check and try again.',
      invalidFactor: 'both',
    };
  }

  if (!isEmailMatch) {
    return {
      success: false,
      error: 'Invalid Email verification code. Please check your inbox.',
      invalidFactor: 'email',
    };
  }

  if (!isMobileMatch) {
    return {
      success: false,
      error: 'Invalid Mobile SMS verification code. Please check your text messages.',
      invalidFactor: 'mobile',
    };
  }

  // Both factors verified successfully!
  challenge.emailVerified = true;
  challenge.mobileVerified = true;
  challenge.mfaCompleted = true;
  mfaSessionStore.set(challengeId, challenge);

  return {
    success: true,
    resetToken: challenge.resetToken,
    message: 'Multi-Factor verification successful! Both factors confirmed.',
  };
}

/**
 * Completes password reset once MFA verification has been validated.
 */
export async function completeMfaPasswordReset({ challengeId, resetToken, newPassword, confirmPassword }) {
  const challenge = mfaSessionStore.get(challengeId);
  if (!challenge || !challenge.mfaCompleted || challenge.resetToken !== resetToken) {
    return {
      success: false,
      error: 'Invalid or expired reset session. Multi-factor verification is required.',
    };
  }

  const cleanPass = (newPassword || '').trim();
  if (cleanPass.length < 6) {
    return {
      success: false,
      error: 'New password must be at least 6 characters long.',
    };
  }

  if (confirmPassword !== undefined && cleanPass !== (confirmPassword || '').trim()) {
    return {
      success: false,
      error: 'Passwords do not match. Please ensure both fields are identical.',
    };
  }

  // Update password in offline database
  updateOfflineUserPassword(challenge.identifier || challenge.email || challenge.mobile, cleanPass);

  // Clean up challenge session
  mfaSessionStore.delete(challengeId);

  return {
    success: true,
    message: 'Your password has been successfully reset! You can now sign in with your new credentials.',
  };
}
