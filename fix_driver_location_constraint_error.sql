-- Fix driver location constraint error
-- This script addresses the null latitude/longitude constraint violation

-- ======================
-- OPTION 1: Make latitude/longitude nullable (Recommended)
-- ======================

-- Allow latitude and longitude to be nullable for driver_locations
ALTER TABLE public.driver_locations 
ALTER COLUMN latitude DROP NOT NULL;

ALTER TABLE public.driver_locations 
ALTER COLUMN longitude DROP NOT NULL;

-- Allow latitude and longitude to be nullable for passenger_locations
ALTER TABLE public.passenger_locations 
ALTER COLUMN latitude DROP NOT NULL;

ALTER TABLE public.passenger_locations 
ALTER COLUMN longitude DROP NOT NULL;

-- ======================
-- OPTION 2: Add default values (Alternative approach)
-- ======================

-- If you prefer to keep NOT NULL constraints, you can add default values
-- ALTER TABLE public.driver_locations 
-- ALTER COLUMN latitude SET DEFAULT 0.0;

-- ALTER TABLE public.driver_locations 
-- ALTER COLUMN longitude SET DEFAULT 0.0;

-- ALTER TABLE public.passenger_locations 
-- ALTER COLUMN latitude SET DEFAULT 0.0;

-- ALTER TABLE public.passenger_locations 
-- ALTER COLUMN longitude SET DEFAULT 0.0;

-- ======================
-- UPDATE EXISTING NULL VALUES
-- ======================

-- Update any existing null values to 0.0 (if using default approach)
-- UPDATE public.driver_locations 
-- SET latitude = 0.0, longitude = 0.0 
-- WHERE latitude IS NULL OR longitude IS NULL;

-- UPDATE public.passenger_locations 
-- SET latitude = 0.0, longitude = 0.0 
-- WHERE latitude IS NULL OR longitude IS NULL;

-- ======================
-- ADD COMMENTS FOR CLARITY
-- ======================

COMMENT ON COLUMN public.driver_locations.latitude IS 'Driver latitude coordinate. Can be null if location not yet set.';
COMMENT ON COLUMN public.driver_locations.longitude IS 'Driver longitude coordinate. Can be null if location not yet set.';
COMMENT ON COLUMN public.passenger_locations.latitude IS 'Passenger latitude coordinate. Can be null if location not yet set.';
COMMENT ON COLUMN public.passenger_locations.longitude IS 'Passenger longitude coordinate. Can be null if location not yet set.';
