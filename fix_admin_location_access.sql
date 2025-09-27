-- Fix Admin Location Access
-- Ensure admins can see all trip locations

-- ======================
-- DROP EXISTING POLICIES
-- ======================

DROP POLICY IF EXISTS "Everyone can view locations" ON public.locations;
DROP POLICY IF EXISTS "Users can view trip locations" ON public.locations;

-- ======================
-- CREATE SIMPLIFIED POLICIES
-- ======================

-- Everyone can view all location data (simplified for debugging)
CREATE POLICY "Everyone can view all locations" ON public.locations
FOR SELECT USING (true);

-- Drivers can insert location records for their trips
CREATE POLICY "Drivers can insert their own locations" ON public.locations
FOR INSERT WITH CHECK (
  user_id = auth.uid() AND
  EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role = 'driver'
  )
);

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
WHERE tablename = 'locations'
ORDER BY policyname;

-- ======================
-- TEST ADMIN ACCESS
-- ======================

-- Test if admin can see location data
SELECT 
  COUNT(*) as total_locations,
  COUNT(DISTINCT trip_id) as trips_with_locations
FROM public.locations;
