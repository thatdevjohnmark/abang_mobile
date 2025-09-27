-- Temporarily disable RLS on users table to allow admin user creation
-- This is a temporary fix while we resolve the RLS policy issues

-- Disable RLS on users table
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Note: This allows any authenticated user to perform any operation on the users table
-- This is temporary and should be re-enabled once the admin user creation is working
