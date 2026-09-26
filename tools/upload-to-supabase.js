import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');

dotenv.config({ path: path.join(projectRoot, '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Supabase credentials missing in .env file!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const ORGANS = ['habit', 'stem', 'leaf', 'flower', 'fruit'];
const PUBLIC_PLANT_IMAGES = path.join(projectRoot, 'public/plant_images');

/**
 * Uploads all local photos from public/plant_images to Supabase Storage bucket 'plant_images'
 */
export async function uploadPhotosToSupabase() {
  console.log(`\n======================================================`);
  console.log(`📤 Uploading Photos from Local to Supabase Storage...`);
  console.log(`======================================================`);

  if (!fs.existsSync(PUBLIC_PLANT_IMAGES)) {
    console.log('ℹ️ No local public/plant_images folder found.');
    return;
  }

  const plantFolders = fs.readdirSync(PUBLIC_PLANT_IMAGES, { withFileTypes: true }).filter(d => d.isDirectory());

  let totalUploaded = 0;
  let totalSkipped = 0;

  for (const folder of plantFolders) {
    const folderName = folder.name;
    const speciesDir = path.join(PUBLIC_PLANT_IMAGES, folderName);

    console.log(`\n📁 Processing species folder: "${folderName}"`);

    for (const organ of ORGANS) {
      const organDir = path.join(speciesDir, organ);
      if (!fs.existsSync(organDir)) continue;

      const files = fs.readdirSync(organDir).filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
      
      for (const file of files) {
        const filePath = path.join(organDir, file);
        const storagePath = `${folderName}/${organ}/${file}`;

        const ext = path.extname(file).toLowerCase();
        const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';
        const fileBuffer = fs.readFileSync(filePath);

        const { error } = await supabase.storage.from('plant_images').upload(storagePath, fileBuffer, {
          contentType,
          upsert: true
        });

        if (error) {
          console.warn(`   ⚠️ Upload warning [${storagePath}]:`, error.message);
        } else {
          totalUploaded++;
        }
      }
    }
  }

  console.log(`\n======================================================`);
  console.log(`✅ Upload complete! Total images synced to Supabase Storage: ${totalUploaded}`);
  console.log(`======================================================\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  uploadPhotosToSupabase();
}
