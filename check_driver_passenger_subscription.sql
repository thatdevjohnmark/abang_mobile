-- Check if drivers can subscribe to passenger_locations
-- This will help verify the subscription is working

-- Test 1: Check if driver can read passenger_locations
SELECT 
  'Testing driver access to passenger_locations' as test_name,
  COUNT(*) as accessible_records
FROM public.passenger_locations
WHERE is_visible = true;

-- Test 2: Check if passenger can read driver_locations  
SELECT 
  'Testing passenger access to driver_locations' as test_name,
  COUNT(*) as accessible_records
FROM public.driver_locations
WHERE is_visible = true;

-- Test 3: Check current policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename IN ('driver_locations', 'passenger_locations')
ORDER BY tablename, policyname;

-- Test 4: Check if there's any data in the tables
SELECT 
  'driver_locations' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN is_visible = true THEN 1 END) as visible_records
FROM public.driver_locations
UNION ALL
SELECT 
  'passenger_locations' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN is_visible = true THEN 1 END) as visible_records
FROM public.passenger_locations;
