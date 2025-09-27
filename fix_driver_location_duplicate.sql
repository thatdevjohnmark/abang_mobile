-- Fix duplicate driver location records
-- Run this in your Supabase SQL editor

-- 1. Check for duplicate user_ids in locations table
SELECT 
  user_id, 
  COUNT(*) as duplicate_count,
  array_agg(id) as location_ids,
  array_agg(trip_id) as trip_ids
FROM public.locations 
GROUP BY user_id 
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC;

-- 2. Delete all location records for the driver to start fresh
DELETE FROM public.locations 
WHERE user_id = '0340accd-07cf-418a-810d-ba3e05378983';

-- 3. Verify the driver has no location records
SELECT 
  l.id,
  l.trip_id,
  l.user_id,
  l.latitude,
  l.longitude,
  l.recorded_at
FROM locations l
WHERE l.user_id = '0340accd-07cf-418a-810d-ba3e05378983';

-- 4. Check if there are any other duplicates
SELECT 
  user_id, 
  COUNT(*) as count
FROM public.locations 
GROUP BY user_id 
HAVING COUNT(*) > 1;
