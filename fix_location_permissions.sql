-- Fix Location Sharing Permissions
-- Correct the location visibility rules:
-- 1. Admin and Operator should NOT see passenger locations
-- 2. Passengers should NOT see other passengers, only drivers

-- ======================
-- DROP EXISTING POLICIES
-- ======================

-- Drop existing passenger location policies
DROP POLICY IF EXISTS "Everyone can view visible passenger locations" ON public.passenger_locations;
DROP POLICY IF EXISTS "Admins can manage all passenger locations" ON public.passenger_locations;
DROP POLICY IF EXISTS "Operators can view passenger locations" ON public.passenger_locations;
DROP POLICY IF EXISTS "Drivers can view passenger locations" ON public.passenger_locations;
DROP POLICY IF EXISTS "Passengers can view other passenger locations" ON public.passenger_locations;

-- ======================
-- CREATE CORRECTED POLICIES
-- ======================

-- Driver locations policies (keep existing - these are correct)
-- Everyone can view visible driver locations
CREATE POLICY "Everyone can view visible driver locations" ON public.driver_locations
FOR SELECT USING (is_visible = true);

-- Drivers can update their own location
CREATE POLICY "Drivers can update their own location" ON public.driver_locations
FOR ALL USING (user_id = auth.uid());

-- ======================
-- PASSENGER LOCATIONS POLICIES (CORRECTED)
-- ======================

-- Only drivers can view passenger locations (for pickup)
CREATE POLICY "Drivers can view visible passenger locations" ON public.passenger_locations
FOR SELECT USING (
  auth.is_driver() AND 
  is_visible = true
);

-- Passengers can only update their own location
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
