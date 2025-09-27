-- Fix missing operator_id column in routes table
-- Run this in your Supabase SQL editor

-- 1. Check current routes table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'routes' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Add operator_id column to routes table if it doesn't exist
ALTER TABLE public.routes 
ADD COLUMN IF NOT EXISTS operator_id UUID REFERENCES public.users(id);

-- 3. Verify the changes
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'routes' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Check if there are any existing routes that need operator assignment
SELECT 
  id,
  route_code,
  full_route_name,
  operator_id,
  is_active
FROM public.routes
LIMIT 5;
