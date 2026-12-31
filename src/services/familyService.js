import { supabase } from './supabaseClient.js';
import { getActiveOfflineSession } from './offlineDb.js';
import { hasRolePermission, normalizeRole, PERMISSIONS } from '../utils/rbac.js';
import { cleanTaxonName } from '../utils/taxonomy.js';
import {
  CUSTOM_FAMILIES_STORAGE_KEY,
  getCustomFamiliesList,
  registerCustomFamilies
} from '../data/familyData.js';

function dispatchFamiliesUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('flora:families-updated'));
  }
}

function readLocalCustomFamilies() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return getCustomFamiliesList();
  }
  try {
    const raw = window.localStorage.getItem(CUSTOM_FAMILIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalCustomFamilies(entries) {
  const registered = registerCustomFamilies(entries);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CUSTOM_FAMILIES_STORAGE_KEY, JSON.stringify(registered));
    } catch (err) {
      console.warn('Could not persist custom family edits locally:', err?.message || err);
    }
  }
  dispatchFamiliesUpdated();
  return registered;
}

async function assertAdminPermission() {
  const session = getActiveOfflineSession();
  if (session) {
    if (!hasRolePermission(session.role, PERMISSIONS.MODIFY)) {
      throw new Error('Unauthorized: Admin access is required to edit botanical families.');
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

  throw new Error('Unauthorized: Admin access is required to edit botanical families.');
}

function mapSupabaseRow(row) {
  return {
    id: row.id,
    name: row.name,
    cleanName: row.clean_name,
    authority: row.authority || '',
    commonName: row.common_name || '',
    typeGenus: row.type_genus || '',
    description: row.description,
    diagnosticTraits: Array.isArray(row.diagnostic_traits) ? row.diagnostic_traits : [],
    isCustom: true,
    created_at: row.created_at || null,
    updated_at: row.updated_at || null
  };
}

export async function fetchAndSyncCustomFamilies() {
  const localFamilies = readLocalCustomFamilies();
  registerCustomFamilies(localFamilies);

  if (!supabase) {
    return getCustomFamiliesList();
  }

  try {
    const { data, error } = await supabase
      .from('families')
      .select('id, name, clean_name, authority, common_name, type_genus, description, diagnostic_traits, created_at, updated_at');

    if (error || !Array.isArray(data)) {
      return getCustomFamiliesList();
    }

    const byId = new Map();
    for (const row of data) {
      byId.set(row.id, mapSupabaseRow(row));
    }
    for (const local of localFamilies) {
      if (local?.id && !byId.has(local.id)) {
        byId.set(local.id, { ...local, isCustom: true });
      }
    }

    return writeLocalCustomFamilies(Array.from(byId.values()));
  } catch {
    return getCustomFamiliesList();
  }
}

export async function saveCustomFamily(input) {
  await assertAdminPermission();

  const rawName = String(input?.cleanName || input?.name || '').trim();
  const cleanName = cleanTaxonName(rawName) || rawName;
  const id = cleanName.toLowerCase();
  const description = String(input?.description || '').trim();

  if (!cleanName) {
    throw new Error('Family name is required.');
  }
  if (!description) {
    throw new Error('Family description is required.');
  }

  const existingList = readLocalCustomFamilies();
  const existing = existingList.find((item) => item.id === id) || null;
  const now = new Date().toISOString();

  const authority = String(input?.authority || '').trim();
  const commonName = String(input?.commonName || '').trim();
  const typeGenus = String(input?.typeGenus || '').trim();
  const diagnosticTraits = Array.isArray(input?.diagnosticTraits)
    ? input.diagnosticTraits.map((item) => String(item || '').trim()).filter(Boolean)
    : [];

  const record = {
    id,
    name: authority ? `${cleanName} ${authority}` : cleanName,
    cleanName,
    authority,
    commonName,
    typeGenus,
    description,
    diagnosticTraits,
    isCustom: true,
    created_at: existing?.created_at || now,
    updated_at: now
  };

  const nextList = existing
    ? existingList.map((item) => (item.id === id ? record : item))
    : [record, ...existingList];

  writeLocalCustomFamilies(nextList);

  let synced = false;
  if (supabase) {
    try {
      const { error } = await supabase.from('families').upsert(
        {
          id: record.id,
          name: record.name,
          clean_name: record.cleanName,
          authority: record.authority,
          common_name: record.commonName,
          type_genus: record.typeGenus,
          description: record.description,
          diagnostic_traits: record.diagnosticTraits,
          created_at: record.created_at,
          updated_at: record.updated_at
        },
        { onConflict: 'id' }
      );
      if (!error) {
        synced = true;
      } else {
        console.warn('Supabase families upsert notice:', error.message);
      }
    } catch (err) {
      console.warn('Supabase families upsert error:', err?.message || err);
    }
  }

  return { family: record, synced };
}

export async function resetCustomFamily(familyKey) {
  await assertAdminPermission();
  const cleanName = cleanTaxonName(String(familyKey || '').trim());
  const id = cleanName.toLowerCase();
  if (!id) {
    throw new Error('Missing family identifier.');
  }

  const existingList = readLocalCustomFamilies();
  const nextList = existingList.filter((item) => item.id !== id);
  writeLocalCustomFamilies(nextList);

  if (supabase) {
    try {
      const { error } = await supabase.from('families').delete().eq('id', id);
      if (error) {
        console.warn('Supabase families delete notice:', error.message);
      }
    } catch (err) {
      console.warn('Supabase families delete error:', err?.message || err);
    }
  }

  return nextList;
}
