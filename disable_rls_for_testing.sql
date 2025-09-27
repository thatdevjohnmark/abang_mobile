-- TEMPORARY: Disable RLS for testing purposes
-- Run this in your Supabase SQL Editor to temporarily disable RLS

-- Disable RLS on all tables
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE trips DISABLE ROW LEVEL SECURITY;
ALTER TABLE locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE passenger_trips DISABLE ROW LEVEL SECURITY;
ALTER TABLE geofence_events DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename IN ('users', 'vehicles', 'trips', 'locations', 'passenger_trips', 'geofence_events');

-- IMPORTANT: Remember to re-enable RLS after testing!
-- To re-enable RLS, run the fix_rls_policies.sql script
