-- ========================================================
-- Supabase Schema for Botanical Taxonomy Portal
-- Run this in your Supabase SQL Editor (https://app.supabase.com)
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
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create index on slug, family, and name for fast queries
CREATE INDEX IF NOT EXISTS idx_plants_slug ON public.plants(slug);
CREATE INDEX IF NOT EXISTS idx_plants_family ON public.plants(family);
CREATE INDEX IF NOT EXISTS idx_plants_name ON public.plants(name);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.plants ENABLE ROW LEVEL SECURITY;

-- 4. Drop existing policies to prevent conflict errors when re-running
DROP POLICY IF EXISTS "Allow public read access on plants" ON public.plants;
DROP POLICY IF EXISTS "Allow public insert access on plants" ON public.plants;
DROP POLICY IF EXISTS "Allow public update access on plants" ON public.plants;
DROP POLICY IF EXISTS "Allow service role full access on plants" ON public.plants;

-- 5. Create Policies for Public SELECT, INSERT, and UPDATE
CREATE POLICY "Allow public read access on plants" 
ON public.plants FOR SELECT TO public USING (true);

CREATE POLICY "Allow public insert access on plants" 
ON public.plants FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Allow public update access on plants" 
ON public.plants FOR UPDATE TO public USING (true);
