-- Test Location Permissions
-- Run this after applying the corrected policies

-- ======================
-- TEST 1: VERIFY POLICIES ARE APPLIED
-- ======================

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
WHERE tablename IN ('driver_locations', 'passenger_locations')
ORDER BY tablename, policyname;

-- ======================
-- TEST 2: CHECK CURRENT DATA
-- ======================

-- Check driver locations
SELECT 
  'driver_locations' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN is_visible = true THEN 1 END) as visible_records,
  COUNT(CASE WHEN is_visible = false THEN 1 END) as hidden_records
FROM public.driver_locations;

-- Check passenger locations
SELECT 
  'passenger_locations' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN is_visible = true THEN 1 END) as visible_records,
  COUNT(CASE WHEN is_visible = false THEN 1 END) as hidden_records
FROM public.passenger_locations;

-- ======================
-- TEST 3: VERIFY USER ROLES
-- ======================

-- Check user roles and profiles
SELECT 
  u.id,
  u.email,
  p.role,
  p.full_name
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
WHERE p.role IN ('admin', 'operator', 'driver', 'passenger')
ORDER BY p.role, p.full_name;

-- ======================
-- TEST 4: SAMPLE LOCATION DATA
-- ======================

-- Sample driver locations (if any exist)
SELECT 
  dl.user_id,
  p.full_name,
  p.role,
  dl.latitude,
  dl.longitude,
  dl.is_visible,
  dl.updated_at
FROM public.driver_locations dl
LEFT JOIN public.profiles p ON dl.user_id = p.id
LIMIT 5;

-- Sample passenger locations (if any exist)
SELECT 
  pl.passenger_id,
  p.full_name,
  p.role,
  pl.latitude,
  pl.longitude,
  pl.is_visible,
  pl.updated_at
FROM public.passenger_locations pl
LEFT JOIN public.profiles p ON pl.passenger_id = p.id
LIMIT 5;
