-- Neon Serverless Postgres Schema for Botanical Taxonomy Database
-- Run this script to initialize the database tables and indexes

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
  habit_images TEXT,
  stem_images TEXT,
  leaf_images TEXT,
  flower_images TEXT,
  fruit_images TEXT,
  images JSONB DEFAULT '{}'::jsonb,
  annotations JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE IF EXISTS plants ADD COLUMN IF NOT EXISTS annotations JSONB DEFAULT '{}'::jsonb;

-- Indexes for high-performance searching and filtering
CREATE INDEX IF NOT EXISTS idx_plants_slug ON plants(slug);
CREATE INDEX IF NOT EXISTS idx_plants_family ON plants(family);
CREATE INDEX IF NOT EXISTS idx_plants_genus ON plants(genus);
CREATE INDEX IF NOT EXISTS idx_plants_sanskrit_name ON plants(sanskrit_name);
CREATE INDEX IF NOT EXISTS idx_plants_flowering_season ON plants(flowering_season);
