import { getImageAnnotations, getImageTitle } from '../services/plantService.js';

const SUB_ORGAN_SYNONYMS = {
  inflorescence: [
    'inflorescence', 'panicle', 'panicles', 'cyme', 'cymes', 'cymose',
    'raceme', 'spike', 'umbel', 'corymb', 'peduncle', 'rachis',
    'flowering twig', 'flower twig'
  ],
  perianth: [
    'perianth', 'tepal', 'tepals', 'petal', 'petals', 'sepal', 'sepals',
    'petals and sepals', 'sepals and petals', 'petal sepals', 'sepals petals'
  ],
  calyx: [
    'calyx', 'sepal', 'sepals', 'gamosepalous', 'polysepalous', 'epicalyx'
  ],
  corolla: [
    'corolla', 'petal', 'petals', 'polypetalous', 'gamopetalous',
    'corolla tube', 'corolla lobe', 'corolla lobes', 'upper lip', 'lower lip', 'throat',
    'scales of petals', 'petal scale', 'petal scales'
  ],
  disk: [
    'disk', 'disc', 'nectary', 'nectariferous'
  ],
  androecium: [
    'androecium', 'stamen', 'stamens', 'anther', 'anthers',
    'filament', 'filaments', 'pollen', 'staminode', 'polyandrous',
    'monadelphous', 'diadelphous'
  ],
  gynoecium: [
    'gynoecium', 'pistil', 'carpel', 'carpels', 'ovary', 'style',
    'stigma', 'ovule', 'ovules', 'placenta', 'locule',
    'monocarpellary', 'syncarpous', 'nectary', 'nectaries',
    'nectarine', 'nectarines', 'nectariferous'
  ],
  flower: [
    'flower', 'flowers', 'floral', 'floret', 'bract', 'bracts',
    'bracteole', 'bracteoles', 'pedicel', 'bud', 'buds', 'perianth',
    'tepal', 'tepals', 'complete flower', 'whole flower',
    'stages', 'flower stage', 'floral stage', 'pseudostipule', 'pseudostipules'
  ],
  seed: [
    'seed', 'seeds', 'stone', 'kernel', 'endocarp', 'testa',
    'cotyledon', 'cotyledons', 'hilum', 'embryo', 'dissected nut', 'dissected fruit'
  ],
  fruit: [
    'fruit', 'fruits', 'fruiting', 'frutting', 'drupe', 'drupes', 'nut', 'nuts',
    'berry', 'pod', 'capsule', 'receptacle', 'cashew apple', 'pericarp', 'mesocarp',
    'mature fruit', 'mature fruiting', 'initial stage of fruit', 'latex'
  ],
  leaf: [
    'leaf', 'leaves', 'foliage', 'leaflet', 'leaflets', 'lamina',
    'petiole', 'petioles', 'petiolule', 'stipule', 'stipules',
    'phyllotaxy', 'venation', 'midrib', 'leaf apex', 'leaf apices',
    'leaf base', 'leaf margin', 'leaf margins', 'adaxial', 'abaxial',
    'dorsal', 'ventral'
  ],
  stem: [
    'stem', 'stems', 'bark', 'trunk', 'branch', 'branches',
    'branchlet', 'branchlets', 'twig', 'wood', 'node', 'internode', 'lenticel'
  ],
  habit: [
    'habit', 'growth form', 'whole plant', 'general habit',
    'crown', 'tree', 'shrub', 'herb', 'climber', 'liana'
  ]
};

const SPECIFIC_FLORAL_WHORLS = [
  'inflorescence',
  'calyx',
  'corolla',
  'disk',
  'androecium',
  'gynoecium'
];

const TRAIT_KEY_STOP_WORDS = new Set([
  'of', 'and', 'or', 'the', 'their', 'in', 'on', 'to', 'with',
  'type', 'types', 'size', 'colour', 'color', 'shape', 'number',
  'other', 'special', 'characters', 'character', 'presence',
  'arrangement', 'attachment', 'duration', 'cohesion', 'adhesion',
  'external', 'position', 'parts', 'surface'
]);

const GENERIC_PARENT_WORDS = new Set([
  'leaf', 'leaves', 'flower', 'flowers', 'floral', 'fruit', 'fruits',
  'stem', 'habit', 'plant', 'seed', 'seeds'
]);

const WORD_NORMALIZATIONS = {
  apices: 'apex',
  leaves: 'leaf',
  sepals: 'sepal',
  petals: 'petal',
  stamens: 'stamen',
  anthers: 'anther',
  filaments: 'filament',
  carpels: 'carpel',
  ovules: 'ovule',
  bracts: 'bract',
  bracteoles: 'bracteole',
  margins: 'margin',
  surfaces: 'surface',
  petioles: 'petiole',
  stipules: 'stipule',
  seeds: 'seed',
  fruits: 'fruit',
  drupes: 'drupe',
  nuts: 'nut',
  panicles: 'panicle',
  cymes: 'cyme',
  branches: 'branch',
  branchlets: 'branchlet',
  disc: 'disk'
};

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/colour/g, 'color')
    .replace(/[_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsWholePhrase(normalizedText, phrase) {
  if (!normalizedText || !phrase) return false;
  const cleanPhrase = normalizeText(phrase);
  if (!cleanPhrase) return false;
  const re = new RegExp(`(?:^|\\b)${escapeRegex(cleanPhrase)}(?:\\b|$)`, 'i');
  return re.test(normalizedText);
}

function countPhraseMatches(normalizedText, phrases) {
  if (!normalizedText || !Array.isArray(phrases) || phrases.length === 0) return 0;
  let hits = 0;
  for (const phrase of phrases) {
    if (containsWholePhrase(normalizedText, phrase)) {
      hits += 1;
    }
  }
  return hits;
}

/**
 * Extracts integer figure numbers from botanical trait strings such as
 * "(Fig 24)", "(Fig. 25, 26)", "(Fig 12-14)", or "(Fig 23 and 24)".
 */
export function extractFigNumbersFromText(text) {
  const nums = new Set();
  if (!text) return nums;
  const str = String(text);
  const regex = /(?:Fig|Figure)\.?\s*([0-9]+(?:\s*(?:,|and|&|-|–)\s*[0-9]+)*)/gi;

  for (const match of str.matchAll(regex)) {
    const group = match[1] || '';
    const segments = group.split(/\s*(?:,|and|&)\s*/i);
    for (const seg of segments) {
      const rangeMatch = seg.trim().match(/^(\d+)\s*[-–]\s*(\d+)$/);
      if (rangeMatch) {
        const start = Number(rangeMatch[1]);
        const end = Number(rangeMatch[2]);
        if (Number.isFinite(start) && Number.isFinite(end) && end >= start && end - start <= 15) {
          for (let n = start; n <= end; n += 1) nums.add(n);
          continue;
        }
      }
      const singleMatches = seg.match(/\d+/g) || [];
      for (const n of singleMatches) {
        const parsed = Number(n);
        if (Number.isFinite(parsed)) nums.add(parsed);
      }
    }
  }
  return nums;
}

/**
 * Extracts figure numbers from an image filename, URL, or custom photo title
 * (e.g. "Fig.37 (2).jpg" -> {37}, "Fig. 25 - Calyx" -> {25}).
 */
export function extractFigNumbersFromImage(img, title = '') {
  const nums = new Set();
  if (!img && !title) return nums;

  let fileName = img?.name || '';
  if (!fileName && img?.url) {
    try {
      fileName = decodeURIComponent((img.url.split('/').pop() || '').split('?')[0]);
    } catch {
      fileName = (img.url.split('/').pop() || '').split('?')[0];
    }
  }

  for (const source of [fileName, title]) {
    if (!source) continue;
    const matches = String(source).matchAll(/(?:^|[^a-z])(?:fig|figure)[.\s_-]*([0-9]+)/gi);
    for (const m of matches) {
      const parsed = Number(m[1]);
      if (Number.isFinite(parsed)) nums.add(parsed);
    }
  }
  return nums;
}

function getCleanImageFilename(img) {
  let raw = img?.name || '';
  if (!raw && img?.url) {
    try {
      raw = decodeURIComponent((img.url.split('/').pop() || '').split('?')[0]);
    } catch {
      raw = (img.url.split('/').pop() || '').split('?')[0];
    }
  }
  return normalizeText(
    raw
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/\b(?:img|dsc|pxl|whatsapp\s*image|copy|recovered|fig|figure)[\s._-]*\d*\b/gi, ' ')
  );
}

function getImageMetadata(img, plant) {
  const title = img?.title || getImageTitle(plant, img?.url) || '';
  const annotations = getImageAnnotations(plant?.annotations, img?.url);
  const pinTexts = [];
  const pinTerms = [];
  for (const pin of annotations) {
    if (pin?.label) pinTexts.push(pin.label);
    if (pin?.term) {
      pinTexts.push(pin.term);
      pinTerms.push(normalizeText(pin.term));
    }
    if (pin?.note) pinTexts.push(pin.note);
  }

  return {
    title,
    normTitle: normalizeText(title),
    normPins: normalizeText(pinTexts.join(' ')),
    pinTerms,
    normFile: getCleanImageFilename(img),
    figNums: extractFigNumbersFromImage(img, title)
  };
}

export function classifySubOrganKeys(organName) {
  const norm = normalizeText(organName);
  if (!norm) return [];

  const keys = [];
  if (norm.includes('inflorescence')) keys.push('inflorescence');
  if (norm.includes('perianth') || (norm.includes('petal') && norm.includes('sepal'))) keys.push('perianth');
  if (norm.includes('calyx') || norm.includes('sepal')) keys.push('calyx');
  if (norm.includes('corolla') || norm.includes('petal')) keys.push('corolla');
  if (norm.includes('disk') || norm.includes('disc')) keys.push('disk');
  if (norm.includes('androecium') || norm.includes('stamen')) keys.push('androecium');
  if (norm.includes('gynoecium') || norm.includes('pistil') || norm.includes('carpel')) keys.push('gynoecium');
  if (norm.includes('flower') && keys.length === 0) keys.push('flower');
  if (norm.includes('fruit')) keys.push('fruit');
  if (norm.includes('seed')) keys.push('seed');
  if (norm.includes('leaf') || norm.includes('foliage')) keys.push('leaf');
  if (norm.includes('stem') || norm.includes('bark')) keys.push('stem');
  if (norm.includes('habit') || norm.includes('growth')) keys.push('habit');

  return keys;
}

function getSubOrganSortRank(catKey, organName) {
  const name = normalizeText(organName);
  if (catKey === 'flower') {
    if (name.includes('inflorescence') || name.includes('panicle') || name.includes('cyme')) return 0;
    if (
      name === 'flower' ||
      name === 'flowers' ||
      (name.includes('flower') &&
        !name.includes('petal') &&
        !name.includes('sepal') &&
        !name.includes('perianth') &&
        !name.includes('calyx') &&
        !name.includes('corolla'))
    ) {
      return 1;
    }
    if (
      (name.includes('petal') || name.includes('sepal') || name.includes('perianth')) &&
      !name.includes('calyx') &&
      !name.includes('corolla')
    ) {
      return 2;
    }
    if (name.includes('calyx')) return 3;
    if (name.includes('corolla')) return 4;
    if (name.includes('disk') || name.includes('disc')) return 5;
    if (
      name.includes('androecium') ||
      name.includes('stamen') ||
      name.includes('anther') ||
      name.includes('filament')
    ) {
      return 6;
    }
    if (
      name.includes('gynoecium') ||
      name.includes('pistil') ||
      name.includes('carpel') ||
      name.includes('ovary') ||
      name.includes('style') ||
      name.includes('stigma')
    ) {
      return 7;
    }
    return 8;
  }

  if (catKey === 'fruit') {
    if (name.includes('fruit')) return 0;
    if (name.includes('seed')) return 1;
    return 2;
  }

  return 0;
}

/**
 * Sorts sub-organ entries into canonical botanical order (immune to PostgreSQL JSONB key sorting).
 */
export function sortSubOrgansByCategory(catKey, subOrgans = []) {
  if (!Array.isArray(subOrgans) || subOrgans.length <= 1) return subOrgans;
  return [...subOrgans]
    .map((item, idx) => ({
      item,
      idx,
      rank: getSubOrganSortRank(catKey, item?.organ)
    }))
    .sort((a, b) => (a.rank - b.rank) || (a.idx - b.idx))
    .map((entry) => entry.item);
}

function hasSpecificFloralWhorlMention(normText) {
  if (!normText) return false;
  return SPECIFIC_FLORAL_WHORLS.some((whorl) =>
    countPhraseMatches(normText, SUB_ORGAN_SYNONYMS[whorl]) > 0
  );
}

function hasSpecificSeedOnlyMention(normText) {
  if (!normText) return false;
  const seedHits = countPhraseMatches(normText, SUB_ORGAN_SYNONYMS.seed);
  const fruitHits = countPhraseMatches(normText, SUB_ORGAN_SYNONYMS.fruit);
  return seedHits > 0 && fruitHits === 0;
}

function getSubOrganSynonyms(organName) {
  const keys = classifySubOrganKeys(organName);
  const phrases = new Set();
  const cleanOrgan = normalizeText(organName);
  if (cleanOrgan) phrases.add(cleanOrgan);

  for (const key of keys) {
    for (const syn of SUB_ORGAN_SYNONYMS[key] || []) {
      phrases.add(syn);
    }
  }
  return { keys, phrases: Array.from(phrases) };
}

function extractTraitTokens(charName) {
  const norm = normalizeText(charName).replace(/[^a-z0-9\s]/g, ' ');
  const rawTokens = norm.split(/\s+/).filter((w) => w.length >= 3 && !TRAIT_KEY_STOP_WORDS.has(w));
  const specific = new Set();
  const generic = new Set();

  for (const token of rawTokens) {
    const normalized = WORD_NORMALIZATIONS[token] || token;
    if (GENERIC_PARENT_WORDS.has(normalized)) {
      generic.add(token);
      generic.add(normalized);
    } else {
      specific.add(token);
      specific.add(normalized);
    }
  }

  return {
    specific: Array.from(specific),
    generic: Array.from(generic),
    fullPhrase: norm
  };
}

/**
 * Scores a single image against a trait row [char, val].
 */
export function scoreImageForTraitRow(char, val, img, plant) {
  const meta = getImageMetadata(img, plant);
  const rowFigs = extractFigNumbersFromText(val);

  let score = 0;
  for (const f of rowFigs) {
    if (meta.figNums.has(f)) {
      score += 120;
    }
  }

  const { specific, generic, fullPhrase } = extractTraitTokens(char);

  if (fullPhrase && fullPhrase.length >= 4) {
    if (containsWholePhrase(meta.normTitle, fullPhrase)) score += 70;
    if (containsWholePhrase(meta.normPins, fullPhrase)) score += 65;
    if (containsWholePhrase(meta.normFile, fullPhrase)) score += 45;
  }

  for (const tok of specific) {
    if (containsWholePhrase(meta.normTitle, tok)) score += 45;
    if (containsWholePhrase(meta.normPins, tok)) score += 40;
    if (containsWholePhrase(meta.normFile, tok)) score += 25;
  }

  // Only award generic parent tokens if no conflicting specific token or if there are no specific tokens
  if (specific.length === 0) {
    for (const tok of generic) {
      if (containsWholePhrase(meta.normTitle, tok)) score += 20;
      if (containsWholePhrase(meta.normPins, tok)) score += 18;
    }
  }

  // Match annotation glossary terms against trait value text
  const normVal = normalizeText(val);
  for (const term of meta.pinTerms) {
    if (term.length >= 4 && containsWholePhrase(normVal, term)) {
      score += 25;
    }
  }

  return score;
}

/**
 * Returns candidate images matching a specific trait row [char, val], ordered best-first.
 */
export function matchImagesForTraitRow(char, val, candidateImages = [], plant) {
  if (!Array.isArray(candidateImages) || candidateImages.length === 0) return [];

  const scored = [];
  for (let i = 0; i < candidateImages.length; i += 1) {
    const img = candidateImages[i];
    if (!img?.url) continue;
    const score = scoreImageForTraitRow(char, val, img, plant);
    if (score > 0) {
      scored.push({ img, score, order: i });
    }
  }

  scored.sort((a, b) => (b.score - a.score) || (a.order - b.order));
  return scored.map((item) => item.img);
}

/**
 * Scores a single image against an entire sub-organ { organ, pairs }.
 */
function scoreImageForSubOrgan(organ, pairs, img, plant) {
  const meta = getImageMetadata(img, plant);
  const { keys, phrases } = getSubOrganSynonyms(organ);
  const isGenericFlower = keys.length === 1 && keys[0] === 'flower';
  const isGenericFruitOnly = keys.length === 1 && keys[0] === 'fruit';

  let figHits = 0;
  let rowScoreSum = 0;

  for (const [char, val] of pairs || []) {
    const rowFigs = extractFigNumbersFromText(val);
    let matchedRowFig = false;
    for (const f of rowFigs) {
      if (meta.figNums.has(f)) {
        matchedRowFig = true;
        figHits += 1;
      }
    }
    if (!matchedRowFig) {
      const rowScore = scoreImageForTraitRow(char, val, img, plant);
      if (rowScore >= 35) {
        rowScoreSum += rowScore;
      }
    }
  }

  let titleHits = countPhraseMatches(meta.normTitle, phrases);
  let pinHits = countPhraseMatches(meta.normPins, phrases);
  let fileHits = countPhraseMatches(meta.normFile, phrases);

  // Prevent "Calyx of flower" from pulling a Calyx photo into the generic Flower row
  // unless it also explicitly cites a Flower figure or flower-specific keyword (bract/pedicel).
  if (isGenericFlower) {
    const flowerSpecificOnly = ['bract', 'bracts', 'bracteole', 'bracteoles', 'pedicel', 'bud', 'buds', 'whole flower', 'complete flower', 'floret'];
    if (hasSpecificFloralWhorlMention(meta.normTitle) && countPhraseMatches(meta.normTitle, flowerSpecificOnly) === 0) {
      titleHits = 0;
    }
    if (hasSpecificFloralWhorlMention(meta.normPins) && countPhraseMatches(meta.normPins, flowerSpecificOnly) === 0) {
      pinHits = 0;
    }
    if (hasSpecificFloralWhorlMention(meta.normFile) && countPhraseMatches(meta.normFile, flowerSpecificOnly) === 0) {
      fileHits = 0;
    }
  }

  // Prevent a seed-only photo from appearing in Fruit when Seed is a separate sub-organ
  if (isGenericFruitOnly) {
    if (hasSpecificSeedOnlyMention(meta.normTitle)) titleHits = 0;
    if (hasSpecificSeedOnlyMention(meta.normPins)) pinHits = 0;
    if (hasSpecificSeedOnlyMention(meta.normFile)) fileHits = 0;
  }

  return figHits * 100 + titleHits * 65 + pinHits * 50 + fileHits * 40 + Math.min(rowScoreSum, 80);
}

function getCanonicalImageKey(img) {
  const url = typeof img === 'string' ? img : img?.url;
  if (!url || typeof url !== 'string') return '';
  try {
    return decodeURIComponent(url).trim().toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

function deduplicateImageList(images = []) {
  const out = [];
  const seen = new Set();
  for (const img of images || []) {
    const key = getCanonicalImageKey(img);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(img);
  }
  return out;
}

function getSpecificityTieWeight(catKey, organName) {
  const keys = classifySubOrganKeys(organName);
  if (catKey === 'flower') {
    const isGenericFlowerOnly = keys.length === 1 && keys[0] === 'flower';
    return isGenericFlowerOnly ? 0 : 1;
  }
  if (catKey === 'fruit') {
    const isGenericFruitOnly = keys.length === 1 && keys[0] === 'fruit';
    return isGenericFruitOnly ? 0 : 1;
  }
  return 1;
}

/**
 * Builds the photo-to-sub-organ alignment plan for a morphological category.
 * Guarantees each specimen photo is assigned to at most one sub-organ and never duplicated.
 */
export function buildSubOrganPhotoPlan({
  catKey,
  catTraits = [],
  catImages = [],
  allSpecimenImages = [],
  excludedUrls = [],
  plant
}) {
  const uniqueCatImages = deduplicateImageList(catImages);
  const uniqueAllImages = deduplicateImageList(allSpecimenImages);
  const excludedKeys = new Set();
  for (const item of excludedUrls || []) {
    const k = getCanonicalImageKey(item);
    if (k) excludedKeys.add(k);
  }

  if (!Array.isArray(catTraits) || catTraits.length === 0) {
    return {
      useAlignedSubOrganRows: false,
      subOrganRows: [],
      unmatchedCatImages: uniqueCatImages
    };
  }

  // Single sub-organ (e.g. Foliage & Leaf, Stem & Bark, Plant Habit)
  if (catTraits.length === 1) {
    const only = catTraits[0];
    let images = uniqueCatImages;
    if (images.length === 0 && uniqueAllImages.length > 0) {
      const fallbackMatched = [];
      for (const img of uniqueAllImages) {
        const key = getCanonicalImageKey(img);
        if (!key || excludedKeys.has(key)) continue;
        if (scoreImageForSubOrgan(only.organ, only.pairs, img, plant) >= 100) {
          fallbackMatched.push(img);
        }
      }
      images = fallbackMatched;
    }
    return {
      useAlignedSubOrganRows: true,
      subOrganRows: [
        {
          organ: only.organ,
          pairs: only.pairs,
          images,
          hasDirectMatch: images.length > 0
        }
      ],
      unmatchedCatImages: []
    };
  }

  // Multi-sub-organ category (e.g. Flower & Inflorescence, Fruit & Seed):
  // Assign each unique photo strictly once to its single highest-scoring sub-organ.
  const claimedKeys = new Set();
  const rowAssignments = catTraits.map(() => []);

  uniqueCatImages.forEach((img, imgOrder) => {
    const key = getCanonicalImageKey(img);
    if (!key) return;

    let bestRowIdx = -1;
    let bestScore = 0;
    let bestSpecificity = -1;

    catTraits.forEach(({ organ, pairs }, rowIdx) => {
      const score = scoreImageForSubOrgan(organ, pairs, img, plant);
      if (score <= 0) return;
      const spec = getSpecificityTieWeight(catKey, organ);
      if (
        score > bestScore ||
        (score === bestScore && spec > bestSpecificity)
      ) {
        bestScore = score;
        bestSpecificity = spec;
        bestRowIdx = rowIdx;
      }
    });

    if (bestRowIdx !== -1) {
      rowAssignments[bestRowIdx].push({ img, score: bestScore, order: imgOrder });
      claimedKeys.add(key);
    }
  });

  // Cross-category fallback ONLY for sub-organs with no local match and ONLY using images
  // not claimed by any sub-organ or owned by another visible organ category.
  if (uniqueAllImages.length > 0) {
    const unmatchedRows = catTraits
      .map((t, idx) => ({ ...t, idx }))
      .filter(({ idx }) => rowAssignments[idx].length === 0);

    if (unmatchedRows.length > 0) {
      uniqueAllImages.forEach((img, imgOrder) => {
        const key = getCanonicalImageKey(img);
        if (!key || claimedKeys.has(key) || excludedKeys.has(key)) return;

        let bestRowIdx = -1;
        let bestScore = 99; // require >= 100 explicit citation match
        let bestSpecificity = -1;

        for (const { organ, pairs, idx } of unmatchedRows) {
          const score = scoreImageForSubOrgan(organ, pairs, img, plant);
          if (score < 100) continue;
          const spec = getSpecificityTieWeight(catKey, organ);
          if (
            score > bestScore ||
            (score === bestScore && spec > bestSpecificity)
          ) {
            bestScore = score;
            bestSpecificity = spec;
            bestRowIdx = idx;
          }
        }

        if (bestRowIdx !== -1) {
          rowAssignments[bestRowIdx].push({ img, score: bestScore, order: imgOrder });
          claimedKeys.add(key);
        }
      });
    }
  }

  const rawRows = catTraits.map(({ organ, pairs }, rowIdx) => {
    const assigned = rowAssignments[rowIdx];
    assigned.sort((a, b) => (b.score - a.score) || (a.order - b.order));
    const matchedImages = assigned.map((entry) => entry.img);
    return {
      organ,
      pairs,
      images: matchedImages,
      hasDirectMatch: matchedImages.length > 0
    };
  });

  const hasAnyDirectMatch = rawRows.some((r) => r.hasDirectMatch);

  // If zero sub-organs matched any specific photo (e.g., untitled IMG_xxxx photos with no Fig citations),
  // keep the unified category layout rather than rendering empty photo slots per sub-organ.
  if (!hasAnyDirectMatch) {
    return {
      useAlignedSubOrganRows: false,
      subOrganRows: rawRows,
      unmatchedCatImages: []
    };
  }

  const unclaimedCatImages = uniqueCatImages.filter((img) => {
    const key = getCanonicalImageKey(img);
    return key && !claimedKeys.has(key);
  });

  // Route remaining category photos to an existing sub-organ row (never into a separate section)
  if (unclaimedCatImages.length > 0) {
    const targetRow =
      rawRows.find((r) => {
        if (r.hasDirectMatch) return false;
        const keys = classifySubOrganKeys(r.organ);
        return keys.includes(catKey);
      }) ||
      rawRows.find((r) => {
        const keys = classifySubOrganKeys(r.organ);
        return keys.includes(catKey);
      }) ||
      rawRows[0];
    if (targetRow) {
      targetRow.images = [...targetRow.images, ...unclaimedCatImages];
      for (const img of unclaimedCatImages) {
        const key = getCanonicalImageKey(img);
        if (key) claimedKeys.add(key);
      }
    }
  }

  const finalUnmatched = uniqueCatImages.filter((img) => {
    const key = getCanonicalImageKey(img);
    return key && !claimedKeys.has(key);
  });

  return {
    useAlignedSubOrganRows: true,
    subOrganRows: rawRows,
    unmatchedCatImages: finalUnmatched
  };
}
