import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { staticPlantCatalog } from '../src/data/plantsData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

async function seedSupabase() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('Error: VITE_SUPABASE_URL or key environment variable is missing.');
    process.exit(1);
  }

  console.log('Connecting to Supabase at:', supabaseUrl);
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log(`Seeding ${staticPlantCatalog.length} botanical plant record(s) into Supabase...`);

  for (const plant of staticPlantCatalog) {
    const organImages = plant.organFolderImages || plant.images || {};
    const record = {
      id: plant.id,
      slug: plant.slug,
      name: plant.name,
      sanskrit_name: plant.sanskritName || '',
      common_name: plant.commonName || '',
      etymology: plant.etymology || '',
      family: plant.classification?.family || '',
      genus: plant.classification?.genus || '',
      species: plant.classification?.species || plant.name,
      flowering_season: plant.floweringSeason || '',
      fruiting_season: plant.fruitingSeason || '',
      description: plant.description || '',
      traits: plant.traits || {},
      synonyms: plant.synonyms || [],
      habit_images: JSON.stringify(Array.isArray(organImages.habit) ? organImages.habit : []),
      stem_images: JSON.stringify(Array.isArray(organImages.stem) ? organImages.stem : []),
      leaf_images: JSON.stringify(Array.isArray(organImages.leaf) ? organImages.leaf : []),
      flower_images: JSON.stringify(Array.isArray(organImages.flower) ? organImages.flower : []),
      fruit_images: JSON.stringify(Array.isArray(organImages.fruit) ? organImages.fruit : []),
      annotations: plant.annotations || {}
    };

    const { error } = await supabase.from('plants').upsert(record, { onConflict: 'id' });

    if (error) {
      console.error(`Error upserting ${plant.name}:`, error.message);
    } else {
      console.log(`  Upserted: ${plant.name} (${plant.slug})`);
    }
  }

  console.log('Supabase database seed complete.');
}

seedSupabase();
