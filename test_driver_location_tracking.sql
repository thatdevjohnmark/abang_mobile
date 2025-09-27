-- Test if driver location tracking should work
-- Run this in your Supabase SQL editor

-- 1. Check the driver's active trip details
SELECT 
  t.id,
  t.driver_id,
  t.status,
  t.is_shift_active,
  t.created_at,
  u.full_name as driver_name
FROM trips t
LEFT JOIN users u ON t.driver_id = u.id
WHERE t.driver_id = '0340accd-07cf-418a-810d-ba3e05378983'
  AND t.status = 'active'
ORDER BY t.created_at DESC;

-- 2. Check if there are any location records for this driver at all
SELECT 
  l.id,
  l.trip_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  t.status as trip_status,
  t.is_shift_active
FROM locations l
LEFT JOIN trips t ON l.trip_id = t.id
WHERE l.user_id = '0340accd-07cf-418a-810d-ba3e05378983'
ORDER BY l.recorded_at DESC
LIMIT 5;
