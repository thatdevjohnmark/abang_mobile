-- Clean Locations RLS Policies
-- Remove conflicting policies and create a single, clear policy

-- ======================
-- DROP ALL EXISTING POLICIES
-- ======================

DROP POLICY IF EXISTS "Admins can manage all locations" ON public.locations;
DROP POLICY IF EXISTS "Drivers can insert their own locations" ON public.locations;
DROP POLICY IF EXISTS "Drivers can manage their trip locations" ON public.locations;
DROP POLICY IF EXISTS "Everyone can view locations" ON public.locations;
DROP POLICY IF EXISTS "Users can view trip locations" ON public.locations;

-- ======================
-- CREATE SINGLE CLEAR POLICY
-- ======================

-- Single policy: Everyone can view all locations, only drivers can insert
CREATE POLICY "locations_access_policy" ON public.locations
FOR ALL USING (
  -- For SELECT: Everyone can view all locations
  true
) WITH CHECK (
  -- For INSERT/UPDATE/DELETE: Only drivers can modify
  EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role = 'driver'
  )
);

-- ======================
-- VERIFY POLICY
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
-- TEST ACCESS
-- ======================

-- Test if we can see location data
SELECT 
  COUNT(*) as total_locations,
  COUNT(DISTINCT trip_id) as trips_with_locations,
  COUNT(DISTINCT user_id) as drivers_with_locations
FROM public.locations;
