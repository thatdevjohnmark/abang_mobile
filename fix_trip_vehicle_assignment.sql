-- Fix script for trip-vehicle assignment
-- Run this in your Supabase SQL editor

-- 1. First, let's see what vehicles are available for the driver
SELECT 
  v.id as vehicle_id,
  v.plate_number,
  v.body_number,
  v.capacity,
  v.operator_id,
  v.driver_id,
  v.status,
  u.full_name as driver_name
FROM vehicles v
LEFT JOIN users u ON v.driver_id = u.id
WHERE v.operator_id = '2c758087-2ecc-48ef-81b5-b13b4e8eedd5'
ORDER BY v.plate_number;

-- 2. Check the current trip
SELECT 
  t.id,
  t.vehicle_id,
  t.driver_id,
  t.route_id,
  t.status,
  d.full_name as driver_name
FROM trips t
LEFT JOIN users d ON t.driver_id = d.id
WHERE t.id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3';

-- 3. If the trip doesn't have a vehicle_id, assign one
-- Replace 'VEHICLE_ID_HERE' with an actual vehicle ID from step 1
UPDATE trips 
SET vehicle_id = 'VEHICLE_ID_HERE'
WHERE id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3'
AND vehicle_id IS NULL;

-- 4. Verify the fix
SELECT 
  t.id,
  t.vehicle_id,
  t.driver_id,
  t.route_id,
  t.status,
  v.plate_number,
  v.body_number,
  d.full_name as driver_name
FROM trips t
LEFT JOIN vehicles v ON t.vehicle_id = v.id
LEFT JOIN users d ON t.driver_id = d.id
WHERE t.id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3';
