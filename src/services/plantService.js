import { supabase } from './supabaseClient.js';
import { staticPlantCatalog } from '../data/plantsData.js';
import { getActiveOfflineSession } from './offlineDb.js';
import { PERMISSIONS, hasRolePermission } from '../utils/rbac.js';

function parseImageArrayField(rawValue) {
  if (!rawValue) return [];
  if (Array.isArray(rawValue)) return rawValue.filter(Boolean);
  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'undefined') {
      return [];
    }
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
      } catch {
        return [];
      }
    }
    if (trimmed.includes(',')) {
      return trimmed.split(',').map(s => s.trim()).filter(Boolean);
    }
    return [trimmed];
  }
  if (typeof rawValue === 'object') {
    return Object.values(rawValue).filter(v => typeof v === 'string' && v.trim() !== '');
  }
  return [];
}

/**
 * Returns clean candidate names/slugs for matching specimen metadata.
 * Strips out author citations like "(L.) Sweet" from botanical names.
 */
export function getFolderCandidates(plant, fallbackSlug = '') {
  if (!plant && !fallbackSlug) return [];
  const candidates = new Set();

  if (plant) {
    if (plant.name) {
      candidates.add(plant.name);
      const cleanName = plant.name.replace(/\([^)]*\)/g, '').trim();
      if (cleanName) candidates.add(cleanName);
    }
    if (plant.classification?.species) {
      candidates.add(plant.classification.species);
      const cleanSpecies = plant.classification.species.replace(/\([^)]*\)/g, '').trim();
      if (cleanSpecies) candidates.add(cleanSpecies);
    }
    if (plant.slug) candidates.add(plant.slug);
    if (plant.id) candidates.add(plant.id);

    // Derive taxonomic nested path candidates (e.g. "Family/Genus/epithet" and "Genus/epithet")
    const rawFamily = (plant.classification?.family || '').split(/\s+/)[0].trim();
    const rawGenus = (plant.classification?.genus || '').split(/\s+/)[0].trim();
    const binomialWords = (plant.name || '').replace(/\([^)]*\)/g, '').trim().split(/\s+/);
    const genusWord = rawGenus || binomialWords[0] || '';
    const epithetWord = binomialWords[1] || '';

    if (genusWord && epithetWord) {
      const capEpithet = epithetWord.charAt(0).toUpperCase() + epithetWord.slice(1).toLowerCase();
      candidates.add(`${genusWord} ${epithetWord}`);
      candidates.add(`${genusWord}/${epithetWord}`);
      candidates.add(`${genusWord}/${capEpithet}`);
      if (rawFamily) {
        candidates.add(`${rawFamily}/${genusWord}/${capEpithet}`);
        candidates.add(`${rawFamily}/${genusWord}/${epithetWord}`);
      }
    }
  }

  if (fallbackSlug) {
    candidates.add(fallbackSlug);
  }

  return Array.from(candidates).filter(Boolean);
}

function parseAnnotationsMap(rawValue) {
  let parsed = rawValue;
  if (typeof rawValue === 'string') {
    try {
      parsed = JSON.parse(rawValue);
    } catch {
      return {};
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }

  const normalized = {};
  for (const [urlKey, pinList] of Object.entries(parsed)) {
    const cleanUrl = typeof urlKey === 'string' ? urlKey.trim() : '';
    if (!cleanUrl || cleanUrl.startsWith('blob:') || !Array.isArray(pinList)) continue;

    const cleanPins = [];
    for (const pin of pinList) {
      if (!pin || typeof pin !== 'object') continue;
      const x = Number(pin.x);
      const y = Number(pin.y);
      const label = typeof pin.label === 'string' ? pin.label.trim() : '';
      if (!Number.isFinite(x) || !Number.isFinite(y) || !label) continue;

      const entry = {
        id: pin.id ? String(pin.id) : `pin-${cleanPins.length + 1}`,
        x: Math.min(100, Math.max(0, x)),
        y: Math.min(100, Math.max(0, y)),
        label
      };
      if (typeof pin.note === 'string' && pin.note.trim()) {
        entry.note = pin.note.trim();
      }
      if (typeof pin.term === 'string' && pin.term.trim()) {
        entry.term = pin.term.trim();
      }
      cleanPins.push(entry);
    }

    normalized[cleanUrl] = cleanPins;
  }
  return normalized;
}

function mergeAnnotationMaps(primaryMap, fallbackMap) {
  const primary = parseAnnotationsMap(primaryMap);
  const fallback = parseAnnotationsMap(fallbackMap);
  if (Object.keys(primary).length === 0) return fallback;
  return { ...fallback, ...primary };
}

export function getImageAnnotations(annotationsMap, imageUrl) {
  if (!annotationsMap || typeof annotationsMap !== 'object' || !imageUrl) return [];
  if (Array.isArray(annotationsMap[imageUrl])) {
    return annotationsMap[imageUrl];
  }
  const cleanTarget = String(imageUrl).trim();
  let decodedTarget = cleanTarget;
  try {
    decodedTarget = decodeURIComponent(cleanTarget);
  } catch {
    decodedTarget = cleanTarget;
  }
  for (const [key, pins] of Object.entries(annotationsMap)) {
    if (!Array.isArray(pins)) continue;
    let decodedKey = key;
    try {
      decodedKey = decodeURIComponent(key);
    } catch {
      decodedKey = key;
    }
    if (key.trim() === cleanTarget || decodedKey === decodedTarget) {
      return pins;
    }
  }
  return [];
}

function pruneAnnotationsToImages(annotationsMap, organImagesMap) {
  const parsed = parseAnnotationsMap(annotationsMap);
  const activeUrls = new Set();
  if (organImagesMap && typeof organImagesMap === 'object') {
    for (const val of Object.values(organImagesMap)) {
      for (const url of parseImageArrayField(val)) {
        if (url && !url.startsWith('blob:')) {
          activeUrls.add(url);
        }
      }
    }
  }

  const pruned = {};
  for (const [url, pins] of Object.entries(parsed)) {
    if (activeUrls.has(url) && Array.isArray(pins) && pins.length > 0) {
      pruned[url] = pins;
    }
  }
  return pruned;
}

// Map Supabase snake_case record to frontend camelCase format
function mapDbRecordToPlant(row) {
  if (!row) return null;
  const parsedImages = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || {});
  const organFolderImages = {
    habit: parseImageArrayField(row.habit_images ?? parsedImages?.habit),
    stem: parseImageArrayField(row.stem_images ?? parsedImages?.stem),
    leaf: parseImageArrayField(row.leaf_images ?? parsedImages?.leaf),
    flower: parseImageArrayField(row.flower_images ?? parsedImages?.flower),
    fruit: parseImageArrayField(row.fruit_images ?? parsedImages?.fruit)
  };

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    sanskritName: row.sanskrit_name || ' - ',
    commonName: row.common_name || '',
    etymology: row.etymology || '',
    classification: {
      family: row.family,
      genus: row.genus,
      species: row.species || row.name
    },
    floweringSeason: row.flowering_season || '',
    fruitingSeason: row.fruiting_season || '',
    description: row.description || '',
    traits: typeof row.traits === 'string' ? JSON.parse(row.traits) : (row.traits || {}),
    synonyms: typeof row.synonyms === 'string' ? JSON.parse(row.synonyms) : (row.synonyms || []),
    organFolderImages,
    images: organFolderImages,
    annotations: parseAnnotationsMap(row.annotations)
  };
}

/**
 * Resolves specimen image URLs, considering only remote URLs (http/https)
 * and inline/uploaded browser data URIs. Local filesystem/public paths are ignored.
 */
export function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const cleanUrl = url.trim();
  if (!cleanUrl || cleanUrl.toLowerCase() === 'null' || cleanUrl.toLowerCase() === 'undefined') return '';

  if (/^(https?:\/\/|data:|blob:)/i.test(cleanUrl)) {
    return cleanUrl;
  }

  // Ignore local /plant_images/ or public/ paths
  return '';
}

/**
 * Image error handler fallback (no local path fallbacks).
 */
export function handleImageError() { }

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/webp';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Uploads a specimen image (data URL, Blob, or File) to the Supabase Storage `plant_images` bucket.
 * Requires modify permission. Returns the public URL, or the original URL if already remote.
 */
export async function uploadPlantImageToSupabase(imageSource, plantFolder, organ, fileName) {
  assertModifyPermission();
  if (!imageSource) return null;
  if (typeof imageSource === 'string' && /^https?:\/\//i.test(imageSource)) {
    return imageSource;
  }
  if (!supabase) return null;

  try {
    let blob;
    let contentType = 'image/webp';
    if (typeof imageSource === 'string' && imageSource.startsWith('data:')) {
      blob = dataUrlToBlob(imageSource);
      contentType = blob.type || 'image/webp';
    } else if (imageSource instanceof Blob) {
      blob = imageSource;
      contentType = imageSource.type || 'image/jpeg';
    } else {
      return null;
    }

    const safeFolder = String(plantFolder || 'custom-plant').replace(/[\\/]+/g, ' ').trim();
    const safeOrgan = String(organ || 'habit').toLowerCase().trim();
    const ext = contentType.includes('png')
      ? 'png'
      : (contentType.includes('jpeg') || contentType.includes('jpg') || /\.(jpe?g)$/i.test(String(fileName || '')))
        ? 'jpg'
        : contentType.includes('webp')
          ? 'webp'
          : 'jpg';
    const baseName = String(fileName || `specimen-${Date.now()}`).replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${safeFolder}/${safeOrgan}/${baseName}.${ext}`;

    const { error } = await supabase.storage
      .from(PRIMARY_STORAGE_BUCKET)
      .upload(storagePath, blob, { contentType, upsert: true });

    if (error) {
      console.warn(`Supabase Storage upload skipped [${storagePath}]:`, error.message);
      return null;
    }

    const { data: publicData } = supabase.storage
      .from(PRIMARY_STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    return publicData?.publicUrl || null;
  } catch (err) {
    console.warn('Supabase Storage upload failed:', err?.message || err);
    return null;
  }
}

/**
 * Extracts `{ bucket, path }` from a Supabase Storage public URL for known specimen buckets.
 */
export function parseSupabaseStorageUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  try {
    const parsed = new URL(imageUrl);
    const marker = '/storage/v1/object/public/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const remainder = parsed.pathname.slice(idx + marker.length);
    const slashIdx = remainder.indexOf('/');
    if (slashIdx <= 0) return null;
    const bucket = decodeURIComponent(remainder.slice(0, slashIdx));
    const objectPath = remainder
      .slice(slashIdx + 1)
      .split('/')
      .map((seg) => decodeURIComponent(seg))
      .join('/');
    if (!bucket || !objectPath || !STORAGE_BUCKETS.includes(bucket)) return null;
    return { bucket, path: objectPath };
  } catch {
    return null;
  }
}

/**
 * Deletes specimen images from Supabase Storage (`Taxoproject` / `plant_images`).
 * Requires admin modify permission.
 */
export async function deletePlantImagesFromSupabase(imageUrls = []) {
  assertModifyPermission();
  if (!supabase || !Array.isArray(imageUrls) || imageUrls.length === 0) {
    return { deleted: [], failed: [] };
  }

  const entriesByBucket = new Map();
  for (const url of imageUrls) {
    const parsed = parseSupabaseStorageUrl(url);
    if (!parsed) continue;
    if (!entriesByBucket.has(parsed.bucket)) {
      entriesByBucket.set(parsed.bucket, new Map());
    }
    entriesByBucket.get(parsed.bucket).set(parsed.path, url);
  }

  if (entriesByBucket.size === 0) {
    return { deleted: [], failed: [] };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session?.access_token) {
      const allPaths = Array.from(entriesByBucket.values()).flatMap((m) => Array.from(m.keys()));
      return {
        deleted: [],
        failed: [
          {
            bucket: Array.from(entriesByBucket.keys()).join(', '),
            paths: allPaths,
            error:
              'Not signed in with a Supabase Auth session. Sign in with a real Supabase Admin account (public.profiles.role = admin) to delete files from Storage.'
          }
        ]
      };
    }
  } catch {
    // Continue and let remove() report any error
  }

  const deleted = [];
  const failed = [];

  for (const [bucket, pathToUrlMap] of entriesByBucket.entries()) {
    const paths = Array.from(pathToUrlMap.keys());
    if (paths.length === 0) continue;
    try {
      const { data, error } = await supabase.storage.from(bucket).remove(paths);
      if (error) {
        console.warn(`Supabase Storage delete failed [${bucket}]:`, error.message);
        failed.push({ bucket, paths, error: error.message });
        continue;
      }

      const returnedNames = new Set(
        Array.isArray(data) ? data.map((item) => item?.name).filter(Boolean) : []
      );
      const missingFromResult = paths.filter((p) => !returnedNames.has(p));

      // Supabase Storage remove() returns { data: [], error: null } when RLS blocks DELETE
      // or when an object does not exist. Probe remaining URLs to verify actual deletion.
      const stillExists = [];
      for (const p of missingFromResult) {
        const publicUrl = pathToUrlMap.get(p);
        try {
          const headRes = await fetch(publicUrl, { method: 'HEAD', cache: 'no-store' });
          if (headRes.ok) {
            stillExists.push(p);
          }
        } catch {
          stillExists.push(p);
        }
      }

      paths.forEach((p) => {
        if (!stillExists.includes(p)) {
          deleted.push(p);
        }
      });

      if (stillExists.length > 0) {
        failed.push({
          bucket,
          paths: stillExists,
          error:
            'Supabase Storage blocked deletion (missing DELETE RLS policy on storage.objects or account lacks admin role in public.profiles).'
        });
      }
    } catch (err) {
      console.warn(`Supabase Storage delete exception [${bucket}]:`, err?.message || err);
      failed.push({ bucket, paths, error: err?.message || String(err) });
    }
  }

  return { deleted, failed };
}


const plantCache = new Map();
let allPlantsCache = null;

const CUSTOM_PLANTS_KEY = 'floraindex_custom_plants';

/**
 * Clears in-memory plant caches and locally stored custom/modified plant edits.
 */
export function clearPlantSessionData() {
  allPlantsCache = null;
  plantCache.clear();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.removeItem(CUSTOM_PLANTS_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

export function getCustomPlants() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = localStorage.getItem(CUSTOM_PLANTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to read custom plants from storage:', e);
    return [];
  }
}

function assertModifyPermission() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const session = getActiveOfflineSession();
  if (!session || !hasRolePermission(session.role, PERMISSIONS.MODIFY)) {
    throw new Error('Permission denied: only admin accounts can modify plant records.');
  }
}

export function isCustomOrModifiedPlant(slugOrId) {
  if (!slugOrId) return false;
  return getCustomPlants().some(p => p.slug === slugOrId || p.id === slugOrId);
}

export function isStaticCatalogPlant(slugOrId) {
  if (!slugOrId) return false;
  return staticPlantCatalog.some(p => p.slug === slugOrId || p.id === slugOrId);
}

export async function saveCustomPlant(plant, options = {}) {
  assertModifyPermission();
  if (!plant || !plant.name) {
    throw new Error('Plant record must contain a valid botanical name.');
  }

  const removedImageUrls = Array.isArray(options?.removedImageUrls)
    ? options.removedImageUrls.filter((u) => typeof u === 'string' && u.trim() !== '')
    : [];

  const organMap = plant.organFolderImages || plant.images || {};
  const cleanedAnnotations = pruneAnnotationsToImages(plant.annotations, organMap);

  const sanitizedPlant = {
    ...plant,
    habit_images: parseImageArrayField(organMap.habit),
    stem_images: parseImageArrayField(organMap.stem),
    leaf_images: parseImageArrayField(organMap.leaf),
    flower_images: parseImageArrayField(organMap.flower),
    fruit_images: parseImageArrayField(organMap.fruit),
    annotations: cleanedAnnotations
  };

  // Never persist annotations in localStorage (clearPlantSessionData wipes it on login)
  const localCopy = { ...sanitizedPlant };
  delete localCopy.annotations;

  const current = getCustomPlants();
  const slug = sanitizedPlant.slug || sanitizedPlant.id;
  // Replace if exists, or append
  const filtered = current.filter(p => (p.slug || p.id) !== slug);
  filtered.push(localCopy);

  // Sync to Supabase Storage (delete removed files first) & Supabase plants table
  if (supabase) {
    if (removedImageUrls.length > 0) {
      const { failed } = await deletePlantImagesFromSupabase(removedImageUrls);
      if (failed.length > 0) {
        const details = failed.map((f) => `${f.bucket}: ${f.error}`).join('; ');
        throw new Error(
          `Deleting file(s) from Supabase Storage failed (${details}). Ensure you are signed in as a real Supabase Admin and the DELETE policy on storage.objects from tools/supabase-schema.sql is applied.`
        );
      }
    }

    const dbRecord = {
      id: sanitizedPlant.id || slug,
      slug,
      name: sanitizedPlant.name,
      sanskrit_name: sanitizedPlant.sanskritName || '',
      common_name: sanitizedPlant.commonName || '',
      etymology: sanitizedPlant.etymology || '',
      family: sanitizedPlant.classification?.family || '',
      genus: sanitizedPlant.classification?.genus || '',
      species: sanitizedPlant.classification?.species || sanitizedPlant.name,
      flowering_season: sanitizedPlant.floweringSeason || '',
      fruiting_season: sanitizedPlant.fruitingSeason || '',
      description: sanitizedPlant.description || '',
      traits: sanitizedPlant.traits || {},
      synonyms: sanitizedPlant.synonyms || [],
      habit_images: JSON.stringify(sanitizedPlant.habit_images),
      stem_images: JSON.stringify(sanitizedPlant.stem_images),
      leaf_images: JSON.stringify(sanitizedPlant.leaf_images),
      flower_images: JSON.stringify(sanitizedPlant.flower_images),
      fruit_images: JSON.stringify(sanitizedPlant.fruit_images),
      annotations: cleanedAnnotations
    };

    const { error } = await supabase.from('plants').upsert(dbRecord, { onConflict: 'id' });
    if (error) {
      const isMissingAnnotationsCol =
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        /annotations/i.test(error.message || '');

      if (isMissingAnnotationsCol) {
        if (Object.keys(cleanedAnnotations).length > 0) {
          throw new Error(
            "Supabase table 'public.plants' does not have the 'annotations' column yet. Run this in Supabase SQL Editor and retry: ALTER TABLE public.plants ADD COLUMN IF NOT EXISTS annotations JSONB DEFAULT '{}'::jsonb;"
          );
        }
        // Retry without annotations when no pins are present so regular edits still sync
        const fallbackRecord = { ...dbRecord };
        delete fallbackRecord.annotations;
        const { error: retryErr } = await supabase
          .from('plants')
          .upsert(fallbackRecord, { onConflict: 'id' });
        if (retryErr) {
          if (removedImageUrls.length > 0) {
            throw new Error(
              `Could not delete image references in Supabase (${retryErr.message}). Sign in with a real Admin account whose public.profiles.role = 'admin'.`
            );
          }
          console.warn('Supabase plants upsert warning:', retryErr.message);
        }
      } else if (removedImageUrls.length > 0 || Object.keys(cleanedAnnotations).length > 0) {
        throw new Error(
          `Could not update plant record in Supabase (${error.message}). Sign in with a real Admin account whose public.profiles.role = 'admin'.`
        );
      } else {
        console.warn('Supabase plants upsert warning:', error.message);
      }
    }
  }

  try {
    localStorage.setItem(CUSTOM_PLANTS_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error('Failed to save plant to localStorage:', e);
    throw new Error('Storage limit reached or failed to persist plant. Try reducing image sizes.');
  }

  // Clear in-memory caches immediately after save
  allPlantsCache = null;
  plantCache.clear();

  return sanitizedPlant;
}

export function deleteCustomPlant(slugOrId) {
  assertModifyPermission();
  if (!slugOrId) return;
  const current = getCustomPlants();
  const filtered = current.filter(p => p.slug !== slugOrId && p.id !== slugOrId);
  try {
    localStorage.setItem(CUSTOM_PLANTS_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error('Failed to update storage after delete:', e);
  }
  allPlantsCache = null;
  plantCache.clear();

  if (supabase && !isStaticCatalogPlant(slugOrId)) {
    supabase
      .from('plants')
      .delete()
      .or(`slug.eq.${slugOrId},id.eq.${slugOrId}`)
      .catch(() => { });
  }
}

function mergeWithImageFallback(primary, fallback) {
  if (!fallback) {
    return {
      ...primary,
      annotations: parseAnnotationsMap(primary?.annotations)
    };
  }
  const hasExplicitOrganContainer =
    (primary.images && typeof primary.images === 'object') ||
    (primary.organFolderImages && typeof primary.organFolderImages === 'object');

  const activeOrganMap = hasExplicitOrganContainer
    ? (primary.organFolderImages || primary.images)
    : (fallback.organFolderImages || fallback.images || {});

  const mergedAnnotations = pruneAnnotationsToImages(
    mergeAnnotationMaps(primary?.annotations, fallback?.annotations),
    activeOrganMap
  );

  if (hasExplicitOrganContainer) {
    return {
      ...primary,
      annotations: mergedAnnotations
    };
  }

  return {
    ...primary,
    organFolderImages: fallback.organFolderImages || primary.organFolderImages,
    images: fallback.images || primary.images,
    annotations: mergedAnnotations
  };
}

const PRIMARY_STORAGE_BUCKET = 'Taxoproject';
const STORAGE_BUCKETS = ['Taxoproject', 'plant_images'];
const IMAGE_FILE_REGEX = /\.(jpg|jpeg|png|webp|gif|svg)$/i;
const DEFAULT_ORGAN_FOLDERS = ['habit', 'stem', 'leaf', 'flower', 'fruit', 'Habit', 'Stem', 'Leaf', 'Flower', 'Fruit'];

/**
 * Fetches all specimen images for a plant from Supabase Storage (`Taxoproject` / `plant_images`).
 * Checks candidate taxonomic paths and discovers matching root folders dynamically.
 */
export async function fetchPlantStorageImages(plant, fallbackSlug = '', timeoutMs = 2500) {
  if (!supabase || !plant) return [];

  const fetchedImages = [];
  const baseCandidates = getFolderCandidates(plant, fallbackSlug);

  const queryTask = (async () => {
    for (const bucketName of STORAGE_BUCKETS) {
      const candidates = [...baseCandidates];

      // Also inspect root folders to match case/punctuation variations dynamically
      try {
        const { data: rootItems } = await supabase.storage.from(bucketName).list('', { limit: 200 });
        if (Array.isArray(rootItems)) {
          const cleanBinomial = (plant.name || '').replace(/\([^)]*\)/g, '').trim().toLowerCase();
          const tokens = cleanBinomial.split(/\s+/).filter(Boolean);
          rootItems.forEach((item) => {
            if (!item?.name || item.name.startsWith('.') || IMAGE_FILE_REGEX.test(item.name)) return;
            const lower = item.name.toLowerCase();
            const matchesTokens = tokens.length >= 2 && tokens.every((t) => lower.includes(t));
            const matchesSlug = fallbackSlug && lower === fallbackSlug.toLowerCase();
            if ((matchesTokens || matchesSlug) && !candidates.includes(item.name)) {
              candidates.unshift(item.name);
            }
          });
        }
      } catch {
        // Ignore root list error and continue with direct candidates
      }

      for (const folderCandidate of candidates) {
        const { data: subfolders, error: listErr } = await supabase.storage
          .from(bucketName)
          .list(folderCandidate, { limit: 200 });

        if (!listErr && subfolders && subfolders.length > 0) {
          subfolders.forEach((item) => {
            if (item.name && !item.name.startsWith('.') && IMAGE_FILE_REGEX.test(item.name)) {
              const { data: publicData } = supabase.storage
                .from(bucketName)
                .getPublicUrl(`${folderCandidate}/${item.name}`);

              if (publicData?.publicUrl) {
                fetchedImages.push({
                  organ: 'general',
                  url: resolveImageUrl(publicData.publicUrl),
                  name: item.name
                });
              }
            }
          });

          const organFolders = subfolders.filter(
            (sub) => sub.name && !sub.name.startsWith('.') && !IMAGE_FILE_REGEX.test(sub.name)
          );
          const targetFolders =
            organFolders.length > 0
              ? organFolders
              : DEFAULT_ORGAN_FOLDERS.map((name) => ({ name }));

          await Promise.all(
            targetFolders.map(async (sub) => {
              const rawFolderName = sub.name;
              const organKey = rawFolderName.toLowerCase();

              const { data: files } = await supabase.storage
                .from(bucketName)
                .list(`${folderCandidate}/${rawFolderName}`, { limit: 200 });

              if (files && files.length > 0) {
                files.forEach((file) => {
                  if (file.name && !file.name.startsWith('.') && IMAGE_FILE_REGEX.test(file.name)) {
                    const { data: publicData } = supabase.storage
                      .from(bucketName)
                      .getPublicUrl(`${folderCandidate}/${rawFolderName}/${file.name}`);

                    if (publicData?.publicUrl) {
                      fetchedImages.push({
                        organ: organKey,
                        url: resolveImageUrl(publicData.publicUrl),
                        name: file.name
                      });
                    }
                  }
                });
              }
            })
          );

          if (fetchedImages.length > 0) return;
        }
      }
    }
  })();

  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Storage query timeout')), timeoutMs)
    );
    await Promise.race([queryTask, timeoutPromise]);
  } catch {
    // Non-blocking timeout fallback
  }

  return fetchedImages;
}

export async function fetchAllPlants() {
  if (allPlantsCache) {
    return allPlantsCache;
  }

  let dbPlants = [];
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('plants')
        .select('*')
        .order('name', { ascending: true });

      if (!error && data && data.length > 0) {
        dbPlants = data.map(mapDbRecordToPlant);
      }
    } catch {
      // Fallback to static/local catalog if Supabase table is unavailable
    }
  }

  // Merge static catalog, Supabase DB records, and custom admin-added plants
  const plantMap = new Map();
  staticPlantCatalog.forEach(p => {
    if (p.slug) plantMap.set(p.slug, p);
    if (p.id) plantMap.set(p.id, p);
  });
  dbPlants.forEach(p => {
    const existing = plantMap.get(p.slug) || plantMap.get(p.id);
    const merged = mergeWithImageFallback(p, existing);
    if (merged.slug) plantMap.set(merged.slug, merged);
    if (merged.id) plantMap.set(merged.id, merged);
  });
  getCustomPlants().forEach(p => {
    const existing = plantMap.get(p.slug) || plantMap.get(p.id);
    const merged = mergeWithImageFallback(p, existing);
    if (merged.slug) plantMap.set(merged.slug, merged);
    if (merged.id) plantMap.set(merged.id, merged);
  });

  let sortedPlants = Array.from(new Set(plantMap.values())).sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  // Hydrate catalog thumbnails from Supabase Storage for plants without DB/inline images
  if (supabase) {
    sortedPlants = await Promise.all(
      sortedPlants.map(async (plant) => {
        if (extractAllPlantImages(plant).length > 0) return plant;
        const storageImages = await fetchPlantStorageImages(plant, plant.slug, 2000);
        if (storageImages.length === 0) return plant;
        const organMap = getOrganImagesMap(plant, storageImages);
        return {
          ...plant,
          organFolderImages: organMap,
          images: organMap
        };
      })
    );
  }

  allPlantsCache = sortedPlants;
  allPlantsCache.forEach(p => {
    if (p.slug) plantCache.set(p.slug, p);
    if (p.id) plantCache.set(p.id, p);
  });
  return allPlantsCache;
}

export async function fetchPlantBySlug(slug) {
  if (!slug) return null;
  const decoded = decodeURIComponent(slug).trim();

  if (plantCache.has(slug)) return plantCache.get(slug);
  if (plantCache.has(decoded)) return plantCache.get(decoded);

  const staticFallback = staticPlantCatalog.find(
    p => p.slug === slug || p.id === slug || p.slug === decoded || p.id === decoded
  ) || null;

  const customFallback = getCustomPlants().find(
    p => p.slug === slug || p.id === slug || p.slug === decoded || p.id === decoded
  ) || null;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('plants')
        .select('*')
        .or(`slug.eq.${slug},id.eq.${slug},slug.eq.${decoded},id.eq.${decoded}`)
        .limit(1);

      if (!error && data && data.length > 0) {
        const dbMerged = mergeWithImageFallback(mapDbRecordToPlant(data[0]), staticFallback);
        const plant = customFallback ? mergeWithImageFallback(customFallback, dbMerged) : dbMerged;
        plantCache.set(slug, plant);
        plantCache.set(decoded, plant);
        return plant;
      }
    } catch {
      // Fallback to custom/static catalog if Supabase query fails
    }
  }

  if (customFallback) {
    const mergedCustom = mergeWithImageFallback(customFallback, staticFallback);
    plantCache.set(slug, mergedCustom);
    plantCache.set(decoded, mergedCustom);
    return mergedCustom;
  }

  if (staticFallback) {
    const mergedStatic = {
      ...staticFallback,
      annotations: parseAnnotationsMap(staticFallback.annotations)
    };
    plantCache.set(slug, mergedStatic);
    plantCache.set(decoded, mergedStatic);
    return mergedStatic;
  }
  return null;
}

/**
 * Extracts and unifies all plant specimen images across storage list,
 * DB organFolderImages, raw organ image properties, and plant.images object.
 */
export function extractAllPlantImages(plant, storageImages = []) {
  if (!plant) return [];
  const allImages = [];
  const addedUrls = new Set();

  const addImage = (organ, url, name = '') => {
    if (!url || typeof url !== 'string') return;
    const resolvedUrl = resolveImageUrl(url);
    if (!resolvedUrl) return;
    const lower = resolvedUrl.toLowerCase();

    let dedupKey = lower;
    try {
      dedupKey = decodeURIComponent(resolvedUrl).toLowerCase();
    } catch {
      dedupKey = lower;
    }

    if (
      !resolvedUrl ||
      resolvedUrl.endsWith('/') ||
      lower === 'null' ||
      lower === 'undefined' ||
      lower.endsWith('/null') ||
      lower.endsWith('/undefined') ||
      addedUrls.has(dedupKey)
    ) return;

    addedUrls.add(dedupKey);
    const fileName = name || decodeURIComponent((resolvedUrl.split('/').pop() || '').split('?')[0]);
    allImages.push({
      organ: organ.toLowerCase(),
      url: resolvedUrl,
      name: fileName
    });
  };

  const parseValueAndAdd = (organ, rawValue) => {
    if (!rawValue) return;
    let parsed = rawValue;
    if (typeof rawValue === 'string') {
      const trimmed = rawValue.trim();
      const lower = trimmed.toLowerCase();
      if (!trimmed || lower === 'null' || lower === 'undefined') return;

      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          parsed = JSON.parse(trimmed);
        } catch {
          parsed = [trimmed];
        }
      } else if (trimmed.includes(',')) {
        parsed = trimmed.split(',').map(s => s.trim());
      } else {
        parsed = [trimmed];
      }
    }

    if (Array.isArray(parsed)) {
      parsed.filter(Boolean).forEach(url => addImage(organ, url));
    } else if (typeof parsed === 'object' && parsed !== null) {
      Object.values(parsed).filter(Boolean).forEach(url => {
        if (typeof url === 'string') addImage(organ, url);
      });
    }
  };

  // 1. Live Storage images passed in - strictly for this specific plant
  if (Array.isArray(storageImages) && storageImages.length > 0) {
    const candidates = getFolderCandidates(plant);
    storageImages.forEach(img => {
      if (img && img.organ && img.url) {
        const decodedUrl = decodeURIComponent(img.url).toLowerCase();
        const matchesThisPlant = candidates.length === 0 || candidates.some(cand => decodedUrl.includes(cand.toLowerCase()));
        if (matchesThisPlant) {
          addImage(img.organ, img.url, img.name);
        }
      }
    });
  }

  // 2. DB organFolderImages (habit, stem, leaf, flower, fruit)
  if (plant.organFolderImages && typeof plant.organFolderImages === 'object') {
    Object.entries(plant.organFolderImages).forEach(([organ, val]) => {
      parseValueAndAdd(organ, val);
    });
  }

  // 3. Raw organ image properties directly on plant object
  ['habit', 'stem', 'leaf', 'flower', 'fruit'].forEach(organ => {
    if (plant[`${organ}_images`]) {
      parseValueAndAdd(organ, plant[`${organ}_images`]);
    }
  });

  // 4. DB plant.images object
  if (plant.images && typeof plant.images === 'object') {
    Object.entries(plant.images).forEach(([organ, val]) => {
      parseValueAndAdd(organ, val);
    });
  }

  return allImages;
}

export function getOrganImagesMap(plant, storageImages = []) {
  const images = extractAllPlantImages(plant, storageImages);
  const map = { habit: [], stem: [], leaf: [], flower: [], fruit: [] };
  images.forEach(img => {
    if (!img || !img.url || typeof img.url !== 'string') return;
    const cleanUrl = img.url.trim();
    const lower = cleanUrl.toLowerCase();
    if (!cleanUrl || lower === 'null' || lower === 'undefined' || lower.endsWith('/null') || lower.endsWith('/undefined')) return;

    const key = img.organ.toLowerCase();
    const matchedKey = key.includes('habit') ? 'habit'
      : key.includes('stem') ? 'stem'
        : key.includes('leaf') ? 'leaf'
          : key.includes('flower') ? 'flower'
            : key.includes('fruit') ? 'fruit'
              : key;
    if (!map[matchedKey]) map[matchedKey] = [];
    if (!map[matchedKey].includes(cleanUrl)) {
      map[matchedKey].push(cleanUrl);
    }
  });
  return map;
}

