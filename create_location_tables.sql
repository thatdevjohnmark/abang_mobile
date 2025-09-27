-- Create location tracking tables for real-time location sharing
-- This script creates the driver_locations and passenger_locations tables

-- ======================
-- DRIVER LOCATIONS TABLE
-- ======================
CREATE TABLE IF NOT EXISTS public.driver_locations (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_visible BOOLEAN DEFAULT true
);

-- ======================
-- PASSENGER LOCATIONS TABLE  
-- ======================
CREATE TABLE IF NOT EXISTS public.passenger_locations (
  passenger_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_visible BOOLEAN DEFAULT true
);

-- ======================
-- INDEXES FOR PERFORMANCE
-- ======================

-- Driver locations indexes
CREATE INDEX IF NOT EXISTS idx_driver_locations_visible 
ON public.driver_locations (is_visible) 
WHERE is_visible = true;

CREATE INDEX IF NOT EXISTS idx_driver_locations_updated_at 
ON public.driver_locations (updated_at);

-- Passenger locations indexes
CREATE INDEX IF NOT EXISTS idx_passenger_locations_visible 
ON public.passenger_locations (is_visible) 
WHERE is_visible = true;

CREATE INDEX IF NOT EXISTS idx_passenger_locations_updated_at 
ON public.passenger_locations (updated_at);

-- ======================
-- ROW LEVEL SECURITY (RLS)
-- ======================

-- Enable RLS on location tables
ALTER TABLE public.driver_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passenger_locations ENABLE ROW LEVEL SECURITY;

-- Driver locations policies
CREATE POLICY "Drivers can view all driver locations" ON public.driver_locations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE users.id = auth.uid() 
      AND users.role = 'driver'
    )
  );

CREATE POLICY "Drivers can update their own location" ON public.driver_locations
  FOR ALL USING (user_id = auth.uid());

-- Passenger locations policies  
CREATE POLICY "Passengers can view all passenger locations" ON public.passenger_locations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE users.id = auth.uid() 
      AND users.role = 'passenger'
    )
  );

CREATE POLICY "Passengers can update their own location" ON public.passenger_locations
  FOR ALL USING (passenger_id = auth.uid());

-- ======================
-- CLEANUP FUNCTION
-- ======================

-- Function to clean up old location records (older than 24 hours)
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

-- ======================
-- COMMENTS
-- ======================

COMMENT ON TABLE public.driver_locations IS 'Real-time location tracking for drivers';
COMMENT ON TABLE public.passenger_locations IS 'Real-time location tracking for passengers';

COMMENT ON COLUMN public.driver_locations.user_id IS 'References users.id - the driver';
COMMENT ON COLUMN public.driver_locations.latitude IS 'Current latitude coordinate';
COMMENT ON COLUMN public.driver_locations.longitude IS 'Current longitude coordinate';
COMMENT ON COLUMN public.driver_locations.updated_at IS 'Last location update timestamp';
COMMENT ON COLUMN public.driver_locations.is_visible IS 'Whether location is visible to others';

COMMENT ON COLUMN public.passenger_locations.passenger_id IS 'References users.id - the passenger';
COMMENT ON COLUMN public.passenger_locations.latitude IS 'Current latitude coordinate';
COMMENT ON COLUMN public.passenger_locations.longitude IS 'Current longitude coordinate';
COMMENT ON COLUMN public.passenger_locations.updated_at IS 'Last location update timestamp';
COMMENT ON COLUMN public.passenger_locations.is_visible IS 'Whether location is visible to others';
