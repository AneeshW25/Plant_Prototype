-- ========================================================
-- Supabase / PostgreSQL Authentication & Role Security Schema
-- Run this in your Supabase SQL Editor (https://app.supabase.com)
-- ========================================================

-- Create the table if it doesn't exist.
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    mobile TEXT,
    identifier TEXT DEFAULT 'user',
    role TEXT NOT NULL DEFAULT 'student'
        CHECK (role IN ('admin', 'student', 'botanist')),
    display_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add any missing columns to an existing table.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mobile TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS identifier TEXT DEFAULT 'user';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'student';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Backfill missing values and set defaults.
UPDATE public.profiles
SET role = 'student'
WHERE role IS NULL;

UPDATE public.profiles
SET identifier = COALESCE(email, mobile, 'user')
WHERE identifier IS NULL;

ALTER TABLE public.profiles
    ALTER COLUMN role SET DEFAULT 'student',
    ALTER COLUMN role SET NOT NULL,
    ALTER COLUMN identifier SET DEFAULT 'user';

-- Add the role constraint to an existing table if its data permits it.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.profiles'::regclass
          AND conname = 'profiles_role_check'
    ) THEN
        IF NOT EXISTS (
            SELECT 1
            FROM public.profiles
            WHERE role NOT IN ('admin', 'student', 'botanist')
        ) THEN
            ALTER TABLE public.profiles
                ADD CONSTRAINT profiles_role_check
                CHECK (role IN ('admin', 'student', 'botanist'));
        ELSE
            RAISE NOTICE
                'Skipped profiles_role_check: existing role values need review.';
        END IF;
    END IF;
END
$$;

-- Enable RLS.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Remove broad grants from previous iterations.
REVOKE ALL ON TABLE public.profiles
FROM PUBLIC, anon, authenticated, service_role;

-- Give only the intended roles access.
GRANT USAGE ON SCHEMA public TO authenticated, service_role;

GRANT SELECT (
    id, email, mobile, identifier, role, display_name, created_at, updated_at
) ON TABLE public.profiles TO authenticated;

-- Clients cannot insert or update the role or timestamps.
GRANT INSERT (
    id, email, mobile, identifier, display_name
) ON TABLE public.profiles TO authenticated;

GRANT UPDATE (
    mobile, display_name
) ON TABLE public.profiles TO authenticated;

-- The service role is intended for trusted server-side use.
GRANT ALL ON TABLE public.profiles TO service_role;

-- Remove policies created by previous iterations.
DROP POLICY IF EXISTS "Users can select own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow insert on profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow update on profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can do all on all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow service role full access" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

-- Users can read only their own profile.
CREATE POLICY "Users can read own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = (SELECT auth.uid()));

-- Users can insert only their own profile.
CREATE POLICY "Users can insert own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = (SELECT auth.uid()));

-- Users can update only selected fields on their own profile.
CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

-- ========================================================
-- MANUAL ADMIN PROMOTION (Run manually in Supabase SQL Editor):
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin-email@example.com';
-- ========================================================
