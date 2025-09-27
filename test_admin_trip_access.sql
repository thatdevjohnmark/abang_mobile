-- Test Admin Access to Trip Locations
-- Run this as an admin user to verify access

-- 1. Test if admin can see trips
SELECT 
  t.id,
  t.status,
  t.onboard_passengers,
  d.full_name as driver_name,
  v.plate_number,
  r.full_route_name
FROM trips t
JOIN users d ON t.driver_id = d.id
JOIN vehicles v ON t.vehicle_id = v.id
LEFT JOIN routes r ON t.route_id = r.id
WHERE t.status = 'active'
LIMIT 5;

-- 2. Test if admin can see locations for those trips
SELECT 
  l.id,
  l.trip_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  t.status as trip_status
FROM locations l
JOIN trips t ON l.trip_id = t.id
WHERE t.status = 'active'
ORDER BY l.recorded_at DESC
LIMIT 10;

-- 3. Test if admin can see the latest location for each active trip
SELECT 
  t.id as trip_id,
  t.status,
  d.full_name as driver_name,
  v.plate_number,
  l.latitude,
  l.longitude,
  l.recorded_at
FROM trips t
JOIN users d ON t.driver_id = d.id
JOIN vehicles v ON t.vehicle_id = v.id
LEFT JOIN LATERAL (
  SELECT latitude, longitude, recorded_at
  FROM locations
  WHERE trip_id = t.id
  ORDER BY recorded_at DESC
  LIMIT 1
) l ON true
WHERE t.status = 'active'
ORDER BY l.recorded_at DESC;
