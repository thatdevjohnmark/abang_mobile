-- Fix RLS policy for vehicles to allow passengers to see vehicles on active trips
-- Run this in your Supabase SQL editor

-- 1. First, let's see the current vehicle status for the trip
SELECT 
  t.id as trip_id,
  t.vehicle_id,
  t.status as trip_status,
  v.plate_number,
  v.status as vehicle_status,
  v.is_visible,
  v.operator_id
FROM trips t
LEFT JOIN vehicles v ON t.vehicle_id = v.id
WHERE t.id = '2aab46a3-76e0-4e7d-9daa-9f617946dcc3';

-- 2. Check what vehicles are available for this operator
SELECT 
  id,
  plate_number,
  status,
  is_visible,
  operator_id,
  driver_id
FROM vehicles 
WHERE operator_id = '2c758087-2ecc-48ef-81b5-b13b4e8eedd5'
ORDER BY plate_number;

-- 3. Update the RLS policy to allow passengers to see vehicles on active trips
-- Drop the old policy
DROP POLICY IF EXISTS "Passengers can view available vehicles" ON public.vehicles;

-- Create a new policy that allows passengers to see vehicles on active trips
CREATE POLICY "Passengers can view vehicles on active trips" ON public.vehicles
FOR SELECT
TO public
USING (
  (get_user_role() = 'passenger'::text) AND (
    -- Can see available and visible vehicles
    (status = 'available'::text AND is_visible = true) OR
    -- Can see vehicles that are on active trips (even if status is 'in_use')
    (EXISTS (
      SELECT 1 FROM trips 
      WHERE trips.vehicle_id = vehicles.id 
      AND trips.status = 'active'
    ))
  )
);

-- 4. Verify the new policy
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'vehicles' 
AND policyname = 'Passengers can view vehicles on active trips';
