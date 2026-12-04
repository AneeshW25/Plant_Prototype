import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { staticPlantCatalog } from '../src/data/plantsData.js';

dotenv.config();

async function seedSupabase() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 
                     process.env.SUPABASE_SECRET_KEY || 
                     process.env.VITE_SUPABASE_ANON_KEY || 
                     process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Error: Supabase URL or Key environment variable is missing.');
    process.exit(1);
  }

  console.log('🚀 Connecting to Supabase at:', supabaseUrl);
  const supabase = createClient(supabaseUrl, supabaseKey);

  // Sync: Remove records not in current static plant catalog
  const catalogIds = staticPlantCatalog.map(p => p.id);
  console.log(`🧹 Syncing database: Keeping only ${catalogIds.length} plant(s)...`);
  
  if (catalogIds.length > 0) {
    const { error: delError } = await supabase
      .from('plants')
      .delete()
      .not('id', 'in', `(${catalogIds.map(id => `"${id}"`).join(',')})`);
    
    if (delError) {
      console.warn('⚠️ Delete sync warning:', delError.message);
    }
  }

  console.log(`🌱 Seeding ${staticPlantCatalog.length} botanical plant record(s) into Supabase...`);

  for (const plant of staticPlantCatalog) {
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
      synonyms: plant.synonyms || []
    };

    const { data, error } = await supabase
      .from('plants')
      .upsert(record, { onConflict: 'id' });

    if (error) {
      console.error(`❌ Error upserting ${plant.name}:`, error.message);
    } else {
      console.log(`  ✓ Successfully upserted: ${plant.name} (${plant.slug})`);
    }
  }

  console.log('🎉 Supabase database sync complete!');
}

seedSupabase();
