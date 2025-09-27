-- Create RLS Policies for Normalized Locations Table (Simple Version)
-- This version doesn't use custom functions

-- ======================
-- ENABLE RLS ON LOCATIONS TABLE
-- ======================

ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

-- ======================
-- DROP EXISTING POLICIES (if any)
-- ======================

DROP POLICY IF EXISTS "Everyone can view locations" ON public.locations;
DROP POLICY IF EXISTS "Drivers can insert their own locations" ON public.locations;
DROP POLICY IF EXISTS "Users can view trip locations" ON public.locations;

-- ======================
-- CREATE SIMPLE POLICIES
-- ======================

-- Everyone can view location data (for trip tracking)
CREATE POLICY "Everyone can view locations" ON public.locations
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

-- Users can view locations for trips they're involved in
CREATE POLICY "Users can view trip locations" ON public.locations
FOR SELECT USING (
  -- Drivers can see their own trip locations
  (user_id = auth.uid()) OR
  -- Passengers can see locations for trips they're on
  (trip_id IN (
    SELECT pt.trip_id 
    FROM public.passenger_trips pt 
    WHERE pt.passenger_id = auth.uid()
  )) OR
  -- Admins and operators can see all locations
  (EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role IN ('admin', 'operator')
  ))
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
