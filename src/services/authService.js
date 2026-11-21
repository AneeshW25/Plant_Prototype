import { supabase } from './supabaseClient';

// Format validation helper for Email
export function validateEmail(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Email address is required.' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return { valid: false, error: 'Please enter a valid email address (e.g. name@example.com).' };
  }
  return { valid: true, value: trimmed.toLowerCase() };
}

// Format validation helper for Mobile Number
export function validateMobile(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Mobile number is required.' };
  }
  const phoneClean = trimmed.replace(/[\s\-\(\)]/g, '');
  const phoneRegex = /^(\+?[0-9]{1,3})?[0-9]{10}$/;
  if (!phoneRegex.test(phoneClean)) {
    return { valid: false, error: 'Please enter a valid 10-digit mobile number.' };
  }
  return { valid: true, value: phoneClean };
}

// General identifier validator (accepts either email or mobile for Sign In)
export function validateIdentifier(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Email or mobile number is required.' };
  }

  const emailCheck = validateEmail(trimmed);
  if (emailCheck.valid) {
    return { valid: true, type: 'email', value: emailCheck.value };
  }

  const mobileCheck = validateMobile(trimmed);
  if (mobileCheck.valid) {
    return { valid: true, type: 'mobile', value: mobileCheck.value };
  }

  return {
    valid: false,
    error: 'Please enter a valid email address or 10-digit mobile number.',
  };
}

/**
 * Backend Sign Up: Registers with Full Name, Email, Mobile, and Password.
 * Client does not send role; database defaults role to 'student'.
 */
export async function backendSignUp({ fullName, email, mobile, password }) {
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

  if (!supabase) {
    return {
      success: false,
      error: 'Unable to connect to authentication server. Please check your Supabase configuration.',
    };
  }

  const cleanEmail = emailVal.value;
  const cleanMobile = mobileVal.value;
  const displayName = cleanName;

  try {
    const authPayload = {
      email: cleanEmail,
      password: cleanPass,
      options: {
        data: {
          full_name: cleanName,
          display_name: cleanName,
          email: cleanEmail,
          mobile: cleanMobile,
          identifier: cleanEmail,
        },
      },
    };

    const { data, error } = await supabase.auth.signUp(authPayload);

    if (error) {
      if (error.message?.toLowerCase().includes('already registered')) {
        return {
          success: false,
          error: 'An account with this email address already exists. Please sign in.',
        };
      }
      if (error.message?.toLowerCase().includes('fetch failed')) {
        return {
          success: false,
          error: 'Unable to connect, please try again.',
        };
      }
      if (error.message?.toLowerCase().includes('database error saving new user')) {
        return {
          success: false,
          error: 'Database trigger conflict: Run DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users; in Supabase SQL Editor.',
        };
      }
      return { success: false, error: error.message };
    }

    if (data?.user) {
      let userRole = 'student';
      try {
        // Query profile (if session exists)
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, display_name')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile?.role) {
          userRole = profile.role.toLowerCase();
        } else if (data.session) {
          // Profile does not exist yet: insert using only permitted columns
          const { data: inserted } = await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              email: cleanEmail,
              mobile: cleanMobile,
              identifier: cleanEmail,
              display_name: displayName,
            })
            .select('role, display_name')
            .maybeSingle();

          if (inserted?.role) {
            userRole = inserted.role.toLowerCase();
          }
        }
      } catch (profileErr) {
        console.warn('Profile sync notice:', profileErr?.message);
      }

      const appUser = {
        id: data.user.id,
        identifier: cleanEmail,
        email: cleanEmail,
        mobile: cleanMobile,
        role: userRole,
        displayName,
        loginTime: new Date().toISOString(),
      };

      return { success: true, user: appUser, session: data.session };
    }

    return {
      success: false,
      error: 'Account created, but verification may be required. Please check your email.',
    };
  } catch (err) {
    return {
      success: false,
      error: 'Unable to connect, please try again.',
    };
  }
}

/**
 * Backend Sign In: Authenticates via Supabase Auth and loads verified role from public.profiles.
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

  if (!supabase) {
    return {
      success: false,
      error: 'Unable to connect to authentication server. Please check your Supabase configuration.',
    };
  }

  const cleanId = validation.value;

  try {
    const credentials = {
      password: cleanPass,
    };

    if (validation.type === 'email') {
      credentials.email = cleanId;
    } else {
      credentials.phone = cleanId.startsWith('+') ? cleanId : `+91${cleanId}`;
    }

    const { data, error } = await supabase.auth.signInWithPassword(credentials);

    if (error) {
      if (error.message?.toLowerCase().includes('fetch failed')) {
        return {
          success: false,
          error: 'Unable to connect, please try again.',
        };
      }
      return {
        success: false,
        error: error.message || 'Invalid email/mobile or password.',
      };
    }

    if (!data?.user) {
      return {
        success: false,
        error: 'Unable to sign in. User record not returned.',
      };
    }

    // Fetch verified role and profile from public.profiles
    let userRole = 'student';
    let displayName = cleanId.split('@')[0];
    let userEmail = data.user.email || cleanId;
    let userMobile = data.user.phone || '';

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, display_name, email, mobile')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile) {
        if (profile.role) userRole = profile.role.toLowerCase();
        if (profile.display_name) displayName = profile.display_name;
        if (profile.email) userEmail = profile.email;
        if (profile.mobile) userMobile = profile.mobile;
      } else {
        // First login: profile does not exist yet, create with allowed columns
        const { data: newProfile } = await supabase
          .from('profiles')
          .insert({
            id: data.user.id,
            email: userEmail,
            mobile: userMobile,
            identifier: cleanId,
            display_name: displayName,
          })
          .select('role, display_name')
          .maybeSingle();

        if (newProfile?.role) {
          userRole = newProfile.role.toLowerCase();
        }
      }
    } catch (profileErr) {
      console.warn('Profile fetch notice:', profileErr?.message);
    }

    const appUser = {
      id: data.user.id,
      identifier: cleanId,
      email: userEmail,
      mobile: userMobile,
      role: userRole,
      displayName,
      loginTime: new Date().toISOString(),
    };

    return { success: true, user: appUser, session: data.session };
  } catch (err) {
    return {
      success: false,
      error: 'Unable to connect, please try again.',
    };
  }
}

/**
 * Backend Sign Out
 */
export async function backendSignOut() {
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Supabase sign-out notice:', e.message);
    }
  }
}
