import { cleanTaxonName, getAuthority } from '../utils/taxonomy.js';

export const botanicalFamiliesData = {
  solanaceae: {
    name: 'Solanaceae Juss.',
    cleanName: 'Solanaceae',
    authority: 'Juss.',
    commonName: 'Nightshade / Potato Family',
    typeGenus: 'Solanum L.',
    description:
      'Solanaceae, known as the Nightshade or Potato family, is a diverse angiosperm family comprising herbs, shrubs, lianas, and small trees. Vegetatively, plants possess alternate or sub-opposite, exstipulate leaves with bicollateral vascular bundles (phloem present on both outer and inner sides of the xylem). Inflorescences are cymose (terminal, axillary, or extra-axillary monochasial cymes). Flowers are characteristically bisexual, actinomorphic (rarely weakly zygomorphic as in Schizanthus), pentamerous, and hypogynous with a nectariferous disc at the base of the ovary. The calyx is persistent, 5-lobed, often synsepalous and accrescent (enlarging during fruit maturation). The corolla is sympetalous (gamopetalous) with 5 lobes, rotate, campanulate, or infundibuliform with plicate or valvate aestivation. The androecium contains 5 epipetalous stamens inserted on the corolla tube alternating with lobes, with dithecous anthers often connivent around the style and dehiscing via apical pores or longitudinal slits. The gynoecium is bicarpellary and syncarpous with a superior ovary placed obliquely at approximately 45 degrees to the median plane of the flower; it is typically bilocular with swollen axile placentae bearing numerous anatropous or amphitropous ovules. The fruit is typically a succulent many-seeded berry (as in Solanum, Physalis) or a septicidal or poricidal capsule (as in Datura, Brugmansia). The seeds are endospermic with a curved embryo. Chemically, the family is renowned for producing tropane alkaloids (scopolamine, atropine, hyoscyamine), steroidal alkaloids (solanine), and capsaicinoids.',
    diagnosticTraits: [
      'Bicollateral vascular bundles in stem',
      'Pentamerous actinomorphic flowers with persistent calyx',
      '5 epipetalous stamens with connivent anthers',
      'Obliquely oriented bicarpellary ovary with swollen axile placentae',
      'Fruit a berry or capsule with endospermic seeds'
    ]
  },

  lamiaceae: {
    name: 'Lamiaceae Martinov',
    cleanName: 'Lamiaceae',
    authority: 'Martinov',
    commonName: 'Mint / Deadnettle / Sage Family (Labiatae)',
    typeGenus: 'Lamium L.',
    description:
      'Lamiaceae (or Labiatae), universally recognized as the Mint or Deadnettle family, comprises aromatic herbs, woody shrubs, and trees (such as Vitex). Vegetatively, members are readily identified by quadrangular (4-angled) stems and opposite, decussate, simple or digitately compound leaves (as in Vitex negundo) adorned with epidermal glandular peltate hairs secreting volatile terpenoid essential oils. Inflorescences are characteristically verticillasters—condensed, false-whorled axillary dichasia clustered along terminal racemes or spikes. Flowers are bisexual, zygomorphic, and hypogynous. The calyx is synsepalous, persistent, 5-toothed, tubular or campanulate, and often distinctly bilabiate. The corolla is sympetalous and strongly bilabiate (two-lipped), exhibiting an upper lip (2 lobes) and a lower lip (3 lobes, with the median lobe serving as an insect landing platform). The androecium consists of 4 didynamous stamens (rarely reduced to 2 with 2 staminodes), epipetalous and inserted on the corolla tube. The gynoecium is bicarpellary and syncarpous with a superior ovary that is deeply four-lobed by early formation of a false septum; it contains 4 locules with 1 erect, anatropous ovule per locule. A single gynobasic style arises from the central base between the ovary lobes and terminates in a bifid stigma. The fruit is a schizocarp separating into four distinct one-seeded nutlets or, in woody genera like Vitex, a 4-celled drupe with a hard pyrene.',
    diagnosticTraits: [
      'Quadrangular (4-angled) stems with aromatic glandular hairs',
      'Opposite-decussate simple or digitately compound leaves',
      'Verticillaster inflorescences with bilabiate corolla',
      'Didynamous (4 stamens in 2 pairs) epipetalous androecium',
      'Deeply 4-lobed ovary with gynobasic style; 4 nutlets or drupaceous'
    ]
  },

  anacardiaceae: {
    name: 'Anacardiaceae R.Br.',
    cleanName: 'Anacardiaceae',
    authority: 'R.Br.',
    commonName: 'Cashew / Sumac / Mango Family',
    typeGenus: 'Anacardium L.',
    description:
      'Anacardiaceae, known as the Cashew, Mango, or Sumac family, consists largely of tropical and subtropical trees, shrubs, and woody climbers recognized for extensive resin ducts in the phloem that exude clear, resinous, or milky sap which frequently oxidizes and darkens to black upon air contact. Leaves are alternate, estipulate, simple (as in Mangifera indica) or pinnately compound, with prominent venation. Inflorescences are terminal or axillary panicles bearing numerous small, actinomorphic, unisexual or bisexual (polygamo-dioecious) flowers. The calyx has 3 to 5 imbricate or valvate sepals. The corolla features 3 to 5 distinct imbricate petals. A prominent, fleshy, nectariferous intrastaminal annular or cushion-shaped disc is situated between the petals and stamens. The androecium consists of 5 to 10 stamens in one or two whorls, frequently with only 1 or 2 functional fertile stamens while the remainder are reduced to sterile staminodes (characteristic of Mangifera and Anacardium). The gynoecium is typically superior, pseudomonomerous (3–5 carpellary with only 1 carpel fully developed and fertile), unilocular, containing a single ascending or pendulous anatropous ovule. The fruit is characteristically a resinous or fleshy drupe with a fibrous or stony endocarp (mango), or a reniform nut positioned on a swollen, juicy, edible hypocarp derived from the pedicel and floral receptacle (cashew apple).',
    diagnosticTraits: [
      'Trees or shrubs, rarely climbers.',
      'Alternate leaves, simple or pinnately compound.',
      'Stipules absent.',
      'Plant commonly produces resinous/gummy exudate.',
      'Flowers generally small, with 4–5 sepals and 4–5 petals.',
      'Disc usually conspicuous, surrounding the ovary/stamens.',
      'Fruit predominantly a drupe, generally one-seeded.'
    ],
    diagnosticFeaturesWithMedia: [
      {
        feature: 'Trees or shrubs, rarely climbers.',
        organ: 'Habit',
        species: 'Anacardium occidentale L.',
        imageUrl: '/plant_images/Anacardium occidentale/habit/Fig.10.jpg',
        fallbackUrl: 'https://pcigallccewnxwxuskbe.supabase.co/storage/v1/object/public/plant_images/Anacardium%20occidentale/habit/Fig.10.jpg',
        caption: 'Habit: Spreading woody tree / large shrub (Anacardium occidentale L.)'
      },
      {
        feature: 'Alternate leaves, simple or pinnately compound.',
        organ: 'Leaf',
        species: 'Anacardium occidentale L.',
        imageUrl: '/plant_images/Anacardium occidentale/leaf/Fig.9.jpg',
        fallbackUrl: 'https://pcigallccewnxwxuskbe.supabase.co/storage/v1/object/public/plant_images/Anacardium%20occidentale/leaf/Fig.9.jpg',
        caption: 'Alternate, simple, coriaceous leaves with prominent venation (Anacardium occidentale L.)'
      },
      {
        feature: 'Stipules absent.',
        organ: 'Leaf',
        species: 'Mangifera indica L.',
        imageUrl: '/plant_images/Mangifera indica/leaf/Fig.5.jpg',
        fallbackUrl: 'https://pcigallccewnxwxuskbe.supabase.co/storage/v1/object/public/plant_images/Mangifera%20indica/leaf/Fig.5.jpg',
        caption: 'Exstipulate leaf petiole attachment showing complete absence of stipules (Mangifera indica L.)'
      },
      {
        feature: 'Plant commonly produces resinous/gummy exudate.',
        organ: 'Stem',
        species: 'Anacardium occidentale L.',
        imageUrl: '/plant_images/Anacardium occidentale/stem/Fig.1.jpg',
        fallbackUrl: 'https://pcigallccewnxwxuskbe.supabase.co/storage/v1/object/public/plant_images/Anacardium%20occidentale/stem/Fig.1.jpg',
        caption: 'Resinous bark with characteristic secretory channels exuding gummy exudate (Anacardium occidentale L.)'
      },
      {
        feature: 'Flowers generally small, with 4–5 sepals and 4–5 petals.',
        organ: 'Flower',
        species: 'Mangifera indica L.',
        imageUrl: '/plant_images/Mangifera indica/flower/Fig.23.jpg',
        fallbackUrl: 'https://pcigallccewnxwxuskbe.supabase.co/storage/v1/object/public/plant_images/Mangifera%20indica/flower/Fig.23.jpg',
        caption: 'Small pentamerous flower with 4–5 sepals and 4–5 petals (Mangifera indica L.)'
      },
      {
        feature: 'Disc usually conspicuous, surrounding the ovary/stamens.',
        organ: 'Flower',
        species: 'Mangifera indica L.',
        imageUrl: '/plant_images/Mangifera indica/flower/Fig.33.jpg',
        fallbackUrl: 'https://pcigallccewnxwxuskbe.supabase.co/storage/v1/object/public/plant_images/Mangifera%20indica/flower/Fig.33.jpg',
        caption: 'Conspicuous fleshy 5-lobed annular disc surrounding the ovary and stamens (Mangifera indica L.)'
      },
      {
        feature: 'Fruit predominantly a drupe, generally one-seeded.',
        organ: 'Fruit',
        species: 'Mangifera indica L.',
        imageUrl: '/plant_images/Mangifera indica/fruit/Fig.36.jpg',
        fallbackUrl: 'https://pcigallccewnxwxuskbe.supabase.co/storage/v1/object/public/plant_images/Mangifera%20indica/fruit/Fig.36.jpg',
        caption: 'Fleshy drupe with woody endocarp enclosing a single seed (Mangifera indica L.)'
      }
    ]
  },

  apocynaceae: {
    name: 'Apocynaceae Juss.',
    cleanName: 'Apocynaceae',
    authority: 'Juss.',
    commonName: 'Dogbane / Oleander / Milkweed Family',
    typeGenus: 'Apocynum L.',
    description:
      'Apocynaceae, the Dogbane family (now circumscribing Asclepiadaceae), comprises trees (such as Alstonia scholaris), shrubs, woody lianas, and succulent herbs characterized by copious white milky or watery latex containing bioactive cardiac glycosides, indole alkaloids, and resins. Leaves are simple, entire, opposite or whorled (e.g. whorls of 4–7 in Alstonia), with interpetiolar glands (colleters) and pinnate secondary venation often connected by an intramarginal nerve. Inflorescences are terminal or axillary cymes, corymbs, or panicles. Flowers are bisexual, actinomorphic, 5-merous, and hypogynous. The calyx is 5-lobed, deeply parted, with glandular colleters inside the base. The corolla is sympetalous, hypocrateriform (salverform), rotate, or infundibuliform, with 5 contorted (twisted or convolute in bud) lobes. The androecium consists of 5 epipetalous stamens inserted on the corolla tube; anthers are sagittate and closely connivent or adhering to the specialized stylar head. The gynoecium is unique: bicarpellary and apocarpous (the two ovaries are distinct and free at the base) but fused at the apex into a single, dilated, thickened stylar head (clavuncle) that performs both pollen reception and deposition functions. The fruit typically matures into two elongated, dehiscent, slender cylindrical follicular mericarps (paired follicles), shedding numerous flat seeds crowned by a prominent apical tuft of silky hairs (coma) that aids in wind anemochory.',
    diagnosticTraits: [
      'Copious milky latex in vegetative organs',
      'Opposite or whorled leaves with colleter glands',
      '5-lobed sympetalous corolla with twisted (contorted) aestivation',
      'Bicarpellary ovary free below, united at thickened clavuncle/style head',
      'Fruit a pair of elongated follicular mericarps with comose seeds'
    ]
  },

  convolvulaceae: {
    name: 'Convolvulaceae Juss.',
    cleanName: 'Convolvulaceae',
    authority: 'Juss.',
    commonName: 'Morning Glory / Bindweed Family',
    typeGenus: 'Convolvulus L.',
    description:
      'Convolvulaceae, known as the Morning Glory or Bindweed family, consists primarily of twining and climbing herbaceous vines, trailing perennials (like Ipomoea cairica and Ipomoea muricata), and occasionally erect shrubs or small trees. The plants contain internal bicollateral vascular bundles in their stems and frequently exude milky or clear mucilaginous latex. Leaves are alternate, simple, entire, or palmately/pedately divided or lobed, and consistently exstipulate. Inflorescences are axillary, solitary, or in dichasial cymes. Flowers are bisexual, actinomorphic, 5-merous, and ephemeral, typically opening at sunrise and wilting by afternoon. The calyx has 5 persistent, distinct sepals that are strongly imbricate or quincuncial, often unequal with the outer two sepals broader. The corolla is sympetalous, prominently funnelform, tubular, or campanulate, with a limb that is 5-lobed or entire, exhibiting 5 distinct midpetaline bands and induplicate-contorted (folded and twisted) aestivation in bud. The 5 epipetalous stamens are inserted near the base of the corolla tube, alternating with the corolla lobes, often unequal in filament length, with introrse longitudinal anther dehiscence. A prominent ring-like or cup-shaped hypogynous nectariferous disc surrounds the superior bicarpellary syncarpous ovary. The ovary is 2-locular (sometimes falsely 4-locular) with 2 basal, erect anatropous ovules per carpel. The fruit is typically a globose or ovoid 4-valved loculicidal capsule containing up to 4 seeds with folded, crinkled cotyledons.',
    diagnosticTraits: [
      'Twining, climbing, or trailing habit with bicollateral bundles',
      'Alternate, exstipulate, simple or palmately divided leaves',
      'Funnelform corolla with pleated midpetaline bands & plicate aestivation',
      '5 persistent imbricate sepals and 5 epipetalous stamens',
      'Superior bicarpellary ovary; fruit a 4-valved loculicidal capsule'
    ]
  },

  fabaceae: {
    name: 'Fabaceae Lindl.',
    cleanName: 'Fabaceae',
    authority: 'Lindl.',
    commonName: 'Legume / Pea / Bean Family (Leguminosae)',
    typeGenus: 'Faba Mill. (Vicia L.)',
    description:
      'Fabaceae (or Leguminosae), the Legume, Pea, or Bean family, is the third-largest angiosperm family on Earth, encompassing herbs, shrubs, lianas, and majestic trees (such as Cassia fistula). Members universally feature root nodulation containing symbiotic diazotrophic Rhizobium bacteria capable of fixing atmospheric nitrogen into plant-assimilable ammonia. Leaves are usually alternate, stipulate (stipules sometimes modified into spines), and compound—pinnate, bipinnate, or trifoliolate—with swollen pulvini at the petiole and petiolule bases facilitating seismonastic and nyctinastic leaf movements. Inflorescences are indeterminate racemes, spikes, heads, or panicles. Flowers are bisexual, pentamerous, and either actinomorphic or strongly zygomorphic and papilionaceous (featuring a dorsal standard/banner, 2 lateral wings, and 2 fused ventral keel petals enclosing reproductive organs). The calyx has 5 connate sepals. The androecium consists of 10 stamens, which may be free, monadelphous, or diadelphous (commonly in a 9+1 configuration). The gynoecium is characteristically monocarpellary (single carpel), with a superior unilocular ovary possessing marginal placentation and bearing one or multiple ovules along the adaxial ventral suture. The fruit is universally the diagnostic legume (pod), dehiscing along both dorsal and ventral sutures, or indehiscent, lomentaceous (breaking transversely into 1-seeded reticulate joints as in Uraria), or cylindrical and septate with pulp (as in Cassia fistula).',
    diagnosticTraits: [
      'Root nodulation with nitrogen-fixing bacterial symbiosis',
      'Alternate compound leaves with stipules and motile pulvini',
      'Pentamerous flowers (often caesalpinioid or papilionaceous)',
      'Monocarpellary superior ovary with marginal placentation',
      'Fruit a diagnostic 2-valved legume or segmented lomentum'
    ]
  },

  rubiaceae: {
    name: 'Rubiaceae Juss.',
    cleanName: 'Rubiaceae',
    authority: 'Juss.',
    commonName: 'Madder / Coffee / Bedstraw Family',
    typeGenus: 'Rubia L.',
    description:
      'Rubiaceae, known as the Madder, Coffee, or Bedstraw family, is the fourth-largest family of angiosperms, comprising tropical and temperate trees, woody shrubs, lianas (such as Paederia foetida), and herbs. Members are immediately recognizable by opposite and decussate (or whorled), simple, entire leaves accompanied by diagnostic interpetiolar or intrapetiolar stipules (often bearing resin-secreting colleters) connecting the leaf pairs across the stem node. Inflorescences are cymose, paniculate, or capitate. Flowers are actinomorphic (rarely weakly zygomorphic), bisexual, 4- or 5-merous, with an epigynous perianth. The calyx tube is adnate to the inferior ovary with 4 to 5 small persistent lobes. The corolla is sympetalous, rotate, salverform, campanulate, or infundibuliform with 4–5 valvate, contorted, or imbricate lobes. The androecium consists of 4 or 5 epipetalous stamens inserted in the corolla throat alternating with corolla lobes, with dithecous anthers dehiscing longitudinally. A conspicuous annular or cushion-shaped epigynous nectar disc crowns the inferior ovary. The gynoecium is bicarpellary and syncarpous with an inferior ovary, typically 2-locular with axile placentation carrying 1 to numerous ovules per locule; the style is terminal with a capitate or 2-lobed stigma. The fruit is highly morphologically diverse, manifesting as a fleshy berry, a drupe with pyrenes (as in Catunaregam spinosa), a loculicidal or septicidal capsule, or a schizocarp separating into mericarps.',
    diagnosticTraits: [
      'Opposite decussate leaves with prominent interpetiolar stipules',
      'Epigynous actinomorphic flowers with inferior ovary',
      'Sympetalous 4-5 lobed corolla with epipetalous stamens',
      'Conspicuous epigynous nectar disc above the ovary',
      'Fruit a berry, drupe, capsule, or schizocarp'
    ]
  }
};

/**
 * Retrieve curated family information by name, falling back to a clean procedural record
 * if an uncataloged family is provided.
 */
export function getFamilyInfo(rawFamilyName, plants = []) {
  if (!rawFamilyName) return null;

  const decoded = decodeURIComponent(rawFamilyName).trim();
  const clean = cleanTaxonName(decoded);
  const key = clean.toLowerCase();

  const curated = botanicalFamiliesData[key];
  const authority = getAuthority(decoded) || curated?.authority || '';

  // Calculate stats from plants if available
  const matchingPlants = plants.filter(p => {
    const fam = p.classification?.family || '';
    return cleanTaxonName(fam).toLowerCase() === key || fam.toLowerCase().includes(key);
  });

  const uniqueGenera = new Set();
  matchingPlants.forEach(p => {
    const g = cleanTaxonName(p.classification?.genus || '');
    if (g) uniqueGenera.add(g);
  });

  if (curated) {
    return {
      ...curated,
      authority: authority || curated.authority,
      speciesCount: matchingPlants.length,
      generaCount: uniqueGenera.size,
      generaList: Array.from(uniqueGenera)
    };
  }

  // Fallback for custom or uncataloged family
  return {
    name: decoded,
    cleanName: clean,
    authority: authority,
    commonName: `${clean} Family`,
    typeGenus: `${clean} L.`,
    description: `Taxonomic botanical family ${clean} ${authority ? `(${authority})` : ''} comprising cataloged species and diverse flora documented in this herbarium collection. Characteristics include specialized vegetative adaptations and floral morphology adapted for regional ecosystems.`,
    diagnosticTraits: [
      `Botanical family classification: ${clean}`,
      authority ? `Authority citation: ${authority}` : 'Angiosperm taxonomic ranking',
      `${matchingPlants.length} cataloged species in specimen database`
    ],
    speciesCount: matchingPlants.length,
    generaCount: uniqueGenera.size,
    generaList: Array.from(uniqueGenera)
  };
}
