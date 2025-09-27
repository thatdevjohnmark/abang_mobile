-- Debug why passenger can't see driver locations
-- Run this in your Supabase SQL editor

-- 1. Check if driver location is being stored
SELECT 
  l.id,
  l.trip_id,
  l.vehicle_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name,
  u.role,
  t.status as trip_status
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
LEFT JOIN trips t ON l.trip_id = t.id
WHERE u.role = 'driver'
ORDER BY l.recorded_at DESC
LIMIT 5;

-- 2. Check the specific active trip and its location
SELECT 
  t.id as trip_id,
  t.status,
  t.vehicle_id,
  t.driver_id,
  t.started_at,
  v.plate_number,
  d.full_name as driver_name,
  l.latitude,
  l.longitude,
  l.recorded_at
FROM trips t
LEFT JOIN vehicles v ON t.vehicle_id = v.id
LEFT JOIN users d ON t.driver_id = d.id
LEFT JOIN locations l ON l.trip_id = t.id
WHERE t.status = 'active'
ORDER BY t.started_at DESC;

-- 3. Check RLS policies on locations table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'locations' 
ORDER BY policyname;

-- 4. Test if passenger can see locations (simulate passenger query)
-- This should return data if RLS allows it
SELECT 
  l.id,
  l.trip_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name as driver_name
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
WHERE l.trip_id IS NOT NULL  -- Only driver locations (trip locations)
ORDER BY l.recorded_at DESC
LIMIT 3;
