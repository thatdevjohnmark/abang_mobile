-- Check current RLS policies on locations table
-- This will show what policies are currently active

-- 1. Check if RLS is enabled on locations table
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'locations';

-- 2. List all policies on locations table
SELECT 
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'locations' 
  AND schemaname = 'public';

-- 3. Check if there are any conflicting policies
SELECT 
  policyname,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'locations' 
  AND schemaname = 'public'
  AND cmd = 'SELECT';
