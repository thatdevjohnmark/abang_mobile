-- Create RLS Policies for Normalized Locations Table
-- This script creates the necessary RLS policies for the new locations table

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
-- CREATE HELPFUL FUNCTIONS FIRST
-- ======================

-- Function to check if user is a driver
CREATE OR REPLACE FUNCTION public.is_driver()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role = 'driver'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is an operator
CREATE OR REPLACE FUNCTION public.is_operator()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role = 'operator'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ======================
-- CREATE NEW POLICIES (AFTER FUNCTIONS)
-- ======================

-- Everyone can view location data (for trip tracking)
CREATE POLICY "Everyone can view locations" ON public.locations
FOR SELECT USING (true);

-- Drivers can insert location records for their trips
CREATE POLICY "Drivers can insert their own locations" ON public.locations
FOR INSERT WITH CHECK (
  user_id = auth.uid() AND
  public.is_driver()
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
  (public.is_admin() OR public.is_operator())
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
