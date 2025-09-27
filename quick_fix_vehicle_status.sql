-- Quick fix: Update vehicle status to be visible to passengers
-- Run this in your Supabase SQL editor

-- 1. Find the vehicle for the active trip
SELECT 
  t.id as trip_id,
  t.vehicle_id,
  v.plate_number,
  v.status as current_status,
  v.is_visible
FROM trips t
LEFT JOIN vehicles v ON t.vehicle_id = v.id
WHERE t.id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3';

-- 2. Update the vehicle to be visible (if it exists)
UPDATE vehicles 
SET is_visible = true
WHERE id = (
  SELECT vehicle_id 
  FROM trips 
  WHERE id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3'
);

-- 3. Verify the update
SELECT 
  t.id as trip_id,
  t.vehicle_id,
  v.plate_number,
  v.status,
  v.is_visible
FROM trips t
LEFT JOIN vehicles v ON t.vehicle_id = v.id
WHERE t.id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3';
