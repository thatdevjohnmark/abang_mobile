-- Fix RLS policy for passengers to view active trips and track trip locations
-- This allows passengers to see active trips and track their locations

-- Add RLS policy for passengers to view active trips
CREATE POLICY "Passengers can view active trips" ON public.trips
FOR SELECT
TO public
USING (
  -- Allow passengers to see all active trips
  status = 'active'
);

-- Add RLS policy for passengers to view trip locations
CREATE POLICY "Passengers can view trip locations" ON public.locations
FOR SELECT
TO public
USING (
  -- Allow passengers to view locations for active trips
  EXISTS (
    SELECT 1 FROM public.trips 
    WHERE trips.id = locations.trip_id 
    AND trips.status = 'active'
  )
);

-- Optional: Also allow passengers to view their own trip history
CREATE POLICY "Passengers can view their own trips" ON public.trips
FOR SELECT
TO public
USING (
  -- This would require a passenger_trips table to link passengers to trips
  -- For now, we'll just allow viewing active trips
  status = 'active'
);

-- Verify the policies were created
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
WHERE tablename = 'trips'
ORDER BY policyname;
