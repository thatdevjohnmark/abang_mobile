-- Fix locations table constraints and routes table
-- Run this in your Supabase SQL editor

-- 1. Check current locations table constraints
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

-- 2. Add unique constraint on user_id for locations table
-- This allows ON CONFLICT to work properly
ALTER TABLE public.locations 
ADD CONSTRAINT locations_user_id_unique UNIQUE (user_id);

-- 3. Check if routes table has operator_id column
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'routes' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Add operator_id column to routes table if it doesn't exist
ALTER TABLE public.routes 
ADD COLUMN IF NOT EXISTS operator_id UUID REFERENCES public.users(id);

-- 5. Verify the changes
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

-- 6. Check routes table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'routes' 
AND table_schema = 'public'
ORDER BY ordinal_position;
