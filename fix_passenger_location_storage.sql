-- Fix passenger location storage in normalized database
-- Run this in your Supabase SQL editor

-- 1. Check current locations table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Check if we need to modify the locations table to support passenger locations
-- The current structure requires trip_id, vehicle_id, user_id
-- For passengers, we need to handle cases where they don't have active trips

-- 3. Option A: Make trip_id and vehicle_id nullable for passenger locations
ALTER TABLE public.locations 
ALTER COLUMN trip_id DROP NOT NULL;

ALTER TABLE public.locations 
ALTER COLUMN vehicle_id DROP NOT NULL;

-- 4. Add a simpler check constraint (without subqueries)
ALTER TABLE public.locations 
ADD CONSTRAINT locations_data_integrity_check 
CHECK (
  -- Either both trip_id and vehicle_id are present (for drivers) or both are null (for passengers)
  (trip_id IS NOT NULL AND vehicle_id IS NOT NULL) OR
  (trip_id IS NULL AND vehicle_id IS NULL)
);

-- 5. Add an is_visible column to track visibility
ALTER TABLE public.locations 
ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT true;

-- 6. Update RLS policies to allow passengers to insert their own locations
DROP POLICY IF EXISTS "Drivers can manage their own location" ON public.locations;

CREATE POLICY "Users can manage their own location" ON public.locations
FOR ALL
TO public
USING (user_id = auth.uid());

-- 7. Create a policy for drivers to see passenger locations
CREATE POLICY "Drivers can view passenger locations" ON public.locations
FOR SELECT
TO public
USING (
  (user_id IN (SELECT id FROM users WHERE role = 'passenger') AND is_visible = true) OR
  (user_id = auth.uid())
);

-- 8. Verify the changes
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;
