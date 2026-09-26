import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Load environment variables from .env file
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const BUCKETS = ['plant_images', 'plant-images'];
const ORGANS = ['habit', 'stem', 'leaf', 'flower', 'fruit'];

/**
 * Syncs all files uploaded in Supabase Storage buckets directly into Supabase database records.
 * Can be executed as a one-time sync or in continuous watch mode (`--watch`).
 */
export async function syncStorageToDb() {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`\n======================================================`);
  console.log(`🔄 [${timestamp}] Scanning Supabase Storage Buckets...`);
  console.log(`======================================================`);

  let activeBucket = null;

  // Determine active bucket
  for (const b of BUCKETS) {
    const { data, error } = await supabase.storage.from(b).list('', { limit: 10 });
    if (!error && data) {
      activeBucket = b;
      console.log(`✅ Active Storage Bucket Found: "${activeBucket}"`);
      break;
    }
  }

  if (!activeBucket) {
    console.warn(`⚠️ Could not access storage buckets (${BUCKETS.join(', ')}). Check RLS policies or bucket names.`);
    return;
  }

  // 1. Fetch existing plants from Database
  const { data: dbPlants, error: dbErr } = await supabase.from('plants').select('*');
  if (dbErr) {
    console.error(`❌ DB Fetch Error: ${dbErr.message}`);
    return;
  }

  console.log(`📋 Found ${dbPlants.length} existing plant records in database.`);

  // 2. List top-level plant directories inside the bucket
  const { data: rootItems, error: rootErr } = await supabase.storage.from(activeBucket).list('', { limit: 200 });
  if (rootErr || !rootItems) {
    console.error(`❌ Storage Root Listing Error: ${rootErr?.message}`);
    return;
  }

  const plantFolders = rootItems.filter(item => !item.id && !item.name.startsWith('.'));
  console.log(`📂 Found ${plantFolders.length} top-level folders in storage bucket "${activeBucket}":`);
  plantFolders.forEach(f => console.log(`   📁 ${f.name}`));

  let totalSynced = 0;

  for (const dbPlant of dbPlants) {
    console.log(`\n🔍 Checking Storage for Plant: "${dbPlant.name}" (slug: ${dbPlant.slug})`);

    // Candidate folder names to check in storage bucket
    const folderCandidates = Array.from(new Set([
      dbPlant.name,
      dbPlant.slug,
      dbPlant.id,
      dbPlant.name ? dbPlant.name.replace(/\([^\)]*\)/g, '').trim() : null
    ])).filter(Boolean);

    const organImageMap = {
      habit_images: [],
      stem_images: [],
      leaf_images: [],
      flower_images: [],
      fruit_images: []
    };

    let foundImagesCount = 0;

    for (const folderCandidate of folderCandidates) {
      for (const organ of ORGANS) {
        const pathToCheck = `${folderCandidate}/${organ}`;
        const { data: files, error: filesErr } = await supabase.storage
          .from(activeBucket)
          .list(pathToCheck, { limit: 100 });

        if (!filesErr && files && files.length > 0) {
          const validFiles = files.filter(f => f.name && !f.name.startsWith('.') && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(f.name));

          for (const file of validFiles) {
            const { data: publicData } = supabase.storage
              .from(activeBucket)
              .getPublicUrl(`${pathToCheck}/${file.name}`);

            if (publicData?.publicUrl) {
              const columnKey = `${organ}_images`;
              if (!organImageMap[columnKey].includes(publicData.publicUrl)) {
                organImageMap[columnKey].push(publicData.publicUrl);
                foundImagesCount++;
              }
            }
          }
        }
      }
    }

    console.log(`   📸 Images Found: ${foundImagesCount} across organs for "${dbPlant.name}"`);

    // Prepare update payload
    const updatePayload = {};
    Object.keys(organImageMap).forEach(col => {
      if (organImageMap[col].length > 0) {
        updatePayload[col] = JSON.stringify(organImageMap[col]);
      }
    });

    if (Object.keys(updatePayload).length > 0) {
      const { error: updateErr } = await supabase
        .from('plants')
        .update(updatePayload)
        .eq('id', dbPlant.id);

      if (updateErr) {
        console.error(`   ❌ DB Update Error for ${dbPlant.name}: ${updateErr.message}`);
      } else {
        console.log(`   ✅ DB Record updated successfully for ${dbPlant.name}`);
        totalSynced++;
      }
    } else {
      console.log(`   ℹ️ No new storage image paths to write to DB for ${dbPlant.name}`);
    }
  }

  console.log(`\n======================================================`);
  console.log(`🎉 Bucket Reload & DB Sync Finished! (${totalSynced} records updated)`);
  console.log(`======================================================\n`);
}

// Check CLI flags
const isWatch = process.argv.includes('--watch');

if (isWatch) {
  console.log('👀 Watching Supabase Storage bucket for changes (syncing every 10s)...');
  syncStorageToDb();
  setInterval(syncStorageToDb, 10000);
} else {
  syncStorageToDb();
}
