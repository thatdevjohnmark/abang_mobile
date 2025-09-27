-- Fix duplicate locations in the locations table
-- Run this in your Supabase SQL editor

-- 1. Check for duplicate user_ids in locations table
SELECT 
  user_id, 
  COUNT(*) as duplicate_count
FROM public.locations 
GROUP BY user_id 
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC;

-- 2. Keep only the most recent location for each user
-- Delete older duplicate entries
WITH latest_locations AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id 
      ORDER BY recorded_at DESC
    ) as rn
  FROM public.locations
)
DELETE FROM public.locations 
WHERE id IN (
  SELECT id 
  FROM latest_locations 
  WHERE rn > 1
);

-- 3. Verify no more duplicates
SELECT 
  user_id, 
  COUNT(*) as count
FROM public.locations 
GROUP BY user_id 
HAVING COUNT(*) > 1;

-- 4. Now add the unique constraint
ALTER TABLE public.locations 
ADD CONSTRAINT locations_user_id_unique UNIQUE (user_id);

-- 5. Verify the constraint was added
SELECT 
    tc.constraint_name, 
    tc.constraint_type,
    kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'locations' 
    AND tc.table_schema = 'public'
    AND tc.constraint_type = 'UNIQUE'
ORDER BY tc.constraint_type, kcu.ordinal_position;