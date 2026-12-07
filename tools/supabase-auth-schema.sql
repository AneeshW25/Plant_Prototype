-- ========================================================
-- Supabase Authentication & RBAC Profiles Schema
-- Roles:
--   student  -> view only
--   botanist -> view + mail
--   admin    -> view + modify
-- Run this in your Supabase SQL Editor
-- ========================================================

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

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.profiles
FROM PUBLIC, anon, authenticated, service_role;

GRANT USAGE ON SCHEMA public TO authenticated, service_role;

GRANT SELECT (
    id, email, mobile, identifier, role, display_name, created_at, updated_at
) ON TABLE public.profiles TO authenticated;

GRANT INSERT (
    id, email, mobile, identifier, display_name
) ON TABLE public.profiles TO authenticated;

GRANT UPDATE (
    mobile, display_name
) ON TABLE public.profiles TO authenticated;

GRANT ALL ON TABLE public.profiles TO service_role;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can read own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = (SELECT auth.uid()));

CREATE POLICY "Users can insert own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

-- Helper RPC for mobile-number login resolution
CREATE OR REPLACE FUNCTION public.get_auth_email_by_identifier(p_identifier TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_email TEXT;
BEGIN
    SELECT email INTO v_email
    FROM public.profiles
    WHERE lower(identifier) = lower(trim(p_identifier))
       OR lower(email) = lower(trim(p_identifier))
       OR regexp_replace(coalesce(mobile, ''), '\D', '', 'g') = regexp_replace(trim(p_identifier), '\D', '', 'g')
    LIMIT 1;
    RETURN v_email;
END;
$$;

REVOKE ALL ON FUNCTION public.get_auth_email_by_identifier(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_auth_email_by_identifier(TEXT) TO anon, authenticated;

-- ========================================================
-- MANUAL ADMIN PROMOTION (Run in Supabase SQL Editor):
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin-email@example.com';
-- ========================================================
