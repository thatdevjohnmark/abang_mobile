-- Fix Driver and Passenger Visibility Issue
-- Make sure drivers and passengers can see each other

-- ======================
-- DROP EXISTING POLICIES
-- ======================

-- Drop all existing policies
DROP POLICY IF EXISTS "Everyone can view visible driver locations" ON public.driver_locations;
DROP POLICY IF EXISTS "Drivers can update their own location" ON public.driver_locations;
DROP POLICY IF EXISTS "Drivers can view visible passenger locations" ON public.passenger_locations;
DROP POLICY IF EXISTS "Passengers can update their own location" ON public.passenger_locations;

-- ======================
-- CREATE SIMPLIFIED POLICIES
-- ======================

-- Driver locations: Everyone can view visible driver locations
CREATE POLICY "Everyone can view visible driver locations" ON public.driver_locations
FOR SELECT USING (is_visible = true);

-- Driver locations: Drivers can update their own location
CREATE POLICY "Drivers can update their own location" ON public.driver_locations
FOR ALL USING (user_id = auth.uid());

-- Passenger locations: Everyone can view visible passenger locations
CREATE POLICY "Everyone can view visible passenger locations" ON public.passenger_locations
FOR SELECT USING (is_visible = true);

-- Passenger locations: Passengers can update their own location
CREATE POLICY "Passengers can update their own location" ON public.passenger_locations
FOR ALL USING (passenger_id = auth.uid());

-- ======================
-- VERIFY POLICIES
-- ======================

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
WHERE tablename IN ('driver_locations', 'passenger_locations')
ORDER BY tablename, policyname;
