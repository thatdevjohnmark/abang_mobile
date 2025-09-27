-- Fix driver location sharing functionality
-- This script creates the missing location tables for real-time sharing

-- ======================
-- CREATE LOCATION TABLES IF NOT EXISTS
-- ======================

-- Driver locations table (for real-time driver location sharing)
CREATE TABLE IF NOT EXISTS public.driver_locations (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL
);

-- Passenger locations table (for real-time passenger location sharing)
CREATE TABLE IF NOT EXISTS public.passenger_locations (
  passenger_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL
);

-- ======================
-- CREATE INDEXES FOR PERFORMANCE
-- ======================

-- Driver locations indexes (no updated_at column, so no indexes needed for now)
-- CREATE INDEX IF NOT EXISTS idx_driver_locations_updated_at 
-- ON public.driver_locations (updated_at);

-- Passenger locations indexes (no updated_at column, so no indexes needed for now)
-- CREATE INDEX IF NOT EXISTS idx_passenger_locations_updated_at 
-- ON public.passenger_locations (updated_at);

-- ======================
-- DISABLE ROW LEVEL SECURITY (for development/testing)
-- ======================

ALTER TABLE public.driver_locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.passenger_locations DISABLE ROW LEVEL SECURITY;

-- ======================
-- DROP EXISTING POLICIES (if any)
-- ======================

DROP POLICY IF EXISTS "Drivers can view all driver locations" ON public.driver_locations;
DROP POLICY IF EXISTS "Drivers can update their own location" ON public.driver_locations;
DROP POLICY IF EXISTS "Passengers can view all passenger locations" ON public.passenger_locations;
DROP POLICY IF EXISTS "Passengers can update their own location" ON public.passenger_locations;
DROP POLICY IF EXISTS "Admins can view all driver locations" ON public.driver_locations;
DROP POLICY IF EXISTS "Admins can view all passenger locations" ON public.passenger_locations;

-- ======================
-- GRANT PERMISSIONS
-- ======================

-- Grant permissions to authenticated users
GRANT SELECT, INSERT, UPDATE ON public.driver_locations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.passenger_locations TO authenticated;

-- ======================
-- VERIFICATION
-- ======================

-- Check if tables exist and have data
SELECT 'driver_locations table exists' as status, COUNT(*) as record_count FROM public.driver_locations;
SELECT 'passenger_locations table exists' as status, COUNT(*) as record_count FROM public.passenger_locations;

SELECT 'Driver location sharing setup completed successfully!' as message;
