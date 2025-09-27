-- Implement Option 2: Composite Primary Key (user_id, recorded_at)
-- Run this in your Supabase SQL editor

-- 1. Check current table structure
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Check current constraints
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

-- 3. Drop existing primary key
ALTER TABLE public.locations DROP CONSTRAINT IF EXISTS locations_pkey;

-- 4. Drop the unique constraint on user_id
ALTER TABLE public.locations DROP CONSTRAINT IF EXISTS locations_user_id_unique;

-- 5. Add composite primary key (user_id, recorded_at)
ALTER TABLE public.locations ADD PRIMARY KEY (user_id, recorded_at);

-- 6. Create additional indexes for performance
CREATE INDEX IF NOT EXISTS idx_locations_trip_id_recorded_at 
ON public.locations(trip_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_locations_vehicle_id_recorded_at 
ON public.locations(vehicle_id, recorded_at DESC);

-- 7. Verify the new structure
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

-- 8. Check the new indexes
SELECT 
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename = 'locations' 
AND schemaname = 'public';
