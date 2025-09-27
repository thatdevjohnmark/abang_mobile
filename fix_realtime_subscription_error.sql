-- Quick Fix for Realtime Subscription Error
-- This script helps identify and fix the CHANNEL_ERROR issue

-- ======================
-- CHECK EXISTING TABLES
-- ======================

-- Check if old tables still exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('driver_locations', 'passenger_locations');

-- ======================
-- CHECK RLS POLICIES
-- ======================

-- Check current RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename IN ('locations', 'driver_locations', 'passenger_locations')
ORDER BY tablename, policyname;

-- ======================
-- CHECK REALTIME ENABLED TABLES
-- ======================

-- Check which tables have realtime enabled
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('locations', 'driver_locations', 'passenger_locations');

-- ======================
-- ENABLE REALTIME FOR LOCATIONS TABLE
-- ======================

-- Enable realtime for the locations table (if not already enabled)
-- Note: This may give an error if already enabled, which is fine
DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.locations;
        RAISE NOTICE 'Successfully added locations table to realtime publication';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Locations table is already in realtime publication';
        WHEN OTHERS THEN
            RAISE NOTICE 'Error adding locations table: %', SQLERRM;
    END;
END $$;

-- ======================
-- VERIFY REALTIME SETUP
-- ======================

-- Check if realtime is properly configured
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'locations';
