-- Fix passenger location sharing functionality
-- This script ensures the location tables exist and have proper RLS policies

-- ======================
-- CREATE LOCATION TABLES IF NOT EXISTS
-- ======================

-- Driver locations table
CREATE TABLE IF NOT EXISTS public.driver_locations (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_visible BOOLEAN DEFAULT true
);

-- Passenger locations table
CREATE TABLE IF NOT EXISTS public.passenger_locations (
  passenger_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_visible BOOLEAN DEFAULT true
);

-- ======================
-- CREATE INDEXES FOR PERFORMANCE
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
-- ENABLE ROW LEVEL SECURITY
-- ======================

ALTER TABLE public.driver_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passenger_locations ENABLE ROW LEVEL SECURITY;

-- ======================
-- DROP EXISTING POLICIES (if any)
-- ======================

DROP POLICY IF EXISTS "Drivers can view all driver locations" ON public.driver_locations;
DROP POLICY IF EXISTS "Drivers can update their own location" ON public.driver_locations;
DROP POLICY IF EXISTS "Passengers can view all passenger locations" ON public.passenger_locations;
DROP POLICY IF EXISTS "Passengers can update their own location" ON public.passenger_locations;
DROP POLICY IF EXISTS "Everyone can view visible locations" ON public.driver_locations;
DROP POLICY IF EXISTS "Everyone can view visible passenger locations" ON public.passenger_locations;

-- ======================
-- CREATE NEW RLS POLICIES
-- ======================

-- Driver locations policies
CREATE POLICY "Everyone can view visible driver locations" ON public.driver_locations
FOR SELECT USING (is_visible = true);

CREATE POLICY "Drivers can update their own location" ON public.driver_locations
FOR ALL USING (user_id = auth.uid());

-- Passenger locations policies
CREATE POLICY "Everyone can view visible passenger locations" ON public.passenger_locations
FOR SELECT USING (is_visible = true);

CREATE POLICY "Passengers can update their own location" ON public.passenger_locations
FOR ALL USING (passenger_id = auth.uid());

-- ======================
-- VERIFY POLICIES
-- ======================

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
