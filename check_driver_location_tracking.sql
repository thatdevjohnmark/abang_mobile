-- Check if driver is tracking location
-- Run this in your Supabase SQL editor

-- 1. Check if driver Max Verstappen has any location data
SELECT 
  l.id,
  l.trip_id,
  l.vehicle_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name,
  u.role
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
WHERE u.full_name = 'Max Verstappen'
ORDER BY l.recorded_at DESC;

-- 2. Check all recent location entries
SELECT 
  l.id,
  l.trip_id,
  l.vehicle_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name,
  u.role
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
ORDER BY l.recorded_at DESC
LIMIT 10;

-- 3. Check if the active trip has a vehicle_id
SELECT 
  id,
  vehicle_id,
  driver_id,
  status,
  started_at
FROM trips 
WHERE status = 'active'
ORDER BY started_at DESC;
