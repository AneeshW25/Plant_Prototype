-- ========================================================
-- Supabase Schema for Botanical Taxonomy Portal
-- Run this in your Supabase SQL Editor
-- ========================================================

-- 1. Create the plants table
CREATE TABLE IF NOT EXISTS public.plants (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    sanskrit_name TEXT,
    common_name TEXT,
    etymology TEXT,
    family TEXT,
    genus TEXT,
    species TEXT,
    flowering_season TEXT,
    fruiting_season TEXT,
    description TEXT,
    traits JSONB DEFAULT '{}'::jsonb,
    synonyms JSONB DEFAULT '[]'::jsonb,
    habit_images JSONB DEFAULT '[]'::jsonb,
    stem_images JSONB DEFAULT '[]'::jsonb,
    leaf_images JSONB DEFAULT '[]'::jsonb,
    flower_images JSONB DEFAULT '[]'::jsonb,
    fruit_images JSONB DEFAULT '[]'::jsonb,
    annotations JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.plants ADD COLUMN IF NOT EXISTS annotations JSONB DEFAULT '{}'::jsonb;

-- 2. Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_plants_slug ON public.plants(slug);
CREATE INDEX IF NOT EXISTS idx_plants_family ON public.plants(family);
CREATE INDEX IF NOT EXISTS idx_plants_name ON public.plants(name);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.plants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on plants" ON public.plants;
DROP POLICY IF EXISTS "Allow admin insert access on plants" ON public.plants;
DROP POLICY IF EXISTS "Allow admin update access on plants" ON public.plants;
DROP POLICY IF EXISTS "Allow admin delete access on plants" ON public.plants;

-- Anyone can read plant records
CREATE POLICY "Allow public read access on plants"
ON public.plants FOR SELECT TO public
USING (true);

-- Only authenticated admin users (or service role) can modify plant records
CREATE POLICY "Allow admin insert access on plants"
ON public.plants FOR INSERT TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
);

CREATE POLICY "Allow admin update access on plants"
ON public.plants FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
);

CREATE POLICY "Allow admin delete access on plants"
ON public.plants FOR DELETE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
);

-- ========================================================
-- 4. Supabase Storage Bucket & Policies ('Taxoproject' & 'plant_images')
-- ========================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('Taxoproject', 'Taxoproject', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('plant_images', 'plant_images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read access for plant_images" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin upload to plant_images" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin update on plant_images" ON storage.objects;
DROP POLICY IF EXISTS "Public read access for Taxoproject" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin upload to Taxoproject" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin update on Taxoproject" ON storage.objects;

CREATE POLICY "Public read access for Taxoproject"
ON storage.objects FOR SELECT TO public
USING (bucket_id IN ('Taxoproject', 'plant_images'));

CREATE POLICY "Allow admin upload to Taxoproject"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id IN ('Taxoproject', 'plant_images')
    AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
);

CREATE POLICY "Allow admin update on Taxoproject"
ON storage.objects FOR UPDATE TO authenticated
USING (
    bucket_id IN ('Taxoproject', 'plant_images')
    AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
);
