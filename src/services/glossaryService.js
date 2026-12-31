import { supabase } from './supabaseClient.js';
import { getActiveOfflineSession } from './offlineDb.js';
import { hasRolePermission, normalizeRole, PERMISSIONS } from '../utils/rbac.js';
import {
  CUSTOM_GLOSSARY_STORAGE_KEY,
  getCustomGlossaryEntries,
  registerCustomGlossaryTerms
} from '../utils/botanicalGlossary.js';

function dispatchGlossaryUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('flora:glossary-updated'));
  }
}

function readLocalCustomTerms() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return getCustomGlossaryEntries();
  }
  try {
    const raw = window.localStorage.getItem(CUSTOM_GLOSSARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalCustomTerms(entries) {
  const registered = registerCustomGlossaryTerms(entries);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CUSTOM_GLOSSARY_STORAGE_KEY, JSON.stringify(registered));
    } catch (err) {
      console.warn('Could not persist custom glossary terms locally:', err?.message || err);
    }
  }
  dispatchGlossaryUpdated();
  return registered;
}

async function assertAdminPermission() {
  const session = getActiveOfflineSession();
  if (session) {
    if (!hasRolePermission(session.role, PERMISSIONS.MODIFY)) {
      throw new Error('Unauthorized: Admin access is required to manage glossary terms.');
    }
    return session;
  }

  if (supabase) {
    try {
      const { data } = await supabase.auth.getUser();
      const user = data?.user;
      if (user) {
        let role = normalizeRole(user.user_metadata?.role);
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .maybeSingle();
          if (profile?.role) {
            role = normalizeRole(profile.role);
          }
        } catch {
          // Fall back to user metadata role
        }
        if (hasRolePermission(role, PERMISSIONS.MODIFY)) {
          return { id: user.id, role };
        }
      }
    } catch {
      // Fall through to error
    }
  }

  throw new Error('Unauthorized: Admin access is required to manage glossary terms.');
}

function normalizeGlossaryPayload(input) {
  const term = String(input?.term || '').trim();
  const definition = String(input?.definition || '').trim();
  if (!term) {
    throw new Error('Botanical term is required.');
  }
  if (!definition) {
    throw new Error('Definition is required.');
  }

  const images = Array.isArray(input?.images)
    ? input.images.map((item) => String(item || '').trim()).filter(Boolean)
    : [];

  const now = new Date().toISOString();
  const slug = term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'term';

  return {
    id: input?.id || `custom-${slug}-${Date.now().toString(36)}`,
    term,
    definition,
    images,
    isCustom: true,
    created_at: input?.created_at || now,
    updated_at: now
  };
}

export function getCustomGlossaryTerms() {
  const local = readLocalCustomTerms();
  if (local.length > 0) {
    return registerCustomGlossaryTerms(local);
  }
  return getCustomGlossaryEntries();
}

export async function fetchAndSyncCustomGlossaryTerms() {
  const localTerms = readLocalCustomTerms();
  registerCustomGlossaryTerms(localTerms);

  if (!supabase) {
    return getCustomGlossaryEntries();
  }

  try {
    const { data, error } = await supabase
      .from('glossary_terms')
      .select('id, term, definition, images, created_at, updated_at')
      .order('term', { ascending: true });

    if (error || !Array.isArray(data)) {
      return getCustomGlossaryEntries();
    }

    const byId = new Map();
    for (const row of data) {
      byId.set(row.id, { ...row, isCustom: true });
    }
    for (const local of localTerms) {
      if (local?.id && !byId.has(local.id)) {
        byId.set(local.id, { ...local, isCustom: true });
      }
    }

    return writeLocalCustomTerms(Array.from(byId.values()));
  } catch {
    return getCustomGlossaryEntries();
  }
}

export async function saveCustomGlossaryTerm(input) {
  await assertAdminPermission();

  const existingList = readLocalCustomTerms();
  const requestedTermKey = String(input?.term || '').trim().toLowerCase();

  let existingMatch = null;
  if (input?.id) {
    existingMatch = existingList.find((item) => item.id === input.id) || null;
  } else if (requestedTermKey) {
    existingMatch =
      existingList.find((item) => String(item.term || '').trim().toLowerCase() === requestedTermKey) ||
      null;
  }

  const record = normalizeGlossaryPayload({
    ...input,
    id: existingMatch?.id || input?.id || undefined,
    created_at: existingMatch?.created_at || input?.created_at || undefined
  });

  const nextList = existingMatch
    ? existingList.map((item) => (item.id === existingMatch.id ? record : item))
    : [record, ...existingList];

  writeLocalCustomTerms(nextList);

  let synced = false;
  if (supabase) {
    try {
      const { error } = await supabase.from('glossary_terms').upsert(
        {
          id: record.id,
          term: record.term,
          definition: record.definition,
          images: record.images,
          created_at: record.created_at,
          updated_at: record.updated_at
        },
        { onConflict: 'id' }
      );
      if (!error) {
        synced = true;
      } else {
        console.warn('Supabase glossary_terms upsert notice:', error.message);
      }
    } catch (err) {
      console.warn('Supabase glossary_terms upsert error:', err?.message || err);
    }
  }

  return { entry: record, synced };
}

export async function deleteCustomGlossaryTerm(termId) {
  await assertAdminPermission();

  if (!termId) {
    throw new Error('Missing glossary term identifier.');
  }

  const existingList = readLocalCustomTerms();
  const nextList = existingList.filter((item) => item.id !== termId);
  writeLocalCustomTerms(nextList);

  if (supabase) {
    try {
      const { error } = await supabase.from('glossary_terms').delete().eq('id', termId);
      if (error) {
        console.warn('Supabase glossary_terms delete notice:', error.message);
      }
    } catch (err) {
      console.warn('Supabase glossary_terms delete error:', err?.message || err);
    }
  }

  return nextList;
}
