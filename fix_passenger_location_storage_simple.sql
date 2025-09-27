-- Simple fix for passenger location storage in normalized database
-- Run this in your Supabase SQL editor

-- 1. Check current locations table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Make trip_id and vehicle_id nullable for passenger locations
ALTER TABLE public.locations 
ALTER COLUMN trip_id DROP NOT NULL;

ALTER TABLE public.locations 
ALTER COLUMN vehicle_id DROP NOT NULL;

-- 3. Add an is_visible column to track visibility
ALTER TABLE public.locations 
ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT true;

-- 4. Update RLS policies to allow users to manage their own locations
DROP POLICY IF EXISTS "Drivers can manage their own location" ON public.locations;
DROP POLICY IF EXISTS "Users can manage their own location" ON public.locations;

CREATE POLICY "Users can manage their own location" ON public.locations
FOR ALL
TO public
USING (user_id = auth.uid());

-- 5. Create a policy for drivers to see passenger locations
DROP POLICY IF EXISTS "Drivers can view passenger locations" ON public.locations;

CREATE POLICY "Drivers can view passenger locations" ON public.locations
FOR SELECT
TO public
USING (
  -- Can see passenger locations (trip_id is null) that are visible
  (trip_id IS NULL AND is_visible = true) OR
  -- Can see their own location
  (user_id = auth.uid())
);

-- 6. Create a policy for passengers to see driver locations (trip locations)
DROP POLICY IF EXISTS "Passengers can view driver locations" ON public.locations;

CREATE POLICY "Passengers can view driver locations" ON public.locations
FOR SELECT
TO public
USING (
  -- Can see driver locations (trip_id is not null)
  (trip_id IS NOT NULL) OR
  -- Can see their own location
  (user_id = auth.uid())
);

-- 7. Verify the changes
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 8. Check the new policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies 
WHERE tablename = 'locations' 
ORDER BY policyname;
