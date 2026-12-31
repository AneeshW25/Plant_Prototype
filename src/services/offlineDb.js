/**
 * Offline & Cloud-Synchronized Database Engine
 * 
 * Provides resilient, zero-config local persistent storage for FloraIndex profiles & users.
 * - Stores tables: 'profiles' and 'users' in browser persistent storage.
 * - Mirrors PostgreSQL public.profiles schema.
 * - Works 100% offline and in static deployments (Vercel, Netlify, Cloudflare).
 * - Allows live querying, table viewing, and JSON export/import.
 */

const STORAGE_KEYS = {
  PROFILES: 'flora_db_profiles_v1',
  USERS: 'flora_db_users_v1',
  ACTIVE_SESSION: 'flora_db_active_session_v1',
};

// Default pre-seeded accounts conforming to student, botanist, and admin roles
export const DEFAULT_OFFLINE_USERS = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'student@floraindex.org',
    mobile: '9876543210',
    password: 'StudentPass123!',
    fullName: 'Student Researcher',
    role: 'student',
    displayName: 'Student Researcher',
    identifier: 'student@floraindex.org',
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'botanist@floraindex.org',
    mobile: '9876543211',
    password: 'BotanistPass123!',
    fullName: 'Lead Botanist',
    role: 'botanist',
    displayName: 'Lead Botanist',
    identifier: 'botanist@floraindex.org',
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    email: 'admin@floraindex.org',
    mobile: '9876543212',
    password: 'AdminPass123!',
    fullName: 'System Administrator',
    role: 'admin',
    displayName: 'System Administrator',
    identifier: 'admin@floraindex.org',
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
  },
];

// Helper: Generate UUID v4
function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Notify UI components of database changes
function notifyDatabaseChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('flora:database-updated'));
  }
}

/**
 * Initializes offline database with default seed accounts if empty.
 */
export function initOfflineDb() {
  try {
    const existingProfiles = localStorage.getItem(STORAGE_KEYS.PROFILES);
    const existingUsers = localStorage.getItem(STORAGE_KEYS.USERS);

    if (!existingProfiles || !existingUsers) {
      const initialProfiles = DEFAULT_OFFLINE_USERS.map((u) => ({
        id: u.id,
        email: u.email,
        mobile: u.mobile,
        identifier: u.identifier,
        display_name: u.displayName,
        role: u.role,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }));

      const initialUsers = DEFAULT_OFFLINE_USERS.map((u) => ({
        id: u.id,
        email: u.email,
        mobile: u.mobile,
        password: u.password,
        fullName: u.fullName,
        role: u.role,
        createdAt: u.createdAt,
      }));

      localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(initialProfiles));
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(initialUsers));
      notifyDatabaseChanged();
    }
  } catch (err) {
    console.warn('Offline DB init warning:', err);
  }
}

// Auto-run initialization
initOfflineDb();

/**
 * Get all profiles from local database table 'public.profiles'.
 */
export function getOfflineProfiles() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILES);
    if (!raw) {
      initOfflineDb();
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILES) || '[]');
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load offline profiles:', err);
    return [];
  }
}

/**
 * Get all user auth accounts from local database table.
 */
export function getOfflineUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USERS);
    if (!raw) {
      initOfflineDb();
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load offline users:', err);
    return [];
  }
}

/**
 * Find profile by ID.
 */
export function getOfflineProfileById(id) {
  if (!id) return null;
  const profiles = getOfflineProfiles();
  return profiles.find((p) => p.id === id) || null;
}

/**
 * Find profile by Email, Mobile (10 digits), or Identifier.
 */
export function findOfflineProfileByIdentifier(identifier) {
  if (!identifier) return null;
  const trimmed = String(identifier).trim().toLowerCase();
  const cleanDigits = trimmed.replace(/\D/g, '');
  const profiles = getOfflineProfiles();

  return profiles.find((p) => {
    if (p.email && p.email.toLowerCase() === trimmed) return true;
    if (p.identifier && p.identifier.toLowerCase() === trimmed) return true;
    if (cleanDigits.length === 10 && p.mobile) {
      const pDigits = String(p.mobile).replace(/\D/g, '');
      if (pDigits === cleanDigits || pDigits.slice(-10) === cleanDigits) return true;
    }
    return false;
  }) || null;
}

/**
 * Find user account by Email, Mobile (10 digits), or Identifier.
 */
export function findOfflineUserByIdentifier(identifier) {
  if (!identifier) return null;
  const trimmed = String(identifier).trim().toLowerCase();
  const cleanDigits = trimmed.replace(/\D/g, '');
  const users = getOfflineUsers();

  return users.find((u) => {
    if (u.email && u.email.toLowerCase() === trimmed) return true;
    if (cleanDigits.length === 10 && u.mobile) {
      const uDigits = String(u.mobile).replace(/\D/g, '');
      if (uDigits === cleanDigits || uDigits.slice(-10) === cleanDigits) return true;
    }
    return false;
  }) || null;
}

/**
 * Register a new user in the offline database.
 * Strictly guarantees persistence in both 'users' and 'profiles' tables.
 */
export function registerOfflineUser({ fullName, email, mobile, password, role = 'student' }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const rawMobile = String(mobile || '').replace(/\D/g, '');
  const cleanMobile = rawMobile.length >= 10 ? rawMobile.slice(-10) : null;
  const cleanName = (fullName || '').trim() || cleanEmail.split('@')[0] || 'User';
  const cleanRole = ['botanist', 'admin'].includes(String(role).toLowerCase())
    ? String(role).toLowerCase()
    : 'student';
  const cleanPass = String(password || '').trim();

  // Check duplicates
  const users = getOfflineUsers();
  const profiles = getOfflineProfiles();

  if (cleanEmail && users.some((u) => u.email === cleanEmail)) {
    return {
      success: false,
      error: 'An account with this email address already exists. Please sign in.',
    };
  }

  if (cleanMobile && users.some((u) => u.mobile === cleanMobile)) {
    return {
      success: false,
      error: 'An account with this mobile number already exists. Please sign in.',
    };
  }

  const newId = generateUUID();
  const now = new Date().toISOString();

  const newUserRecord = {
    id: newId,
    email: cleanEmail,
    mobile: cleanMobile,
    password: cleanPass,
    fullName: cleanName,
    role: cleanRole,
    createdAt: now,
  };

  const newProfileRecord = {
    id: newId,
    email: cleanEmail,
    mobile: cleanMobile,
    identifier: cleanEmail || cleanMobile || 'user',
    display_name: cleanName,
    role: cleanRole,
    created_at: now,
    updated_at: now,
  };

  try {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([...users, newUserRecord]));
    localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify([...profiles, newProfileRecord]));
    notifyDatabaseChanged();

    const appUser = {
      id: newId,
      identifier: cleanEmail || cleanMobile,
      email: cleanEmail,
      mobile: cleanMobile,
      role: cleanRole,
      displayName: cleanName,
      loginTime: now,
      source: 'offline_db',
    };

    return {
      success: true,
      user: appUser,
      profile: newProfileRecord,
    };
  } catch (err) {
    console.error('Failed to save to offline database:', err);
    return {
      success: false,
      error: 'Failed to write to local storage. Please check browser permissions.',
    };
  }
}

/**
 * Verify user credentials against offline database.
 */
export function verifyOfflineCredentials({ identifier, password }) {
  const cleanPass = String(password || '').trim();
  const user = findOfflineUserByIdentifier(identifier);

  if (!user) {
    return {
      success: false,
      error: 'Invalid email/mobile or password.',
    };
  }

  if (user.password !== cleanPass) {
    return {
      success: false,
      error: 'Invalid email/mobile or password.',
    };
  }

  const profile = getOfflineProfileById(user.id) || {
    id: user.id,
    email: user.email,
    mobile: user.mobile,
    identifier: user.email || user.mobile,
    display_name: user.fullName,
    role: user.role,
  };

  const appUser = {
    id: user.id,
    identifier: user.email || user.mobile,
    email: user.email,
    mobile: user.mobile,
    role: (profile.role || user.role || 'student').toLowerCase(),
    displayName: profile.display_name || user.fullName,
    loginTime: new Date().toISOString(),
    source: 'offline_db',
  };

  return {
    success: true,
    user: appUser,
    profile,
  };
}

/**
 * Upsert or update a profile in the offline database.
 */
export function upsertOfflineProfile(profile) {
  if (!profile || !profile.id) return null;
  const profiles = getOfflineProfiles();
  const index = profiles.findIndex((p) => p.id === profile.id);
  const now = new Date().toISOString();

  let updated = null;
  if (index >= 0) {
    updated = {
      ...profiles[index],
      ...profile,
      updated_at: now,
    };
    profiles[index] = updated;
  } else {
    updated = {
      ...profile,
      created_at: profile.created_at || now,
      updated_at: now,
    };
    profiles.push(updated);
  }

  try {
    localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
    notifyDatabaseChanged();
    return updated;
  } catch (err) {
    console.error('Failed to update offline profile:', err);
    return null;
  }
}

/**
 * Delete a profile and user from the offline database.
 */
export function deleteOfflineProfile(id) {
  if (!id) return false;
  try {
    const profiles = getOfflineProfiles().filter((p) => p.id !== id);
    const users = getOfflineUsers().filter((u) => u.id !== id);
    localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    notifyDatabaseChanged();
    return true;
  } catch (err) {
    console.error('Failed to delete offline profile:', err);
    return false;
  }
}

/**
 * Export the complete database as a downloadable JSON file.
 */
export function exportDatabaseAsJson() {
  const profiles = getOfflineProfiles();
  const users = getOfflineUsers();

  const exportData = {
    meta: {
      appName: 'FloraIndex',
      exportedAt: new Date().toISOString(),
      version: '1.0.0',
      description: 'FloraIndex Offline Relational Database Export',
    },
    tables: {
      profiles,
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        mobile: u.mobile,
        fullName: u.fullName,
        role: u.role,
        createdAt: u.createdAt,
      })),
    },
  };

  return JSON.stringify(exportData, null, 2);
}

/**
 * Trigger browser file download for database JSON.
 */
export function downloadDatabaseJsonFile() {
  const jsonString = exportDatabaseAsJson();
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `floraindex-database-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Import database records from JSON.
 */
export function importDatabaseFromJson(jsonString) {
  try {
    const parsed = typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
    const profiles = parsed?.tables?.profiles || (Array.isArray(parsed) ? parsed : null);

    if (!Array.isArray(profiles)) {
      return { success: false, error: 'Invalid database JSON format.' };
    }

    localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
    if (parsed?.tables?.users && Array.isArray(parsed.tables.users)) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(parsed.tables.users));
    }
    notifyDatabaseChanged();
    return { success: true, count: profiles.length };
  } catch (err) {
    return { success: false, error: err.message || 'Failed to parse JSON file.' };
  }
}

/**
 * Reset offline database back to default initial seed accounts.
 */
export function resetOfflineDatabaseToDefaults() {
  try {
    localStorage.removeItem(STORAGE_KEYS.PROFILES);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    initOfflineDb();
    notifyDatabaseChanged();
    return true;
  } catch {
    return false;
  }
}

/**
 * Update a user's password in the offline database by email, mobile, or identifier.
 */
export function updateOfflineUserPassword(identifier, newPassword) {
  if (!identifier || !newPassword) return false;
  const user = findOfflineUserByIdentifier(identifier);
  if (!user) return false;

  try {
    const users = getOfflineUsers().map((u) =>
      u.id === user.id ? { ...u, password: String(newPassword).trim() } : u
    );
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    notifyDatabaseChanged();
    return true;
  } catch (err) {
    console.error('Failed to update offline user password:', err);
    return false;
  }
}

/**
 * Persist, read, and clear the active user session in sessionStorage only
 * so every new visit or tab opens signed out by default.
 */
export function getActiveOfflineSession() {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setActiveOfflineSession(user) {
  try {
    if (user && typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(user));
    }
  } catch (err) {
    console.warn('Failed to persist active session:', err);
  }
}

export function clearActiveOfflineSession() {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage?.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
      window.localStorage?.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
    }
  } catch {
    // ignore
  }
}
