/**
 * Canonical Monograph Description Schema & Normalizer
 * Strictly defines the 11 organ sections and their permitted sub-fields.
 * Generic "Description" fields are never permitted in any organ part.
 */

export const MONOGRAPH_ORGAN_SCHEMA = [
  {
    organ: 'Habit',
    fields: ['Habit']
  },
  {
    organ: 'Stem',
    fields: [
      'Habit',
      'Type of Stem',
      'External Shape',
      'Branching',
      'Interior',
      'Surface',
      'Colour of Stem',
      'Other Characters'
    ]
  },
  {
    organ: 'Leaf',
    fields: [
      'Bearing of Leaves',
      'Phyllotaxy',
      'Stipules And Their Types',
      'Types of Leaves',
      'Leaf Attachment',
      'Leaf Shape',
      'Leaf Size',
      'Leaf Margins',
      'Leaf Apices',
      'Leaf Base',
      'Leaf Surfaces/Lamina',
      'Venation',
      'Texture',
      'Other Characters'
    ]
  },
  {
    organ: 'Inflorescence',
    fields: ['Position', 'Type', 'Peduncle', 'Other']
  },
  {
    organ: 'Flower',
    fields: [
      'Bracts And Bracteoles',
      'Attachment of Flower',
      'Presence of Floral Whorls',
      'Symmetry',
      'Presence of Reproductive Organs',
      'Number of Floral Parts',
      'Position of Floral Organs On Thalamus',
      'Arrangement of Floral Organs',
      'Color',
      'Size of Flower',
      'Other Special Characters'
    ]
  },
  {
    organ: 'Calyx',
    fields: [
      'Number of Sepals',
      'Cohesion',
      'Aestivation',
      'Duration of Calyx',
      'Shape of Sepal',
      'Sepal Surface',
      'Size',
      'Apex of Sepal',
      'Base of Sepal',
      'Other Special Characters'
    ]
  },
  {
    organ: 'Corolla',
    fields: [
      'Number of Petals',
      'Cohesion',
      'Aestivation',
      'Shape of Corolla',
      'Colour of Corolla',
      'Appendages of Corolla',
      'Size of Corolla/Petals',
      'Petals Surface',
      'Other Special Characters'
    ]
  },
  {
    organ: 'Androecium',
    fields: [
      'Number of Stamens',
      'Cohesion of Stamens',
      'Adhesion of Stamens',
      'Length of Filament',
      'Attachment of Filament to Anther',
      'Types of Connectives',
      'Other Special Characters'
    ]
  },
  {
    organ: 'Gynoecium',
    fields: [
      'Number of Carpels',
      'Cohesion of Carpels',
      'Style',
      'Stigma',
      'Other Special Characters'
    ]
  },
  {
    organ: 'Fruit',
    fields: [
      'Type of Fruits',
      'Colour and Surface',
      'Attachment',
      'Shape',
      'Size',
      'Other'
    ]
  },
  {
    organ: 'Seed',
    fields: [
      'Type',
      'Colour and Surface',
      'Attachment',
      'Shape',
      'Size',
      'Other'
    ]
  }
];

export const MONOGRAPH_ORGAN_ORDER = MONOGRAPH_ORGAN_SCHEMA.map((s) => s.organ);

const SCHEMA_BY_ORGAN = new Map(MONOGRAPH_ORGAN_SCHEMA.map((s) => [s.organ, s.fields]));

function normKey(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveCanonicalOrgan(rawOrgan) {
  const n = normKey(rawOrgan);
  if (!n) return null;
  if (n === 'habit' || n === 'plant habit') return 'Habit';
  if (n === 'stem' || n === 'stem & bark') return 'Stem';
  if (n === 'leaf' || n === 'foliage & leaf') return 'Leaf';
  if (n === 'inflorescence' || n === 'inflorescence & position') return 'Inflorescence';
  if (n === 'flower') return 'Flower';
  if (n === 'calyx') return 'Calyx';
  if (n === 'corolla') return 'Corolla';
  if (n === 'androecium' || n === 'disk' || n === 'disc') return 'Androecium';
  if (n === 'gynoecium') return 'Gynoecium';
  if (n === 'fruit' || n === 'fruit & seed') return 'Fruit';
  if (n === 'seed') return 'Seed';
  return null;
}

const OTHER_FIELD_FOR_ORGAN = {
  Habit: 'Habit',
  Stem: 'Other Characters',
  Leaf: 'Other Characters',
  Inflorescence: 'Other',
  Flower: 'Other Special Characters',
  Calyx: 'Other Special Characters',
  Corolla: 'Other Special Characters',
  Androecium: 'Other Special Characters',
  Gynoecium: 'Other Special Characters',
  Fruit: 'Other',
  Seed: 'Other'
};

const FIELD_ALIAS_MAP = {
  Stem: {
    'trunk & bark': 'Type of Stem'
  },
  Leaf: {
    'leaf surfaces': 'Leaf Surfaces/Lamina',
    'leaflet shape & size': 'Leaf Shape',
    'leaf apex & base': 'Leaf Apices',
    'venation & petiole': 'Venation',
    'leaf colour': 'Other Characters',
    'leaf color': 'Other Characters'
  },
  Flower: {
    colour: 'Color',
    'character & fragrance': 'Other Special Characters',
    other: 'Other Special Characters'
  },
  Calyx: {
    'structure & size': 'Size',
    teeth: 'Other Special Characters',
    other: 'Other Special Characters'
  },
  Corolla: {
    'structure & color': 'Colour of Corolla',
    'color of corolla': 'Colour of Corolla',
    lobes: 'Other Special Characters',
    other: 'Other Special Characters'
  },
  Androecium: {
    filaments: 'Length of Filament',
    other: 'Other Special Characters'
  },
  Gynoecium: {
    'style & stigma': 'Style',
    other: 'Other Special Characters'
  },
  Fruit: {
    'receptacle / other': 'Other',
    'calyx support': 'Other'
  }
};

function appendFieldValue(bucket, field, val, labelPrefix = '') {
  const cleanVal = String(val || '').trim();
  if (!cleanVal) return;
  const formatted = labelPrefix ? `${labelPrefix}: ${cleanVal}` : cleanVal;
  if (!bucket[field]) {
    bucket[field] = formatted;
  } else if (!bucket[field].toLowerCase().includes(formatted.toLowerCase())) {
    bucket[field] = `${bucket[field]}; ${formatted}`;
  }
}

/**
 * Normalizes any traits map into the strict 11-organ canonical monograph format,
 * preserving existing data via field mapping while stripping any generic "Description" fields.
 */
export function normalizeTraitsToMonographSchema(rawTraits = {}) {
  if (!rawTraits || typeof rawTraits !== 'object') return {};

  const buckets = {};
  MONOGRAPH_ORGAN_ORDER.forEach((organ) => {
    buckets[organ] = {};
  });

  Object.entries(rawTraits).forEach(([rawOrgan, rawFields]) => {
    if (!rawFields || typeof rawFields !== 'object') return;
    const rawOrganNorm = normKey(rawOrgan);
    const defaultOrgan = resolveCanonicalOrgan(rawOrgan);
    if (!defaultOrgan) return;

    const isFruitAndSeed = rawOrganNorm === 'fruit & seed';
    const isDiskSection = rawOrganNorm === 'disk' || rawOrganNorm === 'disc';

    Object.entries(rawFields).forEach(([rawKey, rawVal]) => {
      if (rawVal === null || rawVal === undefined) return;
      const cleanVal = String(rawVal).trim();
      if (!cleanVal) return;

      const kNorm = normKey(rawKey);
      // Never retain generic "description" fields or redundant phenology rows inside part tables
      if (kNorm === 'description' || kNorm === 'flowering and fruiting seasons') {
        return;
      }

      if (isDiskSection) {
        appendFieldValue(buckets.Androecium, 'Other Special Characters', cleanVal, 'Disk');
        return;
      }

      let targetOrgan = defaultOrgan;
      let candidateKey = rawKey;

      if (isFruitAndSeed) {
        if (kNorm === 'stone') {
          appendFieldValue(buckets.Seed, 'Other', cleanVal, 'Stone');
          return;
        }
        if (kNorm.startsWith('seed ') || kNorm === 'seed') {
          targetOrgan = 'Seed';
          candidateKey = rawKey.replace(/^seed\s*/i, '').trim() || 'Other';
        } else {
          targetOrgan = 'Fruit';
        }
      }

      const canonicalFields = SCHEMA_BY_ORGAN.get(targetOrgan) || [];
      const candNorm = normKey(candidateKey);

      // 1. Exact case/space-insensitive match against canonical fields
      const exactCanonical = canonicalFields.find((f) => normKey(f) === candNorm);
      if (exactCanonical) {
        appendFieldValue(buckets[targetOrgan], exactCanonical, cleanVal);
        return;
      }

      // 2. Known field aliases
      const aliasTarget = FIELD_ALIAS_MAP[targetOrgan]?.[candNorm];
      if (aliasTarget) {
        appendFieldValue(buckets[targetOrgan], aliasTarget, cleanVal);
        return;
      }

      // 3. Preserve non-standard legacy fields (e.g., Stamens, Anther, Ovary, Ovule, Stone, Size)
      // inside that part's canonical "Other*" slot with a clear label prefix
      const otherField = OTHER_FIELD_FOR_ORGAN[targetOrgan];
      if (otherField) {
        const prefix =
          ['other', 'other characters', 'other special characters'].includes(candNorm)
            ? ''
            : candidateKey.trim();
        appendFieldValue(buckets[targetOrgan], otherField, cleanVal, prefix);
      }
    });
  });

  // Emit only populated organs and populated canonical fields in canonical order
  const normalized = {};
  for (const { organ, fields } of MONOGRAPH_ORGAN_SCHEMA) {
    const bucket = buckets[organ];
    const cleanOrganObj = {};
    for (const f of fields) {
      if (bucket[f] && String(bucket[f]).trim() !== '') {
        cleanOrganObj[f] = String(bucket[f]).trim();
      }
    }
    if (Object.keys(cleanOrganObj).length > 0) {
      normalized[organ] = cleanOrganObj;
    }
  }
  return normalized;
}

/**
 * Creates a full editable draft containing all 11 canonical organs and all fields (including blanks).
 */
export function createEmptyMonographDraft(rawTraits = {}) {
  const normalized = normalizeTraitsToMonographSchema(rawTraits);
  const draft = {};
  for (const { organ, fields } of MONOGRAPH_ORGAN_SCHEMA) {
    draft[organ] = {};
    for (const f of fields) {
      draft[organ][f] = normalized[organ]?.[f] || '';
    }
  }
  return draft;
}

/**
 * Strips empty fields and ensures strictly schema-valid traits for saving/publishing.
 */
export function sanitizeMonographDraftForSave(draftTraits = {}) {
  return normalizeTraitsToMonographSchema(draftTraits);
}
