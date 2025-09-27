-- Update location tables to include is_visible flag
-- This script adds the is_visible column to both driver_locations and passenger_locations tables

-- Add is_visible column to driver_locations table
ALTER TABLE public.driver_locations 
ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT true;

-- Add is_visible column to passenger_locations table  
ALTER TABLE public.passenger_locations 
ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT true;

-- Create indexes for better performance on location queries
CREATE INDEX IF NOT EXISTS idx_driver_locations_visible 
ON public.driver_locations (is_visible) 
WHERE is_visible = true;

CREATE INDEX IF NOT EXISTS idx_passenger_locations_visible 
ON public.passenger_locations (is_visible) 
WHERE is_visible = true;

-- Create indexes for updated_at for efficient cleanup of old locations
CREATE INDEX IF NOT EXISTS idx_driver_locations_updated_at 
ON public.driver_locations (updated_at);

CREATE INDEX IF NOT EXISTS idx_passenger_locations_updated_at 
ON public.passenger_locations (updated_at);

-- Optional: Create a function to clean up old location records (older than 24 hours)
CREATE OR REPLACE FUNCTION cleanup_old_locations()
RETURNS void AS $$
BEGIN
  -- Delete driver locations older than 24 hours
  DELETE FROM public.driver_locations 
  WHERE updated_at < NOW() - INTERVAL '24 hours';
  
  -- Delete passenger locations older than 24 hours
  DELETE FROM public.passenger_locations 
  WHERE updated_at < NOW() - INTERVAL '24 hours';
  
  RAISE NOTICE 'Cleaned up old location records';
END;
$$ LANGUAGE plpgsql;

-- Optional: Create a scheduled job to run cleanup daily (requires pg_cron extension)
-- SELECT cron.schedule('cleanup-locations', '0 2 * * *', 'SELECT cleanup_old_locations();');
