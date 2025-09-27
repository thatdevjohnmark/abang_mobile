-- Clean up ALL duplicate location records
-- Run this in your Supabase SQL editor

-- 1. Check for ALL duplicate user_ids in locations table
SELECT 
  user_id, 
  COUNT(*) as duplicate_count,
  array_agg(id) as location_ids,
  array_agg(trip_id) as trip_ids
FROM public.locations 
GROUP BY user_id 
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC;

-- 2. Delete ALL location records to start fresh
-- This will remove all location data and allow clean tracking
DELETE FROM public.locations;

-- 3. Verify all location records are deleted
SELECT COUNT(*) as remaining_locations FROM public.locations;

-- 4. Check if there are any other duplicates (should be 0)
SELECT 
  user_id, 
  COUNT(*) as count
FROM public.locations 
GROUP BY user_id 
HAVING COUNT(*) > 1;
