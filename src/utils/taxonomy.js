/**
 * Taxonomy helper utilities for parsing, grouping, and building hierarchical trees
 * (Family -> Genus -> Species) from botanical dataset.
 */

export function cleanTaxonName(name) {
  if (!name || typeof name !== 'string') return '';
  const trimmed = name.trim();
  // Extracts the primary botanical rank epithet, dropping authority names like "R.Br.", "Juss.", "L."
  const parts = trimmed.split(/\s+/);
  return parts[0] || '';
}

export function getAuthority(name) {
  if (!name || typeof name !== 'string') return '';
  const trimmed = name.trim();
  const parts = trimmed.split(/\s+/);
  return parts.slice(1).join(' ');
}

const OPENABLE_PLANT_SLUGS = new Set(['mangifera-indica', 'anacardium-occidentale']);
const OPENABLE_COMMON_NAMES = new Set(['amba', 'kaju']);

/**
 * Only Amba (Mangifera indica) and Kaju (Anacardium occidentale) open on click.
 */
export function isPlantOpenable(plant) {
  if (!plant || typeof plant !== 'object') return false;
  const slug = String(plant.slug || '').trim().toLowerCase();
  const id = String(plant.id || '').trim().toLowerCase();
  const commonName = String(plant.commonName || '').trim().toLowerCase();

  return (
    OPENABLE_PLANT_SLUGS.has(slug) ||
    OPENABLE_PLANT_SLUGS.has(id) ||
    OPENABLE_COMMON_NAMES.has(commonName)
  );
}

export function buildTaxonomyTree(plants = []) {
  if (!Array.isArray(plants) || plants.length === 0) return [];

  const familyMap = new Map();

  plants.forEach(plant => {
    const rawFamily = plant.classification?.family || 'Unclassified';
    const cleanFam = cleanTaxonName(rawFamily);
    const rawGenus = plant.classification?.genus || 'Unclassified';
    const cleanGen = cleanTaxonName(rawGenus);

    if (!familyMap.has(cleanFam)) {
      familyMap.set(cleanFam, {
        familyName: cleanFam,
        fullFamily: rawFamily,
        authority: getAuthority(rawFamily),
        generaMap: new Map(),
        speciesCount: 0
      });
    }

    const familyObj = familyMap.get(cleanFam);
    familyObj.speciesCount += 1;

    if (!familyObj.generaMap.has(cleanGen)) {
      familyObj.generaMap.set(cleanGen, {
        genusName: cleanGen,
        fullGenus: rawGenus,
        authority: getAuthority(rawGenus),
        species: []
      });
    }

    const genusObj = familyObj.generaMap.get(cleanGen);
    // Avoid duplicate species in same genus
    if (!genusObj.species.some(s => s.id === plant.id || s.slug === plant.slug)) {
      genusObj.species.push(plant);
    }
  });

  const sortedFamilies = Array.from(familyMap.values()).map(fam => {
    const genera = Array.from(fam.generaMap.values())
      .map(gen => ({
        ...gen,
        species: [...gen.species].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      }))
      .sort((a, b) => a.genusName.localeCompare(b.genusName));

    return {
      familyName: fam.familyName,
      fullFamily: fam.fullFamily,
      authority: fam.authority,
      speciesCount: fam.speciesCount,
      genera
    };
  }).sort((a, b) => a.familyName.localeCompare(b.familyName));

  return sortedFamilies;
}
