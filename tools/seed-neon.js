import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { neon } from '@neondatabase/serverless';
import { staticPlantCatalog } from '../src/data/plantsData.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function seedNeonDatabase() {
  const databaseUrl = process.env.DATABASE_URL || process.env.VITE_NEON_DATABASE_URL;

  if (!databaseUrl) {
    console.error('❌ Error: DATABASE_URL environment variable is missing.');
    console.error('Please set DATABASE_URL in your .env file or environment.');
    console.error('Example: DATABASE_URL="postgresql://user:password@ep-xyz.neon.tech/neondb?sslmode=require"');
    process.exit(1);
  }

  console.log('🚀 Connecting to Neon Postgres database...');
  const sql = neon(databaseUrl);

  try {
    // 1. Read & Execute schema.sql
    console.log('📋 Running schema initialization (tools/schema.sql)...');
    
    // Execute DDL statements
    await sql`
      CREATE TABLE IF NOT EXISTS plants (
        id VARCHAR(255) PRIMARY KEY,
        slug VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        sanskrit_name VARCHAR(255),
        common_name VARCHAR(255),
        etymology TEXT,
        family VARCHAR(255),
        genus VARCHAR(255),
        species VARCHAR(255),
        flowering_season VARCHAR(255),
        fruiting_season VARCHAR(255),
        description TEXT,
        traits JSONB DEFAULT '{}'::jsonb,
        synonyms JSONB DEFAULT '[]'::jsonb,
        images JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await sql`CREATE INDEX IF NOT EXISTS idx_plants_slug ON plants(slug);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_plants_family ON plants(family);`;

    console.log('✅ Schema initialization complete.');

    // 2. Insert or Upsert Plant Entries
    console.log(`🌱 Seeding ${staticPlantCatalog.length} plant records into Neon Postgres...`);

    for (const plant of staticPlantCatalog) {
      const {
        id,
        slug,
        name,
        sanskritName,
        commonName,
        etymology,
        classification,
        floweringSeason,
        fruitingSeason,
        description,
        traits,
        synonyms,
        images
      } = plant;

      await sql`
        INSERT INTO plants (
          id, slug, name, sanskrit_name, common_name, etymology,
          family, genus, species, flowering_season, fruiting_season,
          description, traits, synonyms, images, updated_at
        ) VALUES (
          ${id},
          ${slug},
          ${name},
          ${sanskritName || ''},
          ${commonName || ''},
          ${etymology || ''},
          ${classification?.family || ''},
          ${classification?.genus || ''},
          ${classification?.species || name},
          ${floweringSeason || ''},
          ${fruitingSeason || ''},
          ${description || ''},
          ${JSON.stringify(traits || {})},
          ${JSON.stringify(synonyms || [])},
          ${JSON.stringify(images || {})},
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (id) DO UPDATE SET
          slug = EXCLUDED.slug,
          name = EXCLUDED.name,
          sanskrit_name = EXCLUDED.sanskrit_name,
          common_name = EXCLUDED.common_name,
          etymology = EXCLUDED.etymology,
          family = EXCLUDED.family,
          genus = EXCLUDED.genus,
          species = EXCLUDED.species,
          flowering_season = EXCLUDED.flowering_season,
          fruiting_season = EXCLUDED.fruiting_season,
          description = EXCLUDED.description,
          traits = EXCLUDED.traits,
          synonyms = EXCLUDED.synonyms,
          images = EXCLUDED.images,
          updated_at = CURRENT_TIMESTAMP;
      `;

      console.log(`  ✓ Upserted record: ${name} (${slug})`);
    }

    console.log('🎉 Neon database seeding successfully completed!');
  } catch (err) {
    console.error('❌ Error seeding Neon database:', err);
    process.exit(1);
  }
}

seedNeonDatabase();
