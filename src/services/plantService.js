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
    } catch (err) {
      console.error('⚠️ Error querying Supabase DB:', err);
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
    } catch (err) {
      console.error('⚠️ Error querying Supabase DB by slug:', err);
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

  const addImage = (organ, url) => {
    if (!url || typeof url !== 'string') return;
    const cleanUrl = url.trim();
    const lower = cleanUrl.toLowerCase();

    let dedupKey = lower;
    try {
      dedupKey = decodeURIComponent(cleanUrl).toLowerCase();
    } catch (e) {
      dedupKey = lower;
    }

    if (
      !cleanUrl || 
      cleanUrl.endsWith('/') || 
      lower === 'null' || 
      lower === 'undefined' || 
      lower.endsWith('/null') || 
      lower.endsWith('/undefined') || 
      addedUrls.has(dedupKey)
    ) return;
    
    addedUrls.add(dedupKey);
    allImages.push({
      organ: organ.toLowerCase(),
      url: cleanUrl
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

  // 1. Live Storage images passed in - take ONLY storage images when uploaded files exist
  if (Array.isArray(storageImages) && storageImages.length > 0) {
    storageImages.forEach(img => {
      if (img && img.organ && img.url) {
        addImage(img.organ, img.url);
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

