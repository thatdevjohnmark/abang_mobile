-- Debug script to check location data
-- Run this to see what location data exists in the database

-- Check driver locations
SELECT 
  'driver_locations' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN is_visible = true THEN 1 END) as visible_records,
  COUNT(CASE WHEN latitude IS NOT NULL AND longitude IS NOT NULL THEN 1 END) as with_coordinates
FROM public.driver_locations;

-- Check passenger locations
SELECT 
  'passenger_locations' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN is_visible = true THEN 1 END) as visible_records,
  COUNT(CASE WHEN latitude IS NOT NULL AND longitude IS NOT NULL THEN 1 END) as with_coordinates
FROM public.passenger_locations;

-- Sample driver locations data
SELECT 
  dl.user_id,
  p.full_name,
  p.role,
  dl.latitude,
  dl.longitude,
  dl.is_visible,
  dl.updated_at,
  dl.trip_id,
  dl.vehicle_id
FROM public.driver_locations dl
LEFT JOIN public.profiles p ON dl.user_id = p.id
ORDER BY dl.updated_at DESC
LIMIT 5;

-- Sample passenger locations data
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
ORDER BY pl.updated_at DESC
LIMIT 5;

-- Check if users have profiles
SELECT 
  u.id,
  u.email,
  p.role,
  p.full_name
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
WHERE p.role IN ('driver', 'passenger')
ORDER BY p.role, p.full_name;
