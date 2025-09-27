-- Fix infinite recursion in vehicles RLS policy
-- Run this in your Supabase SQL editor

-- 1. Drop the problematic policy
DROP POLICY IF EXISTS "Passengers can view vehicles on active trips" ON public.vehicles;

-- 2. Create a simpler policy that doesn't cause recursion
CREATE POLICY "Passengers can view vehicles" ON public.vehicles
FOR SELECT
TO public
USING (
  (get_user_role() = 'passenger'::text) AND (
    -- Can see available and visible vehicles
    (status = 'available'::text AND is_visible = true) OR
    -- Can see vehicles that are in use (on trips) - this is simpler and avoids recursion
    (status = 'in_use'::text AND is_visible = true)
  )
);

-- 3. Alternative approach: Create a function to check if vehicle is on active trip
-- This avoids the recursion issue
CREATE OR REPLACE FUNCTION is_vehicle_on_active_trip(vehicle_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM trips 
    WHERE trips.vehicle_id = vehicle_uuid 
    AND trips.status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Create a policy using the function (this is safer)
DROP POLICY IF EXISTS "Passengers can view vehicles" ON public.vehicles;

CREATE POLICY "Passengers can view vehicles with function" ON public.vehicles
FOR SELECT
TO public
USING (
  (get_user_role() = 'passenger'::text) AND (
    -- Can see available and visible vehicles
    (status = 'available'::text AND is_visible = true) OR
    -- Can see vehicles on active trips using the function
    (is_vehicle_on_active_trip(id) AND is_visible = true)
  )
);

-- 5. Verify the new policy
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies 
WHERE tablename = 'vehicles' 
AND policyname = 'Passengers can view vehicles with function';
