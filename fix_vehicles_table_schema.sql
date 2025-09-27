-- Fix vehicles table schema to add missing location columns
-- Run this in your Supabase SQL editor

-- 1. Check current vehicles table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'vehicles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Add missing location columns if they don't exist
ALTER TABLE public.vehicles 
ADD COLUMN IF NOT EXISTS current_latitude DOUBLE PRECISION;

ALTER TABLE public.vehicles 
ADD COLUMN IF NOT EXISTS current_longitude DOUBLE PRECISION;

-- 3. Verify the changes
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'vehicles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Check if there are any existing vehicles that need location data
SELECT 
  id,
  plate_number,
  current_latitude,
  current_longitude,
  status,
  is_visible
FROM public.vehicles
LIMIT 5;
