-- Debug why passenger can't see trip locations
-- Run this in your Supabase SQL editor

-- 1. Check the active trip that passenger should see
SELECT 
  t.id as trip_id,
  t.status,
  t.vehicle_id,
  t.driver_id,
  t.route_id,
  t.started_at,
  v.plate_number,
  v.body_number,
  d.full_name as driver_name,
  r.full_route_name
FROM trips t
LEFT JOIN vehicles v ON t.vehicle_id = v.id
LEFT JOIN users d ON t.driver_id = d.id
LEFT JOIN routes r ON t.route_id = r.id
WHERE t.status = 'active'
ORDER BY t.started_at DESC;

-- 2. Check if there are any locations for this trip
SELECT 
  l.id,
  l.trip_id,
  l.vehicle_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name as user_name
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
WHERE l.trip_id IN (
  SELECT id FROM trips WHERE status = 'active'
)
ORDER BY l.recorded_at DESC;

-- 3. Check if the driver has any location data
SELECT 
  l.id,
  l.trip_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  u.full_name,
  u.role
FROM locations l
LEFT JOIN users u ON l.user_id = u.id
WHERE u.role = 'driver'
ORDER BY l.recorded_at DESC
LIMIT 5;

-- 4. Check the specific driver from the trip
SELECT 
  u.id,
  u.full_name,
  u.role,
  u.driver_status
FROM users u
WHERE u.id = '0340accd-07cf-418a-810d-ba3e05378983';
