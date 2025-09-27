-- Fix Driver Location RLS Policies
-- Ensure drivers can properly update their locations

-- ======================
-- DROP EXISTING POLICIES
-- ======================

-- Drop existing driver location policies
DROP POLICY IF EXISTS "Everyone can view visible driver locations" ON public.driver_locations;
DROP POLICY IF EXISTS "Drivers can update their own location" ON public.driver_locations;

-- ======================
-- CREATE FIXED POLICIES
-- ======================

-- Everyone can view visible driver locations
CREATE POLICY "Everyone can view visible driver locations" ON public.driver_locations
FOR SELECT USING (is_visible = true);

-- Drivers can insert, update, and delete their own location
CREATE POLICY "Drivers can manage their own location" ON public.driver_locations
FOR ALL USING (user_id = auth.uid());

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
WHERE tablename = 'driver_locations'
ORDER BY policyname;
  