-- Fix existing location tables by adding missing columns and relationships
-- Run this if the tables already exist but are missing columns

-- Add is_visible column to driver_locations table if it doesn't exist
ALTER TABLE public.driver_locations 
ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT true;

-- Add is_visible column to passenger_locations table if it doesn't exist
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

-- Update existing records to have is_visible = true by default
UPDATE public.driver_locations 
SET is_visible = true 
WHERE is_visible IS NULL;

UPDATE public.passenger_locations 
SET is_visible = true 
WHERE is_visible IS NULL;
