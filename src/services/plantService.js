import { supabase } from './supabaseClient.js';
import { staticPlantCatalog } from '../data/plantsData.js';

// Helper to map DB snake_case columns back to frontend camelCase taxonomy format
function mapDbRecordToPlant(row) {
  if (!row) return null;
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
    organFolderImages: {
      habit: row.habit_images || '',
      stem: row.stem_images || '',
      leaf: row.leaf_images || '',
      flower: row.flower_images || '',
      fruit: row.fruit_images || ''
    },
    images: typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || {})
  };
}

export const FOLDER_ALIAS_MAP = {
  'brugmansia arborea (l.) sweet': 'Brugmansia arborea',
  'brugmansia arborea': 'Brugmansia arborea',
  'brugmansia suaveolens (humb. & bonpl. ex willd.) sweet': 'Brugmansia suaveolens',
  'brugmansia suaveolens': 'Brugmansia suaveolens',
  'vitex leucoxylon l.f.': 'Vitex leucoxylon',
  'vitex leucoxylon': 'Vitex leucoxylon',
  'vitex negundo l.': 'Vitex negundo',
  'vitex negundo': 'Vitex negundo',
  'anacardium occidentale l.': 'Anacardium occidentale L.',
  'anacardium occidentale': 'Anacardium occidentale L.',
  'mangifera indica l.': 'Mangifera indica L.',
  'mangifera indica': 'Mangifera indica L.',
  'alstonia macrophylla wall. ex g.don': 'Alstonia macrophylla',
  'alstonia macrophylla': 'Alstonia macrophylla',
  'alstonia scholaris (l.) r.br.': 'Alstonia scholaris',
  'alstonia scholaris': 'Alstonia scholaris',
  'ipomoea cairica (l.) sweet': 'Convolvulaceae cairica',
  'ipomoea cairica': 'Convolvulaceae cairica',
  'ipomoea muricata (l.) jacq.': 'Convolvulaceae muricata',
  'ipomoea muricata': 'Convolvulaceae muricata',
  'cassia fistula l.': 'Cassia Fistula',
  'cassia fistula': 'Cassia Fistula',
  'uraria picta (jacq.) desv. ex dc.': 'Uraria picata',
  'uraria picta': 'Uraria picata',
  'catunaregam spinosa (thunb.) tirveng.': 'Catunaregam spinosa',
  'catunaregam spinosa': 'Catunaregam spinosa',
  'paederia foetida l.': 'foetida Photos',
  'paederia foetida': 'foetida Photos'
};

/**
 * Returns clean candidate folder names for searching storage buckets and local photo directories.
 * Strips out author citations like "(L.) Sweet" from botanical names.
 */
export function getFolderCandidates(plant, fallbackSlug = '') {
  if (!plant && !fallbackSlug) return [];
  const candidates = new Set();
  
  if (plant) {
    // 1. Exact full botanical name with author citation
    if (plant.name) {
      candidates.add(plant.name);
      const mapped = FOLDER_ALIAS_MAP[plant.name.toLowerCase().trim()];
      if (mapped) candidates.add(mapped);
    }
    if (plant.classification?.species) {
      candidates.add(plant.classification.species);
      const mapped = FOLDER_ALIAS_MAP[plant.classification.species.toLowerCase().trim()];
      if (mapped) candidates.add(mapped);
    }

    // 2. Clean name without author citations in parentheses
    if (plant.name) {
      const cleanName = plant.name.replace(/\([^\)]*\)/g, '').trim();
      if (cleanName) {
        candidates.add(cleanName);
        const mapped = FOLDER_ALIAS_MAP[cleanName.toLowerCase().trim()];
        if (mapped) candidates.add(mapped);
      }
    }
    if (plant.classification?.species) {
      const cleanSpecies = plant.classification.species.replace(/\([^\)]*\)/g, '').trim();
      if (cleanSpecies) {
        candidates.add(cleanSpecies);
        const mapped = FOLDER_ALIAS_MAP[cleanSpecies.toLowerCase().trim()];
        if (mapped) candidates.add(mapped);
      }
    }

    // 3. Slugs and IDs
    if (plant.slug) candidates.add(plant.slug);
    if (plant.id) candidates.add(plant.id);
  }
  
  if (fallbackSlug) candidates.add(fallbackSlug);
  
  return Array.from(candidates).filter(Boolean);
}

export function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const cleanUrl = url.trim();
  if (!cleanUrl || cleanUrl.toLowerCase() === 'null' || cleanUrl.toLowerCase() === 'undefined') return '';

  let clean = decodeURIComponent(cleanUrl).replace(/\\/g, '/');

  // Match: ...plant_images/<speciesFolder>/<organ>/<filename>
  const match = clean.match(/(?:plant_images|public)\/([^\/]+)\/([^\/]+)\/([^\/]+)$/i);
  if (match) {
    const [_, speciesFolder, organ, filename] = match;
    const mapped = FOLDER_ALIAS_MAP[speciesFolder.toLowerCase().trim()] || speciesFolder;
    return `/plant_images/${encodeURIComponent(mapped)}/${organ.toLowerCase()}/${encodeURIComponent(filename)}`;
  }

  // Fallback for general Supabase storage URL match
  const generalMatch = cleanUrl.match(/\/storage\/v1\/object\/public\/plant_images\/(.+)$/i);
  if (generalMatch && generalMatch[1]) {
    return `/plant_images/${generalMatch[1]}`;
  }

  return cleanUrl;
}

/**
 * Image error handler fallback:
 * Recovers images with author citations or casing mismatches using FOLDER_ALIAS_MAP.
 */
export function handleImageError(e) {
  const currentSrc = decodeURIComponent(e.currentTarget.src || '');
  
  const m = currentSrc.match(/\/plant_images\/([^\/]+)\/([^\/]+)\/([^\/]+)$/i);
  if (m) {
    const [_, folder, organ, file] = m;
    const mapped = FOLDER_ALIAS_MAP[folder.toLowerCase().trim()];
    if (mapped && mapped !== folder) {
      const fixedSrc = `/plant_images/${encodeURIComponent(mapped)}/${organ.toLowerCase()}/${encodeURIComponent(file)}`;
      if (e.currentTarget.src !== window.location.origin + fixedSrc) {
        e.currentTarget.src = fixedSrc;
        return;
      }
    }
  }
}


const plantCache = new Map();
let allPlantsCache = null;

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
      // Offline fallback: ignore Supabase error
    }
  }

  // Merge static catalog with DB records, prioritizing DB records if present
  const plantMap = new Map();
  staticPlantCatalog.forEach(p => {
    if (p.slug) plantMap.set(p.slug, p);
    if (p.id) plantMap.set(p.id, p);
  });
  dbPlants.forEach(p => {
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

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('plants')
        .select('*')
        .or(`slug.eq.${slug},id.eq.${slug},slug.eq.${decoded},id.eq.${decoded}`)
        .limit(1);

      if (!error && data && data.length > 0) {
        const plant = mapDbRecordToPlant(data[0]);
        plantCache.set(slug, plant);
        plantCache.set(decoded, plant);
        return plant;
      }
    } catch {
      // Offline fallback: ignore Supabase error
    }
  }

  const plant = staticPlantCatalog.find(p => p.slug === slug || p.id === slug || p.slug === decoded || p.id === decoded) || null;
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
    } catch (e) {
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
        } catch (e) {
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

    if (allImages.length > 0) {
      return allImages;
    }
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

