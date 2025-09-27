-- Check the current active trip and its location
-- Run this in your Supabase SQL editor

-- 1. Check the current active trip
SELECT 
  t.id as trip_id,
  t.status,
  t.vehicle_id,
  t.driver_id,
  t.started_at,
  v.plate_number,
  d.full_name as driver_name
FROM trips t
LEFT JOIN vehicles v ON t.vehicle_id = v.id
LEFT JOIN users d ON t.driver_id = d.id
WHERE t.status = 'active'
ORDER BY t.started_at DESC;

-- 2. Check if there's any location data for the current active trip
SELECT 
  l.id,
  l.trip_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
WHERE l.trip_id = '7f375ec6-e23d-4d18-893e-39390c1dbc51';

-- 3. Check all locations for the current driver (Max Verstappen)
SELECT 
  l.id,
  l.trip_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  t.status as trip_status
FROM locations l
LEFT JOIN trips t ON l.trip_id = t.id
WHERE l.user_id = '0340accd-07cf-418a-810d-ba3e05378983'
ORDER BY l.recorded_at DESC;
