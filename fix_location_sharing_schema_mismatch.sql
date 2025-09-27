-- Fix Location Sharing Schema Mismatch
-- This script addresses the differences between the current database schema and the updated schema provided

-- ======================
-- UPDATE DRIVER_LOCATIONS TABLE
-- ======================

-- Add missing columns to driver_locations table
ALTER TABLE public.driver_locations 
ADD COLUMN IF NOT EXISTS trip_id UUID REFERENCES public.trips(id),
ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);

-- Create indexes for new columns
CREATE INDEX IF NOT EXISTS idx_driver_locations_trip_id 
ON public.driver_locations (trip_id);

CREATE INDEX IF NOT EXISTS idx_driver_locations_vehicle_id 
ON public.driver_locations (vehicle_id);

-- ======================
-- UPDATE PASSENGER_LOCATIONS TABLE
-- ======================

-- The passenger_locations table structure looks correct based on the provided schema
-- No changes needed for passenger_locations

-- ======================
-- VERIFY AND UPDATE RLS POLICIES
-- ======================

-- Drop existing policies that might be conflicting
DROP POLICY IF EXISTS "Everyone can view visible driver locations" ON public.driver_locations;
DROP POLICY IF EXISTS "Drivers can update their own location" ON public.driver_locations;
DROP POLICY IF EXISTS "Everyone can view visible passenger locations" ON public.passenger_locations;
DROP POLICY IF EXISTS "Passengers can update their own location" ON public.passenger_locations;

-- Create updated RLS policies for driver_locations
CREATE POLICY "Everyone can view visible driver locations" ON public.driver_locations
FOR SELECT USING (is_visible = true);

CREATE POLICY "Drivers can update their own location" ON public.driver_locations
FOR ALL USING (user_id = auth.uid());

-- Create updated RLS policies for passenger_locations
CREATE POLICY "Everyone can view visible passenger locations" ON public.passenger_locations
FOR SELECT USING (is_visible = true);

CREATE POLICY "Passengers can update their own location" ON public.passenger_locations
FOR ALL USING (passenger_id = auth.uid());

-- ======================
-- ADD MISSING FOREIGN KEY CONSTRAINTS
-- ======================

-- Add foreign key constraints if they don't exist
DO $$ 
BEGIN
    -- Check if trip_id foreign key exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'driver_locations_trip_id_fkey' 
        AND table_name = 'driver_locations'
    ) THEN
        ALTER TABLE public.driver_locations 
        ADD CONSTRAINT driver_locations_trip_id_fkey 
        FOREIGN KEY (trip_id) REFERENCES public.trips(id);
    END IF;

    -- Check if vehicle_id foreign key exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'driver_locations_vehicle_id_fkey' 
        AND table_name = 'driver_locations'
    ) THEN
        ALTER TABLE public.driver_locations 
        ADD CONSTRAINT driver_locations_vehicle_id_fkey 
        FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id);
    END IF;
END $$;

-- ======================
-- VERIFY SCHEMA
-- ======================

-- Check the current structure of driver_locations
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'driver_locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check the current structure of passenger_locations
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'passenger_locations' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check RLS policies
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
WHERE tablename IN ('driver_locations', 'passenger_locations')
ORDER BY tablename, policyname;

SELECT 'Location sharing schema mismatch fix completed!' as message;
