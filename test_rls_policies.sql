-- Test RLS policies for location sharing
-- This will help verify if the policies are working correctly

-- Test 1: Check if we can read driver_locations
SELECT 
  'driver_locations' as table_name,
  COUNT(*) as accessible_records
FROM public.driver_locations
WHERE is_visible = true;

-- Test 2: Check if we can read passenger_locations  
SELECT 
  'passenger_locations' as table_name,
  COUNT(*) as accessible_records
FROM public.passenger_locations
WHERE is_visible = true;

-- Test 3: Check current user context
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_user_role;

-- Test 4: Check if policies exist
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
