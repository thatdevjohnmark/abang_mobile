-- Debug why only 1 driver shows when there are 2 active trips (FIXED)
-- Run this in your Supabase SQL editor

-- 1. Check all active trips
SELECT 
  t.id as trip_id,
  t.status,
  t.driver_id,
  t.started_at,
  d.full_name as driver_name,
  v.plate_number,
  r.full_route_name
FROM trips t
LEFT JOIN users d ON t.driver_id = d.id
LEFT JOIN vehicles v ON t.vehicle_id = v.id
LEFT JOIN routes r ON t.route_id = r.id
WHERE t.status = 'active'
ORDER BY t.started_at DESC;

-- 2. Check location data for each active trip
SELECT 
  l.id,
  l.trip_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name as driver_name,
  t.status as trip_status
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
LEFT JOIN trips t ON l.trip_id = t.id
WHERE t.status = 'active'
ORDER BY l.recorded_at DESC;

-- 3. Check if drivers have location tracking enabled
SELECT 
  u.id,
  u.full_name,
  u.role,
  u.driver_status,
  COUNT(l.id) as location_records
FROM users u
LEFT JOIN locations l ON u.id = l.user_id
WHERE u.role = 'driver'
GROUP BY u.id, u.full_name, u.role, u.driver_status
ORDER BY location_records DESC;

-- 4. Check the latest location for each driver
SELECT DISTINCT ON (l.user_id)
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name,
  t.status as trip_status
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
LEFT JOIN trips t ON l.trip_id = t.id
WHERE u.role = 'driver'
ORDER BY l.user_id, l.recorded_at DESC;
