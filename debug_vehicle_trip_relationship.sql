-- Debug script to check vehicle-trip relationship
-- Run this in your Supabase SQL editor

-- 1. Check if the trip has a vehicle_id
SELECT 
  id,
  vehicle_id,
  driver_id,
  route_id,
  status,
  start_location,
  end_location
FROM trips 
WHERE id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3';

-- 2. Check if the vehicle exists
SELECT 
  id,
  plate_number,
  body_number,
  capacity,
  operator_id,
  driver_id,
  status
FROM vehicles 
WHERE id = (
  SELECT vehicle_id 
  FROM trips 
  WHERE id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3'
);

-- 3. Check all vehicles for this operator
SELECT 
  id,
  plate_number,
  body_number,
  capacity,
  operator_id,
  driver_id,
  status
FROM vehicles 
WHERE operator_id = '2c758087-2ecc-48ef-81b5-b13b4e8eedd5';

-- 4. Check RLS policies on vehicles table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'vehicles';
