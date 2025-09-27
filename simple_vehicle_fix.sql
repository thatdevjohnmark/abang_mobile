-- Simple fix: Just allow passengers to see vehicles that are in use
-- Run this in your Supabase SQL editor

-- 1. Drop all existing passenger policies on vehicles
DROP POLICY IF EXISTS "Passengers can view available vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Passengers can view vehicles on active trips" ON public.vehicles;
DROP POLICY IF EXISTS "Passengers can view vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Passengers can view vehicles with function" ON public.vehicles;

-- 2. Create a simple policy that allows passengers to see vehicles
CREATE POLICY "Passengers can view vehicles simple" ON public.vehicles
FOR SELECT
TO public
USING (
  (get_user_role() = 'passenger'::text) AND is_visible = true
);

-- 3. Make sure the vehicle for the active trip is visible
UPDATE vehicles 
SET is_visible = true
WHERE id IN (
  SELECT DISTINCT vehicle_id 
  FROM trips 
  WHERE status = 'active' 
  AND vehicle_id IS NOT NULL
);

-- 4. Verify the fix
SELECT 
  t.id as trip_id,
  t.vehicle_id,
  v.plate_number,
  v.status,
  v.is_visible
FROM trips t
LEFT JOIN vehicles v ON t.vehicle_id = v.id
WHERE t.status = 'active';
