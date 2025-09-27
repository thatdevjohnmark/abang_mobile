-- Fix RLS Helper Functions
-- Run this in Supabase SQL Editor to fix the authentication issues

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS auth.user_role();
DROP FUNCTION IF EXISTS auth.user_operator_id();
DROP FUNCTION IF EXISTS public.user_role();
DROP FUNCTION IF EXISTS public.user_operator_id();

-- Create helper functions in public schema (more reliable)
CREATE OR REPLACE FUNCTION public.user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN (
    SELECT role 
    FROM public.users 
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.user_operator_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT operator_id 
    FROM public.users 
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_operator_id() TO authenticated;

-- Test the functions
SELECT 'Testing user_role function:' as test;
SELECT public.user_role() as current_user_role;

SELECT 'Testing user_operator_id function:' as test;
SELECT public.user_operator_id() as current_user_operator_id;

SELECT 'RLS helper functions created successfully!' as message;
