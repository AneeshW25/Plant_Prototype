import kewGlossaryData from '../data/kewGlossary.json' with { type: 'json' };

/**
 * Comprehensive Plain-English Botanical Terms Glossary
 * Designed for non-botanists and laymen to easily understand complex taxonomy jargon,
 * augmented with The Kew Plant Glossary (Henk Beentje, 3,663 terms & 746 illustrations).
 */

export const KEW_GLOSSARY = kewGlossaryData;

export const CUSTOM_GLOSSARY_STORAGE_KEY = 'floraindex_custom_glossary_terms_v1';

let CUSTOM_ENTRIES = [];
let CUSTOM_TERM_MAP = new Map();

function indexCustomEntry(map, entry) {
  if (!entry || !entry.term) return;
  const cleanExact = String(entry.term).toLowerCase().trim();
  if (cleanExact) {
    map.set(cleanExact, entry);
    map.set(cleanExact.replace(/-/g, ''), entry);
  }
  const aliases = expandTermAliases(entry.term);
  for (const alias of aliases) {
    if (!alias || alias.length < 2) continue;
    map.set(alias, entry);
  }
}

export function registerCustomGlossaryTerms(entries = []) {
  const normalized = Array.isArray(entries)
    ? entries
        .filter((item) => item && typeof item.term === 'string' && item.term.trim() && typeof item.definition === 'string' && item.definition.trim())
        .map((item) => ({
          id: item.id || `custom-${item.term.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')}`,
          term: item.term.trim(),
          definition: item.definition.trim(),
          images: Array.isArray(item.images) ? item.images.filter(Boolean) : [],
          isCustom: true,
          created_at: item.created_at || null,
          updated_at: item.updated_at || null
        }))
    : [];

  CUSTOM_ENTRIES = normalized;
  const nextMap = new Map();
  for (const entry of normalized) {
    indexCustomEntry(nextMap, entry);
  }
  CUSTOM_TERM_MAP = nextMap;
  return CUSTOM_ENTRIES;
}

export function getCustomGlossaryEntries() {
  return CUSTOM_ENTRIES;
}

// Hydrate any locally saved custom terms on startup so tooltips work immediately
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    const raw = window.localStorage.getItem(CUSTOM_GLOSSARY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        registerCustomGlossaryTerms(parsed);
      }
    }
  } catch {
    // Ignore malformed localStorage cache
  }
}

export function getAllGlossaryEntries() {
  if (CUSTOM_ENTRIES.length === 0) {
    return KEW_GLOSSARY;
  }

  const customByKey = new Map();
  const customById = new Map();
  for (const entry of CUSTOM_ENTRIES) {
    customByKey.set(entry.term.toLowerCase().trim(), entry);
    if (entry.id) customById.set(entry.id, entry);
  }

  const merged = [...CUSTOM_ENTRIES];
  for (const entry of KEW_GLOSSARY) {
    const key = entry.term ? entry.term.toLowerCase().trim() : '';
    if (customById.has(entry.id) || (key && customByKey.has(key))) {
      continue;
    }
    merged.push(entry);
  }

  return merged.sort((a, b) => a.term.localeCompare(b.term, undefined, { sensitivity: 'base' }));
}

export function getGlossaryStats(entries = getAllGlossaryEntries()) {
  return {
    totalTerms: entries.length,
    totalIllustrations: entries.reduce((sum, entry) => sum + (entry.images ? entry.images.length : 0), 0)
  };
}

export const KEW_GLOSSARY_STATS = {
  totalTerms: kewGlossaryData.length,
  illustratedTerms: kewGlossaryData.filter((entry) => entry.images && entry.images.length > 0).length,
  totalIllustrations: kewGlossaryData.reduce((sum, entry) => sum + (entry.images ? entry.images.length : 0), 0)
};

function expandTermAliases(rawTerm) {
  const aliases = new Set();
  const base = String(rawTerm || '').toLowerCase().trim();
  if (!base) return aliases;

  // Skip prefix/suffix-only entries (e.g. "a-", "-cephalous") and dot abbreviations (e.g. "cf.", "i.e.")
  if (base.startsWith('-') || base.endsWith('-') || /\./.test(base)) {
    return aliases;
  }

  // Handle parenthetical plural / singular / also / adjective notes: e.g. "acervulus (plural acervuli)"
  const parenNoteMatch = base.match(/^([^()]+)\s+\((?:plural|singular|also|adjective)\s+([^)]+)\)$/i);
  if (parenNoteMatch) {
    const main = parenNoteMatch[1].trim();
    const alt = parenNoteMatch[2].trim();
    if (main) aliases.add(main);
    if (alt) aliases.add(alt);
    return aliases;
  }

  // Handle optional suffix or letter in parentheses: e.g. "asymmetric(al)", "acropetal(-ous)", "chim(a)era"
  if (/\([^)]+\)/.test(base)) {
    const withoutParenContent = base.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    const withParenContent = base.replace(/\((-?[^)]+)\)/g, (_, inner) => inner.replace(/^-/, '')).replace(/\s+/g, ' ').trim();
    if (withoutParenContent) aliases.add(withoutParenContent);
    if (withParenContent) aliases.add(withParenContent);
    return aliases;
  }

  // Handle slash variants: e.g. "staminodal/staminodial"
  if (base.includes('/')) {
    base.split('/').forEach((part) => {
      const cleaned = part.trim();
      if (cleaned) aliases.add(cleaned);
    });
    return aliases;
  }

  aliases.add(base);
  return aliases;
}

const KEW_TERM_INDEX = (() => {
  const map = new Map();
  for (const entry of kewGlossaryData) {
    const aliases = expandTermAliases(entry.term);
    for (const alias of aliases) {
      if (!alias || alias.length < 3 || alias.includes(' ')) continue;
      const existing = map.get(alias);
      if (!existing || (!existing.images?.length && entry.images?.length)) {
        map.set(alias, entry);
      }
    }
  }
  return map;
})();

export function getKewTermEntry(term) {
  if (!term) return null;
  const clean = String(term).toLowerCase().trim();
  const normalized = clean.replace(/-/g, '');
  return (
    CUSTOM_TERM_MAP.get(clean) ||
    CUSTOM_TERM_MAP.get(normalized) ||
    KEW_TERM_INDEX.get(clean) ||
    KEW_TERM_INDEX.get(normalized) ||
    null
  );
}

export const BOTANICAL_GLOSSARY = {
  // --- FLORAL SYMMETRY & SEXUALITY ---
  actinomorphic: 'Radially symmetrical flower that can be divided into equal halves along any angle (star-shaped or circular).',
  zygomorphic: 'Bilaterally symmetrical flower divisible into equal halves along only one vertical line (like a butterfly or orchid).',
  bisexual: 'Flower containing both male (stamens) and female (pistil) reproductive parts.',
  hermaphrodite: 'Organism or flower having both male and female functional reproductive organs.',
  unisexual: 'Flower having only male or only female reproductive parts.',
  monoecious: 'Plant having separate male and female flowers on the same individual plant.',
  dioecious: 'Plant species with male flowers on one plant and female flowers on a separate plant.',
  polygamous: 'Plant bearing male, female, and bisexual flowers together on the same plant.',

  // --- FLORAL PARTS & WHORLS ---
  calyx: 'The outer protective green cup or ring of sepals that encloses an unopened flower bud.',
  corolla: 'The inner ring of colorful flower petals that attract bees and insect pollinators.',
  androecium: 'The collective male reproductive parts of a flower, consisting of pollen-bearing stamens.',
  gynoecium: 'The collective female reproductive parts of a flower, consisting of seed-producing carpels/pistil.',
  perianth: 'The outer floral envelope (sepals + petals combined, especially when they look identical).',
  tepal: 'An individual segment of a perianth when sepals and petals are indistinguishable (e.g. lily).',
  sepal: 'One of the outer green leaf-like protective segments of a flower bud.',
  petal: 'One of the inner brightly colored segments of a flower.',
  stamen: 'The male pollen-producing organ of a flower, consisting of a stalk (filament) and tip (anther).',
  anther: 'The swollen tip of a stamen where yellow pollen grains are formed.',
  filament: 'The slender thread-like stalk supporting the pollen-bearing anther.',
  pistil: 'The female seed-bearing organ consisting of sticky stigma, style tube, and basal ovary.',
  carpel: 'One of the individual female reproductive units of a flower (ovary + style + stigma).',
  stigma: 'The sticky top tip of the female pistil that catches airborne pollen grains.',
  style: 'The neck tube connecting the sticky stigma to the egg-containing ovary below.',
  ovary: 'The swollen base of the female pistil containing ovules that develop into fruit/seeds.',
  bract: 'A modified leaf or scale situated directly below a flower or flower cluster.',
  bracteole: 'A small secondary leaf-like bract on an individual flower stalk.',

  // --- FLORAL FUSION & SHAPES ---
  gamopetalous: 'Flowers with petals fused together into a continuous cup, tube, or funnel.',
  polypetalous: 'Flowers with separate, distinct petals that are not fused together.',
  gamosepalous: 'Sepals fused together forming a protective calyx cup or tube.',
  polysepalous: 'Sepals completely separate and distinct from one another.',
  campanulate: 'Bell-shaped flower cup or corolla structure.',
  infundibuliform: 'Funnel-shaped floral tube.',
  hypocrateriform: 'Salver-shaped corolla with a narrow cylindrical tube opening abruptly into a flat disc.',
  rotate: 'Wheel-shaped flat flower with a very short central tube.',
  papilionaceous: 'Butterfly-shaped flower characteristic of pea family (with standard, wings, and keel petals).',
  epipetalous: 'Stamens attached directly to the inner surface of the corolla petals.',
  monodelphous: 'Stamens fused by their filaments into a single cylinder surrounding the style.',
  diadelphous: 'Stamens fused into two distinct bundles (e.g. 9+1 stamen pattern in pea family).',
  syngenesious: 'Stamens fused together by their anthers while filaments remain free.',
  polyadelphous: 'Stamens grouped into three or more distinct bundles.',
  polyandrous: 'Having many stamens that are completely free and distinct from one another.',
  subulate: 'Awl-shaped; slender and tapering gradually from a broad base to a fine sharp point.',
  capitate: 'Ending in a rounded knob or head-like structure (e.g. capitate stigma or capitate filaments).',
  accrescent: 'Enlarging and continuing to grow even after flowering (e.g. fruiting calyx enclosing fruit).',

  // --- INFLORESCENCE (FLOWER ARRANGEMENT) ---
  inflorescence: 'The complete pattern or cluster of flowers arranged on a plant stem.',
  axillary: 'Arising from the joint (axil) where a leaf meets the main stem.',
  terminal: 'Growing at the tip or summit of a main stem branch.',
  raceme: 'Unbranched flower cluster where lower flowers bloom first on short stalks along a central stem.',
  racemose: 'Flower arrangement where lower flowers bloom first while main stem keeps growing.',
  cyme: 'A flower cluster in which the central or top flower blooms first, halting upward stem growth.',
  panicle: 'A loose, branched cluster of flowers where smaller flower stalks branch off a central main axis.',
  thyrse: 'A dense, compact, egg-shaped panicle of flowers.',
  umbel: 'Flower cluster where flower stalks radiate from a single central point like umbrella ribs.',
  corymb: 'Flat-topped flower cluster where lower stalks are longer so all flowers reach equal height.',
  spike: 'Unbranched flower cluster with stemless (sessile) flowers attached directly to main axis.',
  spicate: 'Spike-like flower arrangement.',
  verticillate: 'Arranged in whorls or circular rings around a single stem node.',
  verticillaster: 'A false whorl of flowers arranged around a stem node.',

  // --- LEAF & FOLIAGE CHARACTERISTICS ---
  phyllotaxy: 'The geometric arrangement pattern of leaves along a stem.',
  cauline: 'Leaves attached directly to the main trunk or primary stem.',
  ramal: 'Leaves attached to side branches.',
  alternate: 'Single leaves attached one by one at alternating levels along the stem.',
  opposite: 'Leaves arranged in pairs directly across from each other at the same stem node.',
  decussate: 'Opposite leaf pairs turned at 90-degree right angles relative to pairs above and below.',
  whorled: 'Three or more leaves radiating from a single node around the stem.',
  simple: 'A leaf consisting of a single unbroken blade.',
  compound: 'A leaf divided into two or more separate leaflets.',
  imparipinnate: 'Feather-like compound leaf ending with a single odd leaflet at the tip.',
  paripinnate: 'Feather-like compound leaf ending with a pair of leaflets at the tip.',
  foliolate: 'Composed of leaflets (e.g. 3-foliolate = clover-like 3 leaflets).',
  petiole: 'The leaf stalk connecting leaf blade to the stem.',
  petiolate: 'Having a leaf stalk (petiole).',
  pedicel: 'The small stem stalk supporting an individual single flower.',
  peduncle: 'The main stalk supporting an entire flower cluster (inflorescence).',
  sessile: 'Lacking a stalk; attached directly to the main stem.',
  stipule: 'A small leaf-like appendage at the base of a leaf stalk.',
  interpetiolar: 'Situated on the stem between the petioles of opposite leaves.',
  anastomosing: 'Leaf veins that net together and re-connect in a continuous network grid.',

  // --- LEAF SHAPES & MARGINS ---
  elliptic: 'Oval-shaped leaf widest near the middle and tapering equally toward both ends.',
  lanceolate: 'Spearhead-shaped; long and narrow, tapering toward a sharp tip.',
  ovate: 'Egg-shaped leaf profile, wider near the base.',
  obovate: 'Inversely egg-shaped; wider near the tip/apex than near the base.',
  oblanceolate: 'Inversely spearhead-shaped; wider near the tip than the base.',
  cordate: 'Heart-shaped at the base.',
  cuneate: 'Wedge-shaped; tapering straight to the base.',
  acuminate: 'Tapering gradually to a long, slender, sharp point.',
  acute: 'Sharp-pointed tip with straight sides meeting at an angle less than 90 degrees.',
  obtuse: 'Blunt or rounded tip meeting at an angle greater than 90 degrees.',
  emarginate: 'Notched at the tip or apex.',
  apiculate: 'Ending in a short, abrupt, flexible point.',
  mucronulate: 'Ending in a tiny sharp spine-like tip.',
  entire: 'Smooth leaf edge with no teeth, notches, or lobes.',
  serrate: 'Saw-toothed leaf edge with sharp teeth pointing forward.',
  dentate: 'Toothed leaf edge with teeth pointing straight outward.',
  crenate: 'Scalloped leaf edge with rounded teeth.',
  reniform: 'Kidney-shaped with a broad rounded apex and a notched basal attachment.',
  pyriform: 'Pear-shaped structure, wider at the base and tapering near the top.',
  oblong: 'Elongated shape significantly longer than broad, with nearly parallel side margins.',
  globose: 'Spherical or ball-shaped.',
  subglobose: 'Nearly spherical; slightly flattened or almost ball-shaped.',
  pinnate: 'Feather-like arrangement with leaflets or veins arranged along both sides of a central axis.',
  palmate: 'Hand-shaped arrangement with lobes or leaflets radiating outward from a central point.',
  retuse: 'Having a shallow, rounded notch at the tip or apex.',
  truncate: 'Ending abruptly at the base or apex as if cut straight across.',
  ciliate: 'Fringed along the margins with a row of fine, delicate hairs.',

  // --- SURFACE TEXTURE & HAIRINESS ---
  glabrous: 'Smooth surface completely free from hairs, fuzz, or scales.',
  pubescent: 'Covered with soft, short, fine downy hairs.',
  puberulous: 'Minutely pubescent; covered with extremely fine, microscopic hairs.',
  tomentose: 'Covered with dense, matted, woolly or felty hairs.',
  villous: 'Covered with long, soft, shaggy hairs that are not matted.',
  pilose: 'Bearing long, soft, straight, scattered hairs.',
  hirsute: 'Covered with coarse, stiff, erect hairs.',
  strigose: 'Bearing sharp, stiff hairs all pressed flat in one direction.',
  glandular: 'Bearing tiny secreting glands or sticky resin-producing droplets.',
  glaucous: 'Covered with a whitish, waxy bloom or powder that easily wipes off.',
  coriaceous: 'Tough, thick, and leathery texture.',
  subcoriaceous: 'Slightly leathery in texture.',
  scarious: 'Dry, thin, membranous, translucent, and paper-like.',
  plumose: 'Feather-like, with fine side hairs branching off a central axis.',
  muricated: 'Rough surface covered with short, hard, sharp points or prickles.',
  verruculose: 'Covered with tiny wart-like bumps or pimples.',
  verrucose: 'Warty surface covered with bumps.',
  pustular: 'Bearing blister-like swellings on the surface.',
  scabrous: 'Rough and harsh to the touch due to tiny stiff points or bristles.',
  tuberculate: 'Covered with small knobby bumps or pimples.',

  // --- FRUIT, SEED & STEM ---
  capsule: 'A dry fruit that splits open along multiple seams when ripe to release seeds.',
  berry: 'A fleshy fruit without a hard inner stone, containing seeds embedded in soft pulp.',
  follicle: 'A dry pod-like fruit that splits open along only one seam to release seeds.',
  pod: 'A dry fruit (legume) that splits open along two seams when ripe.',
  dehiscent: 'Splitting open spontaneously along seams when ripe to release seeds.',
  indehiscent: 'Remaining closed at maturity without opening spontaneously to release seeds.',
  aril: 'A fleshy, brightly colored outer covering or appendage surrounding a seed.',
  endocarp: 'The hard stony inner layer of a fruit enclosing the seed.',
  pericarp: 'The outer fruit wall surrounding the seeds.',
  succulent: 'Fleshy, juicy, water-storing plant tissues.',
  exserted: 'Protruding outward beyond surrounding floral parts (e.g. stamens extending outside corolla tube).',
  included: 'Enclosed inside surrounding floral parts without protruding outward.',
  buttressed: 'Having swollen, flared wall-like trunk supports extending outward at the base of a tree.',
  flexuous: 'Bending or zigzagging flexibly in alternate directions.',
  lenticels: 'Small raised breathing pores on plant bark and stems that allow gas exchange.',
  rhachis: 'The main central axis of a compound leaf or flower cluster.',
  rachis: 'The main central axis of a compound leaf or flower cluster.',
  fistular: 'Stem structure that is hollow inside like a tube.',
  quadrangular: 'Four-sided or square in cross-section.',
  terete: 'Smoothly cylindrical in cross-section.',
  suffruticose: 'Semi-shrubby; woody at the base with herbaceous upper shoots.',
  caducous: 'Falling off very early (e.g. sepals dropping as flower opens).',
  deciduous: 'Shedding leaves or floral parts annually or after fulfilling function.',
  persistent: 'Remaining attached long after flowering/fruiting (not falling off).',
  gibbous: 'Swollen or pouch-like on one side; protuberant near the base.',
  reticulate: 'Net-veined; veins branched and interconnected in a mesh-like pattern.',
  pentamerous: 'Having floral parts arranged in multiples of five (5 petals, 5 sepals, 5 stamens).',
  cymose: 'Arranged in a cyme-type inflorescence where central terminal flowers open first.',
  hoary: 'Covered with a grayish-white, very short and fine pubescence.',
  pedunculate: 'Borne upon or supported by a distinct flower stalk or peduncle.',
  receptacle: 'The thickened or expanded tip of a floral stalk that supports the flower parts or fruits.',
  glabrescent: 'Becoming nearly or completely glabrous (smooth and hairless) as the plant matures.',

  // --- REPRODUCTIVE, GYNOECIUM & ANDROECIUM ---
  superior: 'Ovary attached above the point of attachment of sepals, petals, and stamens (hypogynous flower).',
  inferior: 'Ovary situated below the point of attachment of sepals, petals, and stamens (epigynous flower).',
  monocarpellary: 'Gynoecium consisting of only a single carpel forming a solitary ovary chamber.',
  syncarpous: 'Flower with two or more carpels fused together into a single compound ovary.',
  apocarpous: 'Flower with separate, distinct, unfused carpels.',
  unilocular: 'Ovary or fruit containing a single internal chamber or seed cavity.',
  multilocular: 'Ovary or fruit having two or more internal chambers or seed cavities.',
  anatropous: 'An inverted ovule whose stalk is bent 180 degrees back so the opening (micropyle) points toward the stalk base.',
  pendulous: 'Hanging or suspended downward from the upper part or roof of the ovary chamber or branch.',
  subterminal: 'Arising or situated slightly to one side of the true apex or apex tip.',
  'sub-terminal': 'Arising or situated slightly to one side of the true apex or apex tip.',
  bifid: 'Deeply divided or forked into two distinct lobes or receptive arms.',
  punctiform: 'Reduced to a minute, pinpoint or tiny dot-like receptive surface.',
  fusiform: 'Spindle-shaped; widest near the middle and tapering symmetrically to both ends.',
  coherent: 'Floral parts of the same kind that are in close contact or slightly adhering together without complete organic fusion.',
  'dumb-bell': 'Having two rounded lobes connected by a narrower middle bridge (dumbbell-shaped).',
  disk: 'A fleshy, gland-bearing or nectar-secreting ring or pad developed from the floral receptacle beneath or around the ovary.',
  disc: 'A fleshy, gland-bearing or nectar-secreting ring or pad developed from the floral receptacle beneath or around the ovary.',
  villose: 'Covered with long, soft, shaggy hairs that are not matted.',
  undulate: 'Having a wavy margin rising and falling in shallow ripples.',
  deliquescent: 'Tree branching pattern where the main trunk divides repeatedly into spreading branches without a single dominant central leader.',
  exstipulate: 'Lacking stipules (small leaf-like appendages) at the base of the leaf stalk.',
  'ex-stipulate': 'Lacking stipules (small leaf-like appendages) at the base of the leaf stalk.',
  estipulate: 'Lacking stipules at the base of the leaf petiole (exstipulate).',
  stipules: 'Small paired leaf-like or scale-like appendages borne on either side of the petiole base.',
  unicostate: 'Having a single prominent primary central midrib or main vein running the length of the leaf.',
  obovoid: 'Inversely egg-shaped three-dimensional body (narrower at the base and wider near the apex).',
  'oblong-lanceolate': 'Between oblong and lanceolate; elongated shape with parallel sides near the center, tapering toward a pointed apex.',
  'ovate-oblong': 'Between ovate and oblong in shape; broader near the base and elongated.',
  'obovate-oblong': 'Between obovate and oblong in shape; broader toward the apex and elongated.',
  'linear-lanceolate': 'Narrow and elongated like a ribbon, tapering toward a sharp spearhead point.',
  lobed: 'Divided into distinct lobes or rounded segments along the margin or circumference.',
  drupe: 'A fleshy indehiscent fruit with an outer thin skin (exocarp), fleshy middle layer (mesocarp), and a hard stony endocarp enclosing a single seed (e.g. mango, cashew).',
  drupes: 'Fleshy indehiscent fruits with an outer skin, fleshy middle layer, and a hard stony endocarp enclosing a seed.'
};

/**
 * Context-aware lookup: Resolves term meaning, category, and organ
 * based on the plant organ and trait section in which the word appears.
 */
export function getContextualTermData(baseTerm, organKey = '', traitName = '', subOrgan = '') {
  if (!baseTerm) return null;
  const organ = (organKey || '').toLowerCase();
  const trait = (traitName || '').toLowerCase();
  const sub = (subOrgan || '').toLowerCase();

  // Helper context detectors
  const isStigma = trait.includes('stigma') || sub.includes('stigma');
  const isStyle = trait.includes('style') || sub.includes('style');
  const isOvary = trait.includes('ovary') || sub.includes('ovary');
  const isOvule = trait.includes('ovule') || sub.includes('ovule');
  const isCarpel = trait.includes('carpel') || sub.includes('carpel');
  const isGynoecium = sub.includes('gynoecium') || isStigma || isStyle || isOvary || isOvule || isCarpel;
  const isStamen = trait.includes('stamen') || sub.includes('androecium') || trait.includes('anther') || trait.includes('filament') || trait.includes('connective');
  const isFloral = organ.includes('flower') || isGynoecium || isStamen || sub.includes('calyx') || sub.includes('corolla') || sub.includes('perianth') || trait.includes('petal') || trait.includes('sepal') || sub.includes('inflorescence') || sub.includes('disk');
  const isFruit = organ.includes('fruit') || sub.includes('fruit') || sub.includes('seed') || trait.includes('fruit') || trait.includes('seed') || trait.includes('stone');
  const isLeaf = organ.includes('leaf') || sub.includes('leaf') || trait.includes('leaf') || trait.includes('foliage');
  const isStem = organ.includes('stem') || sub.includes('stem') || trait.includes('stem') || trait.includes('trunk') || trait.includes('bark') || trait.includes('branch');
  const isHabit = organ.includes('habit') || trait.includes('habit') || sub.includes('habit');

  // --- SIMPLE ---
  if (baseTerm === 'simple') {
    if (isStigma) {
      return {
        term: 'simple',
        definition: 'A single, undivided stigma tip that is unbranched, not lobed, and not divided into multiple receptive arms.',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isGynoecium || isOvary || isStyle) {
      return {
        term: 'simple',
        definition: 'A single, undivided pistil or ovary formed from a single solitary carpel (monocarpellary).',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isFloral || sub.includes('inflorescence') || trait.includes('inflorescence')) {
      return {
        term: 'simple',
        definition: 'An unbranched floral structure or solitary flower bearing a single blossom rather than a branched cluster.',
        category: 'Inflorescence & Floral Structure',
        organ: 'flower'
      };
    }
    if (isFruit) {
      return {
        term: 'simple',
        definition: 'A fruit developed from a single ovary of an individual flower (such as a drupe, berry, or legume).',
        category: 'Fruit & Seed Morphology',
        organ: 'fruit'
      };
    }
    if (isLeaf) {
      return {
        term: 'simple',
        definition: 'A leaf consisting of a single unbroken blade not divided into separate leaflets.',
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
    if (isStem) {
      return {
        term: 'simple',
        definition: 'An unbranched stem or axis lacking lateral branch divisions.',
        category: 'Stem Morphology',
        organ: 'stem'
      };
    }
  }

  // --- COMPOUND ---
  if (baseTerm === 'compound') {
    if (isFloral || sub.includes('inflorescence')) {
      return {
        term: 'compound',
        definition: 'A branched inflorescence where the main flowering axis branches into secondary flower clusters (e.g. compound panicle or umbel).',
        category: 'Inflorescence & Flower Cluster',
        organ: 'flower'
      };
    }
    if (isGynoecium || isOvary) {
      return {
        term: 'compound',
        definition: 'A compound ovary formed by the fusion of two or more carpels (syncarpous).',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isFruit) {
      return {
        term: 'compound',
        definition: 'A fruit derived from multiple ovaries or multiple flowers (such as an aggregate or multiple fruit).',
        category: 'Fruit & Seed Morphology',
        organ: 'fruit'
      };
    }
    if (isLeaf) {
      return {
        term: 'compound',
        definition: 'A leaf divided into two or more distinct, separate leaflets attached to a common axis.',
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- SESSILE ---
  if (baseTerm === 'sessile' || baseTerm === 'subsessile') {
    const isSub = baseTerm === 'subsessile';
    const prefix = isSub ? 'Nearly stemless; ' : 'Stemless; ';
    if (isStigma) {
      return {
        term: baseTerm,
        definition: `${prefix}stigma seated directly on the ovary apex without an intervening style neck.`,
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isStamen) {
      return {
        term: baseTerm,
        definition: `${prefix}anther attached directly without a supporting filament stalk.`,
        category: 'Floral Structure & Androecium',
        organ: 'flower'
      };
    }
    if (isFloral) {
      return {
        term: baseTerm,
        definition: `${prefix}flower attached directly to the main inflorescence stem without a pedicel stalk.`,
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isFruit) {
      return {
        term: baseTerm,
        definition: `${prefix}fruit attached directly to the branch without an individual stalk.`,
        category: 'Fruit & Seed Morphology',
        organ: 'fruit'
      };
    }
    if (isLeaf) {
      return {
        term: baseTerm,
        definition: `${prefix}leaf blade attached directly to the stem without a petiole leaf stalk.`,
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- CAPITATE ---
  if (baseTerm === 'capitate') {
    if (isStigma) {
      return {
        term: 'capitate',
        definition: 'A stigma ending in an enlarged, rounded, knob-like or pinhead-shaped receptive surface.',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isStamen) {
      return {
        term: 'capitate',
        definition: 'Filament or stamen ending in an enlarged, rounded head-like tip.',
        category: 'Floral Structure & Androecium',
        organ: 'flower'
      };
    }
    if (isFloral) {
      return {
        term: 'capitate',
        definition: 'Flowers tightly clustered into a dense, compact, rounded spherical head.',
        category: 'Inflorescence & Flower Cluster',
        organ: 'flower'
      };
    }
  }

  // --- BIFID / FORKED ---
  if (baseTerm === 'bifid' || baseTerm === 'forked' || baseTerm === 'bi-fid') {
    if (isStigma) {
      return {
        term: baseTerm,
        definition: 'A stigma split or divided into two distinct receptive lobes or arms.',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isFloral) {
      return {
        term: baseTerm,
        definition: 'Petal or sepal divided or cleft into two lobes at the apex.',
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isLeaf) {
      return {
        term: baseTerm,
        definition: 'Leaf blade or apex divided into two distinct lobes by a central cleft.',
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- GLABROUS ---
  if (baseTerm === 'glabrous') {
    if (isGynoecium || isOvary || isStyle || isStigma) {
      return {
        term: 'glabrous',
        definition: 'Ovary, style, or stigma surface completely smooth and free from hairs or trichomes.',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isFloral) {
      return {
        term: 'glabrous',
        definition: 'Floral parts (calyx, corolla, or stamens) completely smooth and hairless.',
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isFruit) {
      return {
        term: 'glabrous',
        definition: 'Fruit skin and seed surface completely hairless and smooth.',
        category: 'Fruit & Seed Morphology',
        organ: 'fruit'
      };
    }
    if (isStem) {
      return {
        term: 'glabrous',
        definition: 'Stem, trunk, or branch surface completely smooth and free from hairs.',
        category: 'Stem & Surface Texture',
        organ: 'stem'
      };
    }
    if (isLeaf) {
      return {
        term: 'glabrous',
        definition: 'Leaf blade surface completely free from hairs, fuzz, or scales.',
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- PUBESCENT / VILLOUS / TOMENTOSE / PILOSE / HIRSUTE ---
  if (['pubescent', 'puberulous', 'villous', 'villose', 'tomentose', 'pilose', 'hirsute'].includes(baseTerm)) {
    if (isGynoecium || isOvary || isStyle) {
      return {
        term: baseTerm,
        definition: `Ovary or style covered with soft, fine downy hairs (${baseTerm}).`,
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isFloral) {
      return {
        term: baseTerm,
        definition: `Floral parts (calyx, petals, or pedicel) covered with soft, downy hairs (${baseTerm}).`,
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isFruit) {
      return {
        term: baseTerm,
        definition: `Fruit skin or seed surface covered with soft hairs (${baseTerm}).`,
        category: 'Fruit & Seed Morphology',
        organ: 'fruit'
      };
    }
    if (isStem) {
      return {
        term: baseTerm,
        definition: `Twigs or stem surface covered with soft downy hairs (${baseTerm}).`,
        category: 'Stem & Surface Texture',
        organ: 'stem'
      };
    }
    if (isLeaf) {
      return {
        term: baseTerm,
        definition: `Leaf blade surface covered with fine hairs (${baseTerm}).`,
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- ENTIRE ---
  if (baseTerm === 'entire') {
    if (isStigma) {
      return {
        term: 'entire',
        definition: 'A stigma with a smooth, continuous surface without notches, clefts, or lobes.',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isFloral) {
      return {
        term: 'entire',
        definition: 'Petal or sepal with an unbroken, smooth margin without teeth, fringing, or indentations.',
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isLeaf) {
      return {
        term: 'entire',
        definition: 'Smooth leaf margin with no teeth, serrations, notches, or lobes.',
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- LOBED ---
  if (baseTerm === 'lobed') {
    if (isStigma) {
      return {
        term: 'lobed',
        definition: 'A stigma divided into distinct receptive lobes or segments.',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (trait.includes('disk') || sub.includes('disk')) {
      return {
        term: 'lobed',
        definition: 'Nectary disk divided along its circumference into distinct rounded lobes.',
        category: 'Floral Structure & Nectary',
        organ: 'flower'
      };
    }
    if (isFloral) {
      return {
        term: 'lobed',
        definition: 'Calyx, corolla, or petal divided into distinct rounded lobes or segments.',
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isLeaf) {
      return {
        term: 'lobed',
        definition: 'Leaf blade divided into distinct segments or projections by rounded indentations.',
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- DECIDUOUS ---
  if (baseTerm === 'deciduous') {
    if (isFloral) {
      return {
        term: 'deciduous',
        definition: 'Floral parts (such as the calyx, petals, or stamens) shedding or falling away promptly after flowering or pollination.',
        category: 'Floral Structure & Longevity',
        organ: 'flower'
      };
    }
    if (isHabit || isLeaf) {
      return {
        term: 'deciduous',
        definition: 'Trees or shrubs shedding all their foliage seasonally or annually during the dry/winter season (not evergreen).',
        category: 'Plant Habit & Longevity',
        organ: 'habit'
      };
    }
  }

  // --- UNDULATE ---
  if (baseTerm === 'undulate') {
    if (isFloral) {
      return {
        term: 'undulate',
        definition: 'Floral petal or sepal margin with a gently wavy edge curving up and down.',
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isLeaf) {
      return {
        term: 'undulate',
        definition: 'Leaf blade margin with a wavy edge rising and falling in shallow ripples.',
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- SHAPES: OVATE, OBOVATE, OBLONG, ELLIPTIC, LANCEOLATE, PYRIFORM ---
  if (['ovate', 'obovate', 'oblong', 'elliptic', 'lanceolate', 'pyriform'].includes(baseTerm)) {
    if (isFruit) {
      return {
        term: baseTerm,
        definition: `${baseTerm.charAt(0).toUpperCase() + baseTerm.slice(1)} fruit, seed, or stone outline.`,
        category: 'Fruit & Seed Morphology',
        organ: 'fruit'
      };
    }
    if (isFloral) {
      return {
        term: baseTerm,
        definition: `${baseTerm.charAt(0).toUpperCase() + baseTerm.slice(1)} petal, sepal, anther, or floral bract outline.`,
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isLeaf) {
      return {
        term: baseTerm,
        definition: `${baseTerm.charAt(0).toUpperCase() + baseTerm.slice(1)} leaf blade outline.`,
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- APICES: ACUTE, ACUMINATE, OBTUSE, SUBACUTE, RETUSE, EMARGINATE ---
  if (['acute', 'acuminate', 'obtuse', 'subacute', 'retuse', 'emarginate', 'truncate'].includes(baseTerm)) {
    if (isFloral) {
      return {
        term: baseTerm,
        definition: `${baseTerm.charAt(0).toUpperCase() + baseTerm.slice(1)} apex or tip of a petal, sepal, or floral bract.`,
        category: 'Floral Structure & Flowers',
        organ: 'flower'
      };
    }
    if (isFruit) {
      return {
        term: baseTerm,
        definition: `${baseTerm.charAt(0).toUpperCase() + baseTerm.slice(1)} apex of a fruit or seed.`,
        category: 'Fruit & Seed Morphology',
        organ: 'fruit'
      };
    }
    if (isLeaf) {
      return {
        term: baseTerm,
        definition: `${baseTerm.charAt(0).toUpperCase() + baseTerm.slice(1)} apex or tip of a leaf blade.`,
        category: 'Leaf & Foliage Morphology',
        organ: 'leaf'
      };
    }
  }

  // --- SUBTERMINAL / SUB-TERMINAL ---
  if (baseTerm === 'subterminal' || baseTerm === 'sub-terminal') {
    if (isStyle || isGynoecium) {
      return {
        term: baseTerm,
        definition: 'Style arising slightly to one side of the true apex or top of the ovary.',
        category: 'Floral Structure & Gynoecium',
        organ: 'flower'
      };
    }
    if (isFloral || isStem) {
      return {
        term: baseTerm,
        definition: 'Arising or situated just below the terminal tip of a branch.',
        category: 'Inflorescence & Flower Cluster',
        organ: 'flower'
      };
    }
  }

  // --- POLYANDROUS ---
  if (baseTerm === 'polyandrous') {
    return {
      term: 'polyandrous',
      definition: 'Having stamens that are completely free, distinct, and not united with one another.',
      category: 'Floral Structure & Androecium',
      organ: 'flower'
    };
  }

  // --- MONOCARPELLARY ---
  if (baseTerm === 'monocarpellary') {
    return {
      term: 'monocarpellary',
      definition: 'Gynoecium consisting of only a single carpel forming a solitary ovary chamber.',
      category: 'Floral Structure & Gynoecium',
      organ: 'flower'
    };
  }

  // --- SYNCARPOUS ---
  if (baseTerm === 'syncarpous') {
    return {
      term: 'syncarpous',
      definition: 'A flower with two or more carpels fused together into a single compound ovary.',
      category: 'Floral Structure & Gynoecium',
      organ: 'flower'
    };
  }

  // --- SUBULATE ---
  if (baseTerm === 'subulate') {
    return {
      term: 'subulate',
      definition: 'Awl-shaped; slender and tapering gradually from a broad base to a sharp point (e.g. reduced sterile staminodes).',
      category: 'Floral Structure & Androecium',
      organ: 'flower'
    };
  }

  // --- ANATROPOUS ---
  if (baseTerm === 'anatropous') {
    return {
      term: 'anatropous',
      definition: 'An inverted ovule whose stalk is bent 180 degrees back so the opening (micropyle) points toward the stalk base.',
      category: 'Floral Structure & Gynoecium',
      organ: 'flower'
    };
  }

  // --- PENDULOUS ---
  if (baseTerm === 'pendulous') {
    return {
      term: 'pendulous',
      definition: 'Hanging or suspended downward from the upper apex or roof of the ovary chamber.',
      category: 'Floral Structure & Gynoecium',
      organ: 'flower'
    };
  }

  return null;
}

/**
 * Smart lookup function for botanical terms:
 * Automatically handles organ/trait context, plurals (e.g. 'cymes' -> 'cyme', 'sepals' -> 'sepal'),
 * suffixes ('ed', 'ing', 'ly'), and hyphenated compound terms.
 */
export function lookupBotanicalTerm(rawWord, organKey = '', traitName = '', subOrgan = '') {
  if (!rawWord || typeof rawWord !== 'string') return null;
  const clean = rawWord.toLowerCase().trim().replace(/[^a-z-]/g, '').replace(/^-+|-+$/g, '');
  if (!clean || clean.length < 3) return null;

  // Strict exclusion filter for everyday non-botanical English words
  const EXCLUDED_WORDS = new Set([
    'above', 'active', 'air', 'all', 'also', 'amber', 'anti', 'apricot', 'area', 'armed',
    'ashen', 'aspect', 'author', 'authority', 'available', 'azure', 'back', 'banded',
    'barren', 'barred', 'basic', 'beaded', 'beard', 'bearded', 'belt', 'beneath', 'binary',
    'bladder', 'blade', 'blind', 'bloom', 'blossom', 'blotch', 'bluish', 'blunt', 'bony',
    'bordered', 'boreal', 'borne', 'boss', 'brackish', 'branchlet', 'bristle', 'bristly',
    'buff', 'bundle', 'burr', 'bush', 'cane', 'canopy', 'cap', 'carmine', 'carpet',
    'cavity', 'cell', 'cereals', 'cerise', 'chaffy', 'channelled', 'character', 'chestnut',
    'class', 'classification', 'claw', 'clawed', 'clay', 'cleft', 'clone', 'cluster',
    'clumped', 'coat', 'coating', 'cob', 'code', 'coiled', 'collar', 'common', 'community',
    'compact', 'compacted', 'compatible', 'complete', 'complicate', 'component', 'cone',
    'congested', 'conical', 'conspicuous', 'constricted', 'contiguous', 'continuous',
    'contracted', 'contrary', 'copious', 'coppery', 'cork', 'corky', 'correct', 'cream',
    'creeper', 'creeping', 'crest', 'crested', 'crevices', 'crimson', 'crop', 'cross',
    'crossing', 'crowded', 'crystal', 'cuff', 'cultivar', 'cultivated', 'cup', 'curly',
    'cushion', 'cut', 'dark', 'degraded', 'dependent', 'deposits', 'depressed',
    'description', 'desert', 'development', 'diagonal', 'dispersal', 'disposition',
    'dissected', 'dissimilar', 'distant', 'distinct', 'distribution', 'divided', 'dominant',
    'dormant', 'down', 'downy', 'drooping', 'dropper', 'duct', 'dusky', 'dwarf', 'dye',
    'ecology', 'ecosystem', 'edged', 'elongate', 'elongated', 'elongating', 'emergent',
    'endangered', 'endemic', 'environment', 'escape', 'escaped', 'evolutionary', 'facial',
    'fall', 'fallow', 'false', 'felted', 'fern', 'fibre', 'filter', 'fissure', 'flaking',
    'flange', 'flesh', 'flexible', 'flora', 'floral', 'floret', 'flush', 'fluted',
    'foliage', 'forb', 'fork', 'forked', 'form', 'frequency', 'fringed', 'furrowed',
    'furry', 'fused', 'gall', 'gene', 'genera', 'generation', 'generic', 'gland',
    'gnarled', 'grain', 'granite', 'granular', 'granules', 'gregarious', 'grooved',
    'ground', 'growing', 'growth', 'gullet', 'gum', 'habitat', 'hair', 'hairy', 'hardy',
    'head', 'heartwood', 'heath', 'herb', 'herbaceous', 'herbarium', 'hexagonal', 'hip',
    'honey', 'hood', 'hooded', 'hook', 'horned', 'host', 'humus', 'husk', 'hybrid',
    'illegal', 'immersed', 'imperfect', 'impervious', 'incipient', 'inclining',
    'inconspicuous', 'indented', 'indicator', 'indigenous', 'indigo', 'inflated',
    'ingroup', 'insertion', 'intermediate', 'interrupted', 'interspersed', 'intricate',
    'introduced', 'invalid', 'invasive', 'inverted', 'iridescent', 'irregular', 'isolation',
    'joint', 'jointed', 'juvenile', 'keel', 'keeled', 'key', 'khaki', 'kingdom', 'label',
    'lateral', 'laterally', 'latex', 'lax', 'layer', 'layered', 'leaflet', 'least', 'lens',
    'lilac', 'limb', 'line', 'lip', 'lobe', 'lobule', 'loose', 'lumping', 'lustrous',
    'magenta', 'male', 'marine', 'maritime', 'maroon', 'mat', 'matt', 'matted',
    'maturation', 'mature', 'mauve', 'mealy', 'median', 'membrane', 'metabolism', 'minute',
    'modified', 'module', 'montane', 'mosaic', 'motile', 'mottled', 'mouth', 'mucilage',
    'multicellular', 'mutation', 'naked', 'nascent', 'native', 'natural', 'naturalised',
    'neck', 'nectar', 'nerve', 'nested', 'nodding', 'nodular', 'nodule', 'notched',
    'nucleotide', 'numerous', 'nut', 'olive', 'opaque', 'optimal', 'order', 'organ',
    'organelle', 'organism', 'orientation', 'orifice', 'ornamental', 'outcross', 'outgroup',
    'oval', 'pale', 'palm', 'papery', 'parallel', 'parasitic', 'patent', 'pathological',
    'peach', 'pearl', 'peel', 'peeling', 'peg', 'pendant', 'pendent', 'peripheral',
    'periphery', 'pit', 'pitted', 'plane', 'plantlet', 'pleated', 'point', 'polar',
    'pollen', 'pollination', 'pollinator', 'population', 'pore', 'porous', 'posterior',
    'prickle', 'primary', 'primrose', 'prior', 'priority', 'process', 'produced',
    'profuse', 'progeny', 'prominent', 'prone', 'propagation', 'prostrate', 'protruding',
    'proximal', 'pulp', 'pyramidal', 'race', 'radial', 'radiate', 'radiating', 'radiation',
    'rambling', 'range', 'rank', 'ray', 'receptive', 'refuge', 'regeneration', 'regular',
    'relic', 'relict', 'relief', 'reproduction', 'reproductive', 'resin', 'resinous',
    'retained', 'revision', 'ridged', 'rigid', 'rim', 'rind', 'riparian', 'ripe', 'robust',
    'rosette', 'rudimentary', 'runner', 'russet', 'sac', 'sage', 'saline', 'sapling',
    'savanna', 'scale', 'scar', 'scarlet', 'scented', 'scrambler', 'scrambling', 'scree',
    'secondary', 'secreting', 'secretion', 'section', 'seedling', 'segment', 'segregate',
    'segregating', 'selection', 'senescent', 'senile', 'sensitive', 'serial', 'series',
    'sexual', 'shade', 'shaggy', 'shale', 'sheath', 'sheathing', 'shield', 'shoot',
    'shrublet', 'silica', 'siliceous', 'sinker', 'sister', 'skeleton', 'skin', 'slash',
    'slender', 'softwood', 'somatic', 'species', 'specimen', 'spindle', 'spine', 'spiny',
    'split', 'splitting', 'spore', 'spur', 'stalk', 'stalked', 'sterile', 'stinging',
    'stock', 'stone', 'stool', 'storey', 'straggling', 'stratified', 'striation', 'stunted',
    'subspecies', 'substrate', 'succession', 'sucker', 'suckering', 'suspensor',
    'symbiotic', 'symmetric', 'symmetrical', 'syndrome', 'synonym', 'systematics', 'tailed',
    'tangential', 'tapering', 'taproot', 'tawny', 'taxon', 'taxonomist', 'taxonomy',
    'teeth', 'tendril', 'tenuous', 'terrestrial', 'tertiary', 'textured', 'thallus',
    'thorn', 'throat', 'tiller', 'timber', 'tissue', 'tooth', 'topology', 'tortuous',
    'trace', 'trailer', 'trailing', 'transect', 'transitional', 'translucent', 'transverse',
    'transversely', 'tribe', 'trigger', 'triplicate', 'truss', 'tube', 'tuber', 'tubular',
    'tufted', 'tundra', 'tunic', 'turgid', 'twig', 'twiner', 'twining', 'understorey',
    'uniform', 'unpublished', 'variable', 'variant', 'variation', 'variegated', 'variety',
    'varnished', 'vascular', 'vector', 'vegetative', 'vein', 'veinlet', 'velvety', 'vent',
    'ventral', 'vermilion', 'vernacular', 'versatile', 'vessels', 'vestigial', 'viable',
    'vigorous', 'vine', 'violet', 'volatile', 'voucher', 'vulnerable', 'wax', 'weed',
    'whippy', 'whorl', 'wild', 'wilt', 'wing', 'winged', 'winter', 'withered', 'withering',
    'woolly', 'zig-zag', 'zonation',
    'woody', 'aerial', 'erect', 'solid', 'evergreen', 'tree', 'trees',
    'shrub', 'shrubs', 'climber', 'climbers', 'leaf', 'leaves', 'flower',
    'flowers', 'fruit', 'fruits', 'seed', 'seeds', 'trunk', 'bark',
    'crooked', 'sticky', 'fertile', 'inserted', 'free', 'compressed',
    'fibrous', 'habit', 'discrete', 'solitary', 'concave', 'deflexed',
    'incomplete', 'odorous', 'phenology', 'etymology', 'synonyms',
    'genus', 'family', 'smooth', 'fissured', 'shining', 'brown',
    'yellow', 'white', 'purple', 'green', 'short', 'thick', 'long',
    'tall', 'small', 'large', 'hard', 'dense', 'crown', 'apex', 'base',
    'spread', 'spreading', 'branch', 'branches', 'young', 'part', 'parts',
    'across', 'inner', 'outer', 'face', 'side', 'fresh', 'spot', 'turns',
    'reduced', 'upon', 'between', 'during', 'rarely', 'often', 'swollen',
    'narrowed', 'rounded', 'deeply', 'fleshy', 'colour', 'color', 'size',
    'type', 'types', 'bearing', 'stipules-and-their-types', 'plant'
  ]);
  if (!CUSTOM_TERM_MAP.has(clean) && EXCLUDED_WORDS.has(clean)) return null;

  // Helper to build returned match
  const buildResult = (termKey) => {
    if (!termKey || (!CUSTOM_TERM_MAP.has(termKey) && EXCLUDED_WORDS.has(termKey))) return null;
    const kewEntry = getKewTermEntry(termKey);
    const kewImages = kewEntry?.images || [];

    // 0. Check admin-added custom terms first so updates take precedence everywhere
    if (kewEntry?.isCustom) {
      return {
        term: kewEntry.term,
        definition: kewEntry.definition,
        category: 'Custom Botanical Term',
        organ: getOrganForTerm(termKey, organKey, traitName, subOrgan),
        images: kewImages,
        kewId: kewEntry.id,
        isCustom: true
      };
    }

    // 1. Check contextual dictionary first
    const contextual = getContextualTermData(termKey, organKey, traitName, subOrgan);
    if (contextual) {
      return {
        ...contextual,
        images: kewImages,
        kewId: kewEntry?.id || null
      };
    }

    // 2. Check curated plain-English dictionary
    if (BOTANICAL_GLOSSARY[termKey]) {
      return {
        term: termKey,
        definition: BOTANICAL_GLOSSARY[termKey],
        category: getTermCategory(termKey, organKey, traitName, subOrgan),
        organ: getOrganForTerm(termKey, organKey, traitName, subOrgan),
        images: kewImages,
        kewId: kewEntry?.id || null
      };
    }

    // 3. Fallback to full Kew Plant Glossary (3,663 entries)
    if (kewEntry) {
      return {
        term: kewEntry.term,
        definition: kewEntry.definition,
        category: 'The Kew Plant Glossary',
        organ: getOrganForTerm(termKey, organKey, traitName, subOrgan),
        images: kewImages,
        kewId: kewEntry.id
      };
    }

    return null;
  };

  // 1. Direct exact match
  const directMatch = buildResult(clean);
  if (directMatch) return directMatch;

  // If word has hyphens (e.g. 'sub-terminal', 'ex-stipulate', 'oblong-lanceolate'), check unhyphenated form
  if (clean.includes('-')) {
    const unhyphenated = clean.replace(/-/g, '');
    const unhyphenMatch = buildResult(unhyphenated);
    if (unhyphenMatch) return unhyphenMatch;
  }

  // 2. Try removing trailing 's' or 'es' (plural)
  if (clean.endsWith('es')) {
    const match = buildResult(clean.slice(0, -2));
    if (match) return match;
  }
  if (clean.endsWith('s')) {
    const match = buildResult(clean.slice(0, -1));
    if (match) return match;
  }

  // 3. Try removing trailing 'ed' or 'ing' or 'ly'
  if (clean.endsWith('ed')) {
    const match2 = buildResult(clean.slice(0, -2));
    if (match2) return match2;
    const match1 = buildResult(clean.slice(0, -1)); // e.g. 'panicled' -> 'panicle'
    if (match1) return match1;
  }
  if (clean.endsWith('ing')) {
    const match = buildResult(clean.slice(0, -3));
    if (match) return match;
  }
  if (clean.endsWith('ly')) {
    const match = buildResult(clean.slice(0, -2));
    if (match) return match;
  }

  return null;
}

/**
 * Returns a human-friendly category label for a glossary term,
 * taking into account organ, trait, and subOrgan context.
 */
export function getTermCategory(term, organKey = '', traitName = '', subOrgan = '') {
  if (!term) return 'Botanical Taxonomy Term';
  const t = term.toLowerCase().trim();

  // Check contextual override first
  const contextual = getContextualTermData(t, organKey, traitName, subOrgan);
  if (contextual && contextual.category) {
    return contextual.category;
  }

  if (['calyx', 'corolla', 'androecium', 'gynoecium', 'perianth', 'tepal', 'sepal', 'petal', 'stamen', 'anther', 'filament', 'pistil', 'carpel', 'stigma', 'style', 'ovary', 'bract', 'bracteole', 'actinomorphic', 'zygomorphic', 'bisexual', 'hermaphrodite', 'unisexual', 'monoecious', 'dioecious', 'polygamous', 'gamopetalous', 'polypetalous', 'gamosepalous', 'polysepalous', 'campanulate', 'infundibuliform', 'hypocrateriform', 'rotate', 'papilionaceous', 'epipetalous', 'monodelphous', 'diadelphous', 'syngenesious', 'polyadelphous', 'capitate', 'accrescent', 'exserted', 'included', 'superior', 'inferior', 'monocarpellary', 'syncarpous', 'apocarpous', 'unilocular', 'multilocular', 'anatropous', 'bifid', 'punctiform', 'fusiform', 'coherent', 'disk', 'disc', 'polyandrous', 'subulate'].includes(t)) {
    return 'Floral Structure & Flowers';
  }
  if (['inflorescence', 'axillary', 'terminal', 'raceme', 'racemose', 'cyme', 'panicle', 'thyrse', 'umbel', 'corymb', 'spike', 'spicate', 'verticillate', 'verticillaster', 'cymose', 'pedunculate'].includes(t)) {
    return 'Inflorescence & Flower Cluster';
  }
  if (['phyllotaxy', 'cauline', 'ramal', 'alternate', 'opposite', 'decussate', 'whorled', 'simple', 'compound', 'imparipinnate', 'paripinnate', 'foliolate', 'petiole', 'petiolate', 'pedicel', 'peduncle', 'sessile', 'stipule', 'interpetiolar', 'anastomosing', 'elliptic', 'lanceolate', 'oblong-lanceolate', 'ovate-oblong', 'linear-lanceolate', 'ovate', 'obovate', 'oblanceolate', 'cordate', 'cuneate', 'acuminate', 'acute', 'obtuse', 'emarginate', 'apiculate', 'mucronulate', 'entire', 'serrate', 'dentate', 'crenate', 'reniform', 'pyriform', 'oblong', 'pinnate', 'palmate', 'retuse', 'truncate', 'ciliate', 'undulate'].includes(t)) {
    return 'Leaf & Foliage Morphology';
  }
  if (['glabrous', 'pubescent', 'puberulous', 'tomentose', 'villous', 'villose', 'pilose', 'hirsute', 'strigose', 'glandular', 'glaucous', 'coriaceous', 'subcoriaceous', 'scarious', 'plumose', 'muricated', 'verruculose', 'verrucose', 'pustular', 'scabrous', 'tuberculate', 'hoary'].includes(t)) {
    return 'Surface Texture & Hairiness';
  }
  if (['drupe', 'drupes', 'capsule', 'berry', 'follicle', 'pod', 'dehiscent', 'indehiscent', 'aril', 'endocarp', 'pericarp', 'succulent'].includes(t)) {
    return 'Fruit, Seed & Stone Morphology';
  }
  if (['lenticels', 'rhachis', 'rachis', 'fistular', 'quadrangular', 'terete', 'buttressed', 'flexuous'].includes(t)) {
    return 'Stem, Bark & Branch Morphology';
  }
  if (['suffruticose', 'caducous', 'deciduous', 'persistent', 'deliquescent'].includes(t)) {
    return 'Plant Architecture & Longevity';
  }
  return 'Botanical Taxonomy Term';
}

/**
 * Maps a botanical term to its primary organ type ('leaf', 'flower', 'stem', 'fruit', 'habit'),
 * taking into account organ, trait, and subOrgan context.
 */
export function getOrganForTerm(term, organKey = '', traitName = '', subOrgan = '') {
  if (!term) return organKey || 'leaf';
  const t = term.toLowerCase().trim();

  // Check contextual override first
  const contextual = getContextualTermData(t, organKey, traitName, subOrgan);
  if (contextual && contextual.organ) {
    return contextual.organ;
  }

  if (organKey) return organKey;

  // Leaf terms
  if ([
    'phyllotaxy', 'cauline', 'ramal', 'alternate', 'opposite', 'decussate', 'whorled',
    'simple', 'compound', 'imparipinnate', 'paripinnate', 'foliolate', 'petiole', 'petiolate',
    'sessile', 'stipule', 'stipules', 'exstipulate', 'estipulate', 'interpetiolar', 'anastomosing',
    'elliptic', 'lanceolate', 'oblong-lanceolate', 'ovate-oblong', 'linear-lanceolate',
    'ovate', 'obovate', 'oblanceolate', 'cordate', 'cuneate', 'acuminate', 'acute', 'obtuse',
    'emarginate', 'apiculate', 'mucronulate', 'entire', 'serrate', 'dentate', 'crenate',
    'reniform', 'pyriform', 'oblong', 'pinnate', 'palmate', 'retuse', 'truncate', 'ciliate', 'undulate'
  ].includes(t)) {
    return 'leaf';
  }

  // Flower & inflorescence terms
  if ([
    'calyx', 'corolla', 'androecium', 'gynoecium', 'perianth', 'tepal', 'sepal', 'sepals', 'petal', 'petals',
    'stamen', 'stamens', 'anther', 'filament', 'pistil', 'carpel', 'stigma', 'style', 'ovary',
    'bract', 'bracteole', 'actinomorphic', 'zygomorphic', 'bisexual', 'hermaphrodite',
    'unisexual', 'monoecious', 'dioecious', 'polygamous', 'gamopetalous', 'polypetalous',
    'gamosepalous', 'polysepalous', 'campanulate', 'infundibuliform', 'hypocrateriform',
    'rotate', 'papilionaceous', 'epipetalous', 'monodelphous', 'diadelphous', 'syngenesious',
    'polyadelphous', 'capitate', 'accrescent', 'inflorescence', 'axillary', 'terminal',
    'raceme', 'racemose', 'cyme', 'panicle', 'thyrse', 'umbel', 'corymb', 'spike',
    'spicate', 'verticillate', 'verticillaster', 'pedicel', 'peduncle', 'exserted', 'included',
    'superior', 'inferior', 'monocarpellary', 'syncarpous', 'apocarpous', 'unilocular',
    'multilocular', 'anatropous', 'bifid', 'punctiform', 'fusiform', 'coherent',
    'disk', 'disc', 'polyandrous', 'subulate'
  ].includes(t)) {
    return 'flower';
  }

  // Fruit terms
  if (['drupe', 'drupes', 'capsule', 'berry', 'follicle', 'pod', 'dehiscent', 'indehiscent', 'aril', 'endocarp', 'pericarp', 'succulent'].includes(t)) {
    return 'fruit';
  }

  // Stem terms
  if (['lenticels', 'rhachis', 'rachis', 'fistular', 'quadrangular', 'terete', 'buttressed', 'flexuous', 'deliquescent'].includes(t)) {
    return 'stem';
  }

  return 'leaf';
}

