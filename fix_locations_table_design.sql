-- Fix locations table design to handle multiple drivers at same location
-- Run this in your Supabase SQL editor

-- 1. Remove the problematic unique constraint
ALTER TABLE public.locations DROP CONSTRAINT IF EXISTS locations_user_id_unique;

-- 2. Create a performance index instead
CREATE INDEX IF NOT EXISTS idx_locations_user_id_recorded_at 
ON public.locations(user_id, recorded_at DESC);

-- 3. Create an index for trip-based queries
CREATE INDEX IF NOT EXISTS idx_locations_trip_id_recorded_at 
ON public.locations(trip_id, recorded_at DESC);

-- 4. Verify the changes
SELECT 
    tc.constraint_name, 
    tc.constraint_type,
    kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'locations' 
    AND tc.table_schema = 'public'
ORDER BY tc.constraint_type, kcu.ordinal_position;

-- 5. Check the new indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'locations' 
AND schemaname = 'public';
