import { staticPlantCatalog } from '../data/plantsData.js';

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
  }

  if (fallbackSlug) {
    candidates.add(fallbackSlug);
  }

  return Array.from(candidates).filter(Boolean);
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
export function handleImageError() {}


const plantCache = new Map();
let allPlantsCache = null;

const CUSTOM_PLANTS_KEY = 'floraindex_custom_plants';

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

export async function saveCustomPlant(plant) {
  if (!plant || !plant.name) {
    throw new Error('Plant record must contain a valid botanical name.');
  }

  const current = getCustomPlants();
  const slug = plant.slug || plant.id;
  // Replace if exists, or append
  const filtered = current.filter(p => (p.slug || p.id) !== slug);
  filtered.push(plant);

  try {
    localStorage.setItem(CUSTOM_PLANTS_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error('Failed to save plant to localStorage:', e);
    throw new Error('Storage limit reached or failed to persist plant. Try reducing image sizes.');
  }

  // Clear in-memory caches immediately after local save
  allPlantsCache = null;
  plantCache.clear();

  return plant;
}

export function deleteCustomPlant(slugOrId) {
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
}

export async function fetchAllPlants() {
  if (allPlantsCache) {
    return allPlantsCache;
  }

  // Merge static catalog and custom admin-added plants
  const plantMap = new Map();
  staticPlantCatalog.forEach(p => {
    if (p.slug) plantMap.set(p.slug, p);
    if (p.id) plantMap.set(p.id, p);
  });
  getCustomPlants().forEach(p => {
    if (p.slug) plantMap.set(p.slug, p);
    if (p.id) plantMap.set(p.id, p);
  });

  allPlantsCache = Array.from(new Set(plantMap.values())).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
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
  const plant = customFallback || staticFallback;
  if (plant) {
    plantCache.set(slug, plant);
    plantCache.set(decoded, plant);
  }
  return plant;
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

