import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');

dotenv.config({ path: path.join(projectRoot, '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://pcigallccewnxwxuskbe.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

const ORGANS = ['habit', 'stem', 'leaf', 'flower', 'fruit'];
const PUBLIC_PLANT_IMAGES = path.join(projectRoot, 'public/plant_images');
const PLANTS_DATA_FILE = path.join(projectRoot, 'src/data/plantsData.js');

const SUPABASE_CDN_BASE = `${supabaseUrl}/storage/v1/object/public/plant_images`;

/**
 * Canonical Species Mapping: Maps raw directory names or slugs to official species information
 */
export const SPECIES_DIRECTORY_MAP = [
  {
    slug: 'brugmansia-arborea',
    folderName: 'Brugmansia arborea',
    rawFolders: ['Brugmansia/arborea', 'public/plant_images/Brugmansia arborea', 'public/Brugmansia/arborea']
  },
  {
    slug: 'brugmansia-suaveolens',
    folderName: 'Brugmansia suaveolens',
    rawFolders: ['Brugmansia/Brugmansia savolens', 'public/plant_images/Brugmansia suaveolens', 'public/Brugmansia/Brugmansia savolens']
  },
  {
    slug: 'vitex-leucoxylon',
    folderName: 'Vitex leucoxylon',
    rawFolders: ['Lamiaceae/leucoxylon', 'Portal/leucoxylon', 'public/plant_images/Vitex leucoxylon']
  },
  {
    slug: 'vitex-negundo',
    folderName: 'Vitex negundo',
    rawFolders: ['Lamiaceae/negundo', 'Portal/negundo', 'public/plant_images/Vitex negundo']
  },
  {
    slug: 'anacardium-occidentale',
    folderName: 'Anacardium occidentale',
    rawFolders: ['Anacardiaceae/Anacardium/occidentale', 'public/plant_images/Anacardium occidentale']
  },
  {
    slug: 'mangifera-indica',
    folderName: 'Mangifera indica',
    rawFolders: ['Anacardiaceae/indica', 'Anacardiaceae indica', 'public/plant_images/Mangifera indica']
  },
  {
    slug: 'alstonia-macrophylla',
    folderName: 'Alstonia macrophylla',
    rawFolders: ['Apocynaceae/Alstonia/macrophylla', 'public/plant_images/Alstonia macrophylla']
  },
  {
    slug: 'alstonia-scholaris',
    folderName: 'Alstonia scholaris',
    rawFolders: ['Apocynaceae/Alstonia/scholaris', 'public/plant_images/Alstonia scholaris']
  },
  {
    slug: 'ipomoea-cairica',
    folderName: 'Convolvulaceae cairica',
    rawFolders: ['Convolvulaceae/cairica', 'public/plant_images/Convolvulaceae cairica']
  },
  {
    slug: 'ipomoea-muricata',
    folderName: 'Convolvulaceae muricata',
    rawFolders: ['Convolvulaceae/muricata', 'public/plant_images/Convolvulaceae muricata']
  },
  {
    slug: 'cassia-fistula',
    folderName: 'Cassia Fistula',
    rawFolders: ['Fabaceae/Cassia/Fistula', 'public/plant_images/Cassia Fistula']
  },
  {
    slug: 'uraria-picta',
    folderName: 'Uraria picata',
    rawFolders: ['Fabaceae/Uraria/picata', 'picata Photo', 'public/plant_images/Uraria picata']
  },
  {
    slug: 'catunaregam-spinosa',
    folderName: 'Catunaregam spinosa',
    rawFolders: ['Rubiaceae/Catunaregam/spinosa', 'public/plant_images/Catunaregam spinosa']
  },
  {
    slug: 'paederia-foetida',
    folderName: 'foetida Photos',
    rawFolders: ['Rubiaceae/Paederia/foetida', 'foetida Photos', 'foetida Microscopy', 'public/plant_images/foetida Photos']
  }
];

/**
 * 1. Organizes photos locally for temporary cache/processing
 */
export function organizeAllPhotos() {
  console.log(`\n======================================================`);
  console.log(`📁 1. Organizing Local Photo Cache (Ignored by Git)`);
  console.log(`======================================================`);

  if (!fs.existsSync(PUBLIC_PLANT_IMAGES)) {
    fs.mkdirSync(PUBLIC_PLANT_IMAGES, { recursive: true });
  }

  for (const species of SPECIES_DIRECTORY_MAP) {
    const targetSpeciesDir = path.join(PUBLIC_PLANT_IMAGES, species.folderName);
    
    ORGANS.forEach(organ => {
      const organDir = path.join(targetSpeciesDir, organ);
      if (!fs.existsSync(organDir)) {
        fs.mkdirSync(organDir, { recursive: true });
      }
    });

    let count = 0;

    for (const rawRelPath of species.rawFolders) {
      const rawFullPath = path.join(projectRoot, rawRelPath);
      if (!fs.existsSync(rawFullPath)) continue;

      const entries = fs.readdirSync(rawFullPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullItemPath = path.join(rawFullPath, entry.name);

        if (entry.isDirectory()) {
          const dirLower = entry.name.toLowerCase();
          const matchedOrgan = ORGANS.find(o => dirLower.includes(o));

          if (matchedOrgan) {
            const files = fs.readdirSync(fullItemPath).filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
            files.forEach(file => {
              const src = path.join(fullItemPath, file);
              const dest = path.join(targetSpeciesDir, matchedOrgan, file);
              if (!fs.existsSync(dest)) {
                fs.copyFileSync(src, dest);
                count++;
              }
            });
          } else if (entry.name === 'Photos' || entry.name === 'Photos ') {
            const files = fs.readdirSync(fullItemPath).filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
            files.forEach(file => {
              const lower = file.toLowerCase();
              let matched = ORGANS.find(o => lower.includes(o)) || 'habit';
              const src = path.join(fullItemPath, file);
              const dest = path.join(targetSpeciesDir, matched, file);
              if (!fs.existsSync(dest)) {
                fs.copyFileSync(src, dest);
                count++;
              }
            });
          }
        } else if (entry.isFile() && /\.(jpg|jpeg|png|webp)$/i.test(entry.name)) {
          const lower = entry.name.toLowerCase();
          let matched = ORGANS.find(o => lower.includes(o)) || 'habit';
          const dest = path.join(targetSpeciesDir, matched, entry.name);
          if (!fs.existsSync(dest)) {
            fs.copyFileSync(fullItemPath, dest);
            count++;
          }
        }
      }
    }

    console.log(`   🌱 ${species.folderName} (${species.slug}): photo cache ready.`);
  }
}

/**
 * 2. Updates plantsData.js catalog with Direct Supabase Storage CDN URLs
 */
export async function updateCatalogData() {
  console.log(`\n======================================================`);
  console.log(`🌐 2. Updating Catalog with Direct Supabase Storage URLs`);
  console.log(`======================================================`);

  let catalog = [];
  try {
    const text = fs.readFileSync(PLANTS_DATA_FILE, 'utf8');
    catalog = (new Function(`
      const exports = {};
      ${text.replace('export const staticPlantCatalog =', 'return')}
    `))();
  } catch (err) {
    console.error('⚠️ Could not parse staticPlantCatalog:', err);
    return;
  }

  let updatedCount = 0;

  for (const plant of catalog) {
    const speciesConfig = SPECIES_DIRECTORY_MAP.find(s => s.slug === plant.slug || s.slug === plant.id);
    const folderName = speciesConfig ? speciesConfig.folderName : (plant.name || plant.slug);
    const speciesDir = path.join(PUBLIC_PLANT_IMAGES, folderName);

    const organImages = { habit: [], stem: [], leaf: [], flower: [], fruit: [] };

    if (fs.existsSync(speciesDir)) {
      ORGANS.forEach(organ => {
        const organDir = path.join(speciesDir, organ);
        if (fs.existsSync(organDir)) {
          const files = fs.readdirSync(organDir).filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
          const encodedFolder = encodeURIComponent(folderName);
          const encodedOrgan = encodeURIComponent(organ);
          organImages[organ] = files.map(f => `${SUPABASE_CDN_BASE}/${encodedFolder}/${encodedOrgan}/${encodeURIComponent(f)}`);
        }
      });
    }

    plant.organFolderImages = organImages;
    plant.habit_images = organImages.habit;
    plant.stem_images = organImages.stem;
    plant.leaf_images = organImages.leaf;
    plant.flower_images = organImages.flower;
    plant.fruit_images = organImages.fruit;

    updatedCount++;
  }

  const fileContent = `export const staticPlantCatalog = ${JSON.stringify(catalog, null, 2)};\n`;
  fs.writeFileSync(PLANTS_DATA_FILE, fileContent, 'utf8');

  console.log(`✅ Successfully updated ${updatedCount} plant species in src/data/plantsData.js with direct Supabase Storage URLs!`);
}

/**
 * 3. Optional DB Sync (if Supabase credentials available)
 */
export async function syncToSupabaseDb() {
  if (!supabase) {
    console.log(`\nℹ️ Supabase not configured or credentials missing. Skipping DB sync.`);
    return;
  }

  console.log(`\n======================================================`);
  console.log(`⚡ 3. Syncing Catalog to Supabase Database`);
  console.log(`======================================================`);

  try {
    const text = fs.readFileSync(PLANTS_DATA_FILE, 'utf8');
    const catalog = (new Function(`
      const exports = {};
      ${text.replace('export const staticPlantCatalog =', 'return')}
    `))();

    for (const plant of catalog) {
      const dbRecord = {
        id: plant.id,
        slug: plant.slug,
        name: plant.name,
        sanskrit_name: plant.sanskritName || '',
        common_name: plant.commonName || '',
        family: plant.classification?.family || '',
        genus: plant.classification?.genus || '',
        species: plant.classification?.species || plant.name,
        etymology: plant.etymology || '',
        flowering_season: plant.floweringSeason || '',
        fruiting_season: plant.fruitingSeason || '',
        description: plant.description || '',
        traits: plant.traits || {},
        synonyms: plant.synonyms || [],
        habit_images: plant.habit_images || [],
        stem_images: plant.stem_images || [],
        leaf_images: plant.leaf_images || [],
        flower_images: plant.flower_images || [],
        fruit_images: plant.fruit_images || []
      };

      const { error } = await supabase.from('plants').upsert(dbRecord, { onConflict: 'id' });
      if (error) {
        console.warn(`⚠️ Supabase sync warning for ${plant.name}:`, error.message);
      } else {
        console.log(`   ✅ Supabase DB updated: ${plant.name}`);
      }
    }
  } catch (err) {
    console.error('⚠️ Error syncing to Supabase DB:', err);
  }
}

/**
 * Master Execution Handler
 */
export async function runMasterPlantSync() {
  console.log(`\n🌿 Master Plant Sync Script Started (Supabase Direct Fetching Mode)...`);
  organizeAllPhotos();
  await updateCatalogData();

  if (process.argv.includes('--db')) {
    await syncToSupabaseDb();
  }

  console.log(`\n🎉 All plants successfully synced with direct Supabase Storage URLs!\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMasterPlantSync();
}
