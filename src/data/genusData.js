import { cleanTaxonName, getAuthority } from '../utils/taxonomy.js';

export const botanicalGeneraData = {
  brugmansia: {
    name: 'Brugmansia Pers.',
    cleanName: 'Brugmansia',
    authority: 'Pers.',
    commonName: "Angel's Trumpet",
    family: 'Solanaceae Juss.',
    cleanFamily: 'Solanaceae',
    description:
      "Brugmansia, commonly known as Angel's Trumpet, is a genus of woody flowering shrubs and small sub-arborescent trees in the nightshade family (Solanaceae). Plants reach 3 to 11 meters in height with alternately arranged, large, ovate or elliptic leaves often possessing coarsely toothed or repand margins and pubescent surfaces. The genus is universally renowned for its enormous, pendulous (hanging downward), trumpet- or funnel-shaped flowers that emit a powerful sweet fragrance in the evening to attract sphingid hawkmoth pollinators. The calyx is tubular, spathaceous, or 2–5 lobed, often persisting around the base of the fruit. The sympetalous corolla is large (14–50 cm long), 5-lobed, with recurved or flared apical teeth (acuminate lobes) ranging in color from white and yellow to pink and peach. The androecium consists of 5 epipetalous stamens with distinct filaments and linear anthers dehiscing by longitudinal slits. The ovary is superior, bicarpellary, bilocular, giving rise to an elongated, smooth or furrowed, unarmed, indehiscent berry containing numerous large, corky seeds. Phytochemically, Brugmansia synthesizes exceptionally high concentrations of tropane alkaloids—predominantly scopolamine (hyoscine), atropine, and nor-hyoscine—imparting potent anticholinergic pharmacological properties.",
    diagnosticTraits: [
      'Woody arborescent habit with huge pendulous trumpet-shaped flowers',
      'Large tubular calyx and flared 5-lobed corolla with recurved points',
      'Smooth, unarmed, indehiscent berry fruit with corky seeds',
      'Rich in anticholinergic tropane alkaloids (scopolamine and atropine)'
    ]
  },

  vitex: {
    name: 'Vitex L.',
    cleanName: 'Vitex',
    authority: 'L.',
    commonName: 'Chaste Tree / Nirgundi (निर्गुण्डी)',
    family: 'Lamiaceae Martinov',
    cleanFamily: 'Lamiaceae',
    description:
      'Vitex is a genus of approximately 250 species of woody trees and aromatic shrubs belonging to the family Lamiaceae (formerly placed in Verbenaceae). The plants feature quadrangular young branchlets, tomentose bark, and characteristic opposite, palmately (digitately) 3- to 7-foliolate compound leaves (rarely 1-foliolate) with lanceolate, acute leaflets that emit a pungent aromatic herbal fragrance upon crushing due to glandular trichomes rich in caryophyllene, sabinene, and monoterpenes. Inflorescences are terminal or axillary, pedunculate, paniculate cymes bearing numerous small, zygomorphic flowers. The calyx is campanulate, persistent, 5-toothed, and slightly accrescent in fruit. The corolla is sympetalous, tubular, and distinctly bilabiate; the upper lip is 2-lobed, while the lower lip is 3-lobed with the central lobe notably enlarged, serving as a landing petal, typically colored bluish-purple, lilac, or white. The androecium consists of 4 didynamous stamens inserted on the corolla tube and often exserted. The gynoecium has a superior, syncarpous, 2-to-4-locular ovary topped by a filiform style with a bifid stigma. The fruit is a small, globose or obovoid, 4-celled succulent drupe with a stony pyrene, closely subtended by the cupular persistent calyx. Species like Vitex negundo and Vitex leucoxylon have deep roots in traditional Ayurvedic and ethnobotanical medicine for anti-inflammatory, analgesic, and antimicrobial applications.',
    diagnosticTraits: [
      'Woody trees or shrubs with opposite, palmately compound leaves',
      'Terminal paniculate cymes with bluish-purple bilabiate flowers',
      'Didynamous exserted stamens and tubular persistent calyx',
      'Small succulent 4-celled drupaceous fruit with stony endocarp'
    ]
  },

  anacardium: {
    name: 'Anacardium L.',
    cleanName: 'Anacardium',
    authority: 'L.',
    commonName: 'Cashew / Kaju (काजू)',
    family: 'Anacardiaceae R.Br.',
    cleanFamily: 'Anacardiaceae',
    description:
      "Anacardium is a genus of tropical flowering trees and shrubs in the cashew family (Anacardiaceae), native to tropical South and Central America and widely cultivated throughout tropical India, Africa, and Southeast Asia. The trees possess broad, spreading crowns, tortuous trunks, and extensive resin ducts within the bark and phloem containing caustic, phenolic-rich resin (anacardic acid and cardol) that darkens when oxidized. Leaves are alternate, simple, coriaceous (leathery), obovate or broadly elliptic, with entire margins, obtuse or emarginate apices, and prominent pinnate venation. Inflorescences are large, terminal, branched thyrses or panicles bearing small, fragrant, polygamo-dioecious flowers. The calyx has 5 lanceolate, imbricate sepals; the corolla comprises 5 linear-lanceolate, reflexed petals, initially pale yellow-green with reddish longitudinal stripes. The androecium is characterized by 7 to 10 stamens, typically with 1 conspicuously larger and fertile stamen while the remaining are much smaller or sterile staminodes. The gynoecium is monocarpellary with a superior, oblique unilocular ovary. The diagnostic fruit is a reniform (kidney-shaped) dry drupe or achene with a hard, resinous mesocarp containing caustic balsam surrounding a single edible seed (the cashew nut), perched atop an enlarged, succulent, pyriform hypocarp derived from the swollen receptacle and pedicel ('cashew apple').",
    diagnosticTraits: [
      'Spreading tropical tree with caustic resin ducts in bark',
      'Alternate, simple, coriaceous, obovate leaves',
      'Polygamous pentamerous flowers with 1 large dominant fertile stamen',
      'Reniform drupaceous nut perched on an enlarged, fleshy hypocarp'
    ]
  },

  mangifera: {
    name: 'Mangifera L.',
    cleanName: 'Mangifera',
    authority: 'L.',
    commonName: 'Mango / Amra (आम्र)',
    family: 'Anacardiaceae R.Br.',
    cleanFamily: 'Anacardiaceae',
    description:
      'Mangifera is a genus of approximately 69 species of tropical, large, evergreen forest and orchard trees in the family Anacardiaceae, indigenous to tropical Asia and epitomized by Mangifera indica, the commercial mango. Trees grow up to 30 meters or more with dense, rounded domes and rough, dark brown resinous bark. The leaves are spirally arranged, simple, chartaceous to coriaceous, narrowly elliptic to lanceolate or oblong, with entire, undulate margins and acute to acuminate apices; new foliage emerges in striking flushes of reddish-purple before turning glossy dark green. Inflorescences are immense, terminal, pyramid-shaped panicles densely crowded with hundreds of tiny, yellowish to pinkish, polygamous flowers. Flowers possess 4 to 5 ovate, imbricate sepals and 4 to 5 oblong-lanceolate petals, each petal marked on the inner face with 3 to 5 prominent, yellowish, gland-like ridges. A fleshy, 5-lobed annular nectariferous disc surrounds the ovary. The androecium contains 5 stamens inserted on the disc margins, with usually only 1 (rarely 2) fully fertile stamen while the rest remain minute staminodes. The gynoecium consists of a superior, unilocular, sessile ovary with a single lateral style and simple stigma. The fruit is the well-known succulent drupe, variable in size, shape (ovoid, reniform, or globose), and coloration, with a smooth exocarp, juicy fibrous or non-fibrous mesocarp, and a compressed, hard, fibrous, woody endocarp (stone) enclosing a single non-endospermic seed.',
    diagnosticTraits: [
      'Evergreen tree with reddish-copper young flush foliage',
      'Terminal pyramidal panicles with hundreds of tiny polygamous flowers',
      '1 single dominant fertile stamen with 4 sterile staminodes',
      'Large fleshy drupe with thick exocarp, juicy mesocarp, and fibrous stone'
    ]
  },

  alstonia: {
    name: 'Alstonia R.Br.',
    cleanName: 'Alstonia',
    authority: 'R.Br.',
    commonName: "Devil's Tree / Dita Bark / Saptaparni (सप्तपर्णी)",
    family: 'Apocynaceae Juss.',
    cleanFamily: 'Apocynaceae',
    description:
      "Alstonia is a widespread genus of about 40 to 60 species of tropical trees and shrubs in the dogbane family (Apocynaceae), native to tropical Africa, Asia, Australia, and the Pacific. The plants are characterized by tall, straight, often buttressed trunks with pagoda-like whorled (verticillate) branching tiers and bitter, thick, corky bark that produces copious, milky white latex containing bioactive indole alkaloids (echitamine, ditamine, alstonine). The leaves are simple, entire, coriaceous, and characteristically arranged in distinct whorls (typically 4 to 8 leaves per node, hence the Sanskrit name Saptaparni for 'seven-leaved'), with narrowly elliptic, oblong, or obovate blades featuring numerous parallel, fine secondary veins meeting at a distinct intramarginal border. Inflorescences are dense, terminal or subterminal, umbelliform cymes bearing strongly fragrant, creamy white or greenish-yellow flowers. The calyx is small, 5-lobed, and persistent; the corolla is salverform (hypocrateriform) or tubular, 5-lobed, with lobes overlapping to the left or right in bud. The 5 stamens are epipetalous and inserted in the middle of the corolla tube, with distinct anthers not adhering to the style. The gynoecium is bicarpellary and apocarpous, with two distinct ovaries connected only by a single style terminated by an ovoid stylar head. The diagnostic fruit consists of a pair of slender, pendulous, elongated, cylindrical follicular mericarps (often 20–50 cm long) that split longitudinally to release numerous oblong, flattened seeds crowned with a prominent tuft of long, silky hairs (coma) at both ends.",
    diagnosticTraits: [
      'Tall tiered tree with copious milky latex and bitter bark',
      'Leaves arranged in prominent whorls (4–8 at each node)',
      'Salverform, fragrant flowers in terminal umbelliform cymes',
      'Long, paired, slender pendulous follicles with comose, tufted seeds'
    ]
  },

  ipomoea: {
    name: 'Ipomoea L.',
    cleanName: 'Ipomoea',
    authority: 'L.',
    commonName: 'Morning Glory / Sweet Potato Genus',
    family: 'Convolvulaceae Juss.',
    cleanFamily: 'Convolvulaceae',
    description:
      'Ipomoea is the largest genus in the family Convolvulaceae, embracing over 600 species of herbaceous or woody twining climbers, trailing perennial vines, and rarely erect shrubs or trees, widely distributed throughout tropical, subtropical, and warm-temperate regions globally. The stems are typically flexible, dextrorse or sinistrorse twiners, sometimes rooting at nodes, frequently containing milky sap or clear mucilage and internal bicollateral vascular bundles. Leaves are alternate, estipulate, highly polymorphic—ranging from simple and cordate to hastate, palmately 5-to-7-lobed (as in Ipomoea cairica), or pinnatifid. The inflorescences are axillary, solitary, or arranged in dichasial or monochasial cymes. Flowers are actinomorphic, bisexual, pentamerous, and characteristically ephemeral, often opening with morning sunlight and closing by mid-day. The calyx consists of 5 distinct, persistent, strongly imbricate sepals that may be equal or unequal, smooth, or muricate/warty (as in Ipomoea muricata). The sympetalous corolla is prominently funnelform (infundibuliform), campanulate, or salverform, with an entire or 5-angled limb marked by 5 distinct midpetaline bands, exhibiting contorted-plicate aestivation in bud. The androecium consists of 5 epipetalous stamens inserted near the base of the corolla tube, often of unequal lengths with spinulose, globose pollen grains. A conspicuous annular nectariferous disc encircles the superior bicarpellary syncarpous ovary. The fruit is a subglobose, 4-valved, 2-to-4-locular capsule containing up to 4 large, glabrous or pubescent seeds with folded, crinkled cotyledons.',
    diagnosticTraits: [
      'Twining or trailing habit with alternate, polymorphic leaves',
      'Showy funnelform sympetalous corolla with plicate midpetaline bands',
      '5 persistent imbricate sepals, sometimes with dorsal tubercles or spurs',
      'Subglobose 4-valved loculicidal capsule with hairy or smooth seeds'
    ]
  },

  cassia: {
    name: 'Cassia L.',
    cleanName: 'Cassia',
    authority: 'L.',
    commonName: 'Golden Shower Tree / Aragvadha (आरग्वध)',
    family: 'Fabaceae Lindl.',
    cleanFamily: 'Fabaceae',
    description:
      'Cassia is a renowned genus of tropical and subtropical woody trees and large shrubs in the legume family (Fabaceae, subfamily Caesalpinioideae), typified by the magnificent golden shower tree, Cassia fistula. Trees grow up to 10 to 20 meters tall with slender spreading branches, pale greenish-gray smooth young bark that becomes rough and dark brown with age, and deciduous foliage. The leaves are alternate, even-pinnately (paripinnate) compound, 15 to 40 cm long, bearing 3 to 8 pairs of large, ovate, acute to acuminate leaflets with entire margins and swollen petiolules with basal pulvini. During the hot season, plants produce spectacular, pendulous, terminal and axillary racemes up to 30 to 60 cm in length, densely draped in bright golden-yellow, mildly fragrant flowers. The calyx consists of 5 oblong, obtuse, greenish sepals that are strongly reflexed in anthesis. The corolla features 5 subequal, obovate, spreading, clawed petals with prominent veins. The androecium is trimorphic and contains 10 stamens in an unequal arrangement: 3 lower long stamens with strongly curved filaments and large, ovate anthers dehiscing by basal pores; 4 medium stamens with straight filaments and smaller fertile anthers; and 3 upper reduced, sterile, indehiscent staminodes. The gynoecium comprises a single superior, elongate, curved, monocarpellary ovary with a short style and terminal stigma. The fruit is a long, pendulous, cylindrical, woody, indehiscent legume (pod) up to 30 to 60 cm long, turning dark brownish-black when ripe, internally divided into numerous transverse compartments, each containing an oval, glossy seed embedded in sweet, sticky, dark brown medicinal pulp rich in anthraquinones and sennosides utilized traditionally as a safe, effective laxative.',
    diagnosticTraits: [
      'Paripinnate compound leaves with swollen pulvini',
      'Long pendulous racemes of showy golden-yellow flowers',
      'Trimorphic 10-stamen androecium with 3 large curved stamens',
      'Long, cylindrical, woody, indehiscent pod filled with transverse pulp'
    ]
  },

  uraria: {
    name: 'Uraria Desv.',
    cleanName: 'Uraria',
    authority: 'Desv.',
    commonName: 'Prishnaparni (पृश्निपर्णी) / Dabra',
    family: 'Fabaceae Lindl.',
    cleanFamily: 'Fabaceae',
    description:
      'Uraria is a genus of approximately 20 species of perennial suffruticose herbs, subshrubs, and small woody shrubs in the legume family (Fabaceae, subfamily Faboideae, tribe Desmodieae), widely distributed across tropical Asia, Africa, and northern Australia. Plants feature erect or ascending, striated stems densely covered with pubescent and hooked (uncinate) hairs. Leaves are alternate, stipulate, and variable: 1-foliolate near the stem base and pinnately 3- to 9-foliolate higher up (notably 5- to 7-foliolate in Uraria picta), with linear-lanceolate, acute leaflets characterized by prominent reticulate venation and variegated, pale silvery-white blotches along the midrib. Inflorescences are dense, elongate, cylindrical, terminal, catkin-like or spike-like pseudoracemes up to 10 to 30 cm long, closely covered in conspicuous, scarious, imbricate bracts and dense, spreading, bristly silvery-gray or yellowish trichomes. Flowers are small, papilionaceous, bisexual, and pentamerous, ranging from pinkish-purple to bluish-red. The calyx is deeply 5-lobed with the lower lobes much longer, subulate, and bristly. The corolla has a standard petal, wing petals, and keel petals. The androecium is diadelphous (9+1 stamens). The gynoecium has a superior monocarpellary ovary with 2 to 8 ovules. The diagnostic fruit is a lomentum—an accordion-folded or zig-zag articulated pod consisting of 2 to 6 small, reticulated, one-seeded segments (joints) that are folded back-to-back within the persistent calyx. Uraria picta is one of the ten venerable roots in the classical Ayurvedic formulation Dashamula, revered for anti-inflammatory, fracture-healing, and tonic properties.',
    diagnosticTraits: [
      'Perennial subshrub with hooked hairs and variegated leaflets',
      'Dense, elongated, spike-like terminal racemes covered in bristly hairs',
      'Papilionaceous flowers with diadelphous (9+1) stamens',
      'Diagnostic folded zig-zag lomentum enclosed within the calyx'
    ]
  },

  catunaregam: {
    name: 'Catunaregam Wolf',
    cleanName: 'Catunaregam',
    authority: 'Wolf',
    commonName: 'Mountain Pomegranate / Madanaphala (मदनफल)',
    family: 'Rubiaceae Juss.',
    cleanFamily: 'Rubiaceae',
    description:
      'Catunaregam is a genus of small to medium-sized, heavily armed deciduous or semi-evergreen trees and woody shrubs in the madder family (Rubiaceae, tribe Gardenieae), distributed across tropical and subtropical Africa and Asia. The plants are characterized by rigid, spreading branches equipped with stout, sharp, horizontal, decussate supra-axillary spines derived from reduced modified branchlets. Leaves are simple, opposite, decussate, or clustered on short spur shoots, with obovate, elliptic, or oblong blades that are glabrous or pubescent beneath, accompanied by triangular, acute, interpetiolar stipules that are deciduous. Inflorescences are solitary or 1- to 3-flowered cymes borne at the ends of short lateral spur shoots or above the spines. Flowers are bisexual, actinomorphic, fragrant, 5- to 8-merous, opening pure white and gradually turning yellowish-cream with age. The calyx tube is campanulate, adnate to the inferior ovary, with 5 broad, persistent lobes. The corolla is sympetalous with a short, cylindrical tube and 5 spreading, contorted lobes. The 5 stamens are epipetalous, inserted on the corolla throat with distinct, linear-oblong anthers. An epigynous annular nectar disc surrounds the terminal style, which terminates in a large, fusiform (spindle-shaped) or clavate, 2-lobed stigma. The fruit is a conspicuous, globose or ovoid, fleshy, hard-shelled berry (false fruit) crowned by the persistent calyx limb, turning yellowish-brown when ripe, filled with thick aromatic pulp containing numerous compressed seeds. In Ayurveda, the fruit of Catunaregam spinosa (Madanaphala) is classical and celebrated as the premier, safest Vamana (emetic) herb.',
    diagnosticTraits: [
      'Armed woody shrubs or trees with stout, horizontal, axillary spines',
      'Opposite or clustered obovate leaves with interpetiolar stipules',
      'Fragrant white-to-yellow flowers with contorted corolla lobes',
      'Large, globose, hard-shelled berry crowned by persistent calyx limb'
    ]
  },

  paederia: {
    name: 'Paederia L.',
    cleanName: 'Paederia',
    authority: 'L.',
    commonName: 'Skunkvine / Gandha Prasarani (गन्धप्रसारणी)',
    family: 'Rubiaceae Juss.',
    cleanFamily: 'Rubiaceae',
    description:
      'Paederia is a genus of approximately 30 species of climbing, twining perennial lianas and herbaceous vines in the madder family (Rubiaceae, tribe Paederieae), distributed natively throughout warm-temperate, subtropical, and tropical regions of Asia, Africa, and the Americas. The genus is infamous for the potent, foul, sulfurous odor (resembling skunk spray or sewer gas) emitted when the vegetative stems or leaves are bruised or crushed, caused by the enzymatic degradation of volatile sulfur-containing iridoid glucosides—predominantly methyl mercaptan and paederoside. Stems are slender, dextrorse or sinistrorse twiners reaching 5 to 10 meters, climbing over trees and shrubs. Leaves are opposite, decussate, simple, petiolate, ovate to oblong-lanceolate, with cordate, truncate, or rounded bases and acute to acuminate apices, accompanied by small, triangular, interpetiolar stipules. Inflorescences are axillary and terminal, scorpioid, dichasial, or paniculate cymes bearing numerous small, tubular, bisexual flowers. The calyx has a small tube adnate to the inferior ovary with 4 or 5 minute teeth. The corolla is sympetalous, tubular-funnelform, densely pubescent outside, with 4 or 5 small, valvate lobes; the corolla is typically grayish-pink or cream with a deep purple or velvety maroon center. The 4 or 5 stamens are epipetalous, included within the corolla tube, with filaments of unequal lengths. The gynoecium consists of an inferior, bicarpellary, bilocular ovary with 1 basal, erect ovule per cell and a style with 2 filiform, papillose stigmas. The diagnostic fruit is a small, subglobose or ellipsoid, glossy, straw-colored to golden-brown capsule or dry berry with a fragile, brittle, papery exocarp that shatters easily to reveal two compressed, black or dark brown, distinctly winged or non-winged dry pyrenes (mericarps). Despite its pungent smell, Paederia foetida is renowned in Ayurveda for rheumatism and digestive ailments.',
    diagnosticTraits: [
      'Perennial twining climbing habit with foul sulfurous odor when crushed',
      'Opposite ovate-cordate leaves with interpetiolar stipules',
      'Tubular-funnelform grayish-pink flowers with deep purple throat',
      'Glossy, brittle, papery subglobose fruit shedding two compressed pyrenes'
    ]
  }
};

/**
 * Retrieve curated genus information by name, with procedural fallback for custom/uncataloged genera.
 */
export function getGenusInfo(rawGenusName, plants = []) {
  if (!rawGenusName) return null;

  const decoded = decodeURIComponent(rawGenusName).trim();
  const clean = cleanTaxonName(decoded);
  const key = clean.toLowerCase();

  const curated = botanicalGeneraData[key];
  const authority = getAuthority(decoded) || curated?.authority || '';

  // Calculate matching plants
  const matchingPlants = plants.filter(p => {
    const g = p.classification?.genus || '';
    return cleanTaxonName(g).toLowerCase() === key || g.toLowerCase().includes(key);
  });

  const rawFamily = matchingPlants[0]?.classification?.family || curated?.family || '';
  const cleanFam = cleanTaxonName(rawFamily);

  if (curated) {
    return {
      ...curated,
      authority: authority || curated.authority,
      family: rawFamily || curated.family,
      cleanFamily: cleanFam || curated.cleanFamily,
      speciesCount: matchingPlants.length,
      speciesList: matchingPlants.map(p => p.name)
    };
  }

  // Fallback for uncataloged genus
  return {
    name: decoded,
    cleanName: clean,
    authority: authority,
    commonName: `${clean} Genus`,
    family: rawFamily,
    cleanFamily: cleanFam,
    description: `Botanical genus ${clean} ${authority ? `(${authority})` : ''} classified under family ${rawFamily || 'Angiospermae'}, documented with cataloged species in this specimen collection. Members share characteristic vegetative morphology and floral structures distinct to this taxonomic rank.`,
    diagnosticTraits: [
      `Botanical genus classification: ${clean}`,
      authority ? `Authority citation: ${authority}` : 'Taxonomic rank: Genus',
      rawFamily ? `Family: ${rawFamily}` : 'Classified under Angiosperms',
      `${matchingPlants.length} cataloged species in specimen database`
    ],
    speciesCount: matchingPlants.length,
    speciesList: matchingPlants.map(p => p.name)
  };
}
