-- ===============================================
-- DATABASE UPDATES FOR TRIP-LOCATION LINKING
-- ===============================================
-- This script updates the database to ensure proper trip-location linking
-- and adds necessary indexes for performance

-- ===============================================
-- 1. ENSURE PROPER FOREIGN KEY CONSTRAINTS
-- ===============================================

-- Check if driver_locations table exists and has proper constraints
-- If not, create it with proper structure
CREATE TABLE IF NOT EXISTS public.driver_locations (
  user_id uuid NOT NULL,
  latitude double precision,
  longitude double precision,
  updated_at timestamp with time zone DEFAULT now(),
  is_visible boolean DEFAULT true,
  trip_id uuid,
  vehicle_id uuid,
  CONSTRAINT driver_locations_pkey PRIMARY KEY (user_id),
  CONSTRAINT driver_locations_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES public.trips(id) ON DELETE SET NULL,
  CONSTRAINT driver_locations_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id) ON DELETE SET NULL,
  CONSTRAINT driver_locations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE
);

-- ===============================================
-- 2. ADD PERFORMANCE INDEXES
-- ===============================================

-- Index for faster trip-based location queries
CREATE INDEX IF NOT EXISTS idx_driver_locations_trip_id 
ON public.driver_locations(trip_id) 
WHERE trip_id IS NOT NULL;

-- Index for faster vehicle-based location queries
CREATE INDEX IF NOT EXISTS idx_driver_locations_vehicle_id 
ON public.driver_locations(vehicle_id) 
WHERE vehicle_id IS NOT NULL;

-- Index for faster visible location queries
CREATE INDEX IF NOT EXISTS idx_driver_locations_visible 
ON public.driver_locations(is_visible, updated_at) 
WHERE is_visible = true;

-- Index for faster passenger location queries
CREATE INDEX IF NOT EXISTS idx_passenger_locations_visible 
ON public.passenger_locations(is_visible, updated_at) 
WHERE is_visible = true;

-- ===============================================
-- 3. ADD TRIGGERS FOR AUTOMATIC UPDATES
-- ===============================================

-- Function to update driver_locations when trip starts
CREATE OR REPLACE FUNCTION update_driver_location_on_trip_start()
RETURNS TRIGGER AS $$
BEGIN
  -- When a trip becomes active, link it to driver location
  IF NEW.status = 'active' AND OLD.status != 'active' THEN
    UPDATE public.driver_locations 
    SET trip_id = NEW.id, vehicle_id = NEW.vehicle_id
    WHERE user_id = NEW.driver_id;
  END IF;
  
  -- When a trip ends, unlink it from driver location
  IF NEW.status IN ('completed', 'cancelled') AND OLD.status = 'active' THEN
    UPDATE public.driver_locations 
    SET trip_id = NULL, vehicle_id = NULL
    WHERE user_id = NEW.driver_id AND trip_id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for trip status changes
DROP TRIGGER IF EXISTS trigger_update_driver_location_on_trip_change ON public.trips;
CREATE TRIGGER trigger_update_driver_location_on_trip_change
  AFTER UPDATE ON public.trips
  FOR EACH ROW
  EXECUTE FUNCTION update_driver_location_on_trip_start();

-- ===============================================
-- 4. ADD HELPFUL VIEWS FOR TRIP-LOCATION QUERIES
-- ===============================================

-- View for active trips with current driver location
CREATE OR REPLACE VIEW active_trips_with_location AS
SELECT 
  t.id AS trip_id,
  t.status,
  t.onboard_passengers,
  t.speed,
  t.started_at,
  u.full_name AS driver_name,
  v.plate_number AS vehicle_plate,
  v.body_number AS vehicle_body,
  r.full_route_name AS route_name,
  r.origin,
  r.destination,
  dl.latitude AS current_latitude,
  dl.longitude AS current_longitude,
  dl.updated_at AS location_updated_at,
  dl.is_visible AS location_visible
FROM public.trips t
JOIN public.users u ON t.driver_id = u.id
JOIN public.vehicles v ON t.vehicle_id = v.id
LEFT JOIN public.routes r ON t.route_id = r.id
LEFT JOIN public.driver_locations dl ON t.driver_id = dl.user_id
WHERE t.status = 'active';

-- View for driver locations with trip information
CREATE OR REPLACE VIEW driver_locations_with_trips AS
SELECT 
  dl.user_id,
  dl.latitude,
  dl.longitude,
  dl.is_visible,
  dl.updated_at,
  dl.trip_id,
  dl.vehicle_id,
  u.full_name AS driver_name,
  u.email AS driver_email,
  t.status AS trip_status,
  t.onboard_passengers,
  t.speed,
  t.started_at,
  v.plate_number AS vehicle_plate,
  v.body_number AS vehicle_body,
  v.capacity AS vehicle_capacity,
  r.full_route_name AS route_name,
  r.origin,
  r.destination
FROM public.driver_locations dl
JOIN public.users u ON dl.user_id = u.id
LEFT JOIN public.trips t ON dl.trip_id = t.id
LEFT JOIN public.vehicles v ON dl.vehicle_id = v.id
LEFT JOIN public.routes r ON t.route_id = r.id
WHERE dl.is_visible = true;

-- ===============================================
-- 5. UPDATE EXISTING DATA (if needed)
-- ===============================================

-- Link existing driver locations to their active trips
UPDATE public.driver_locations 
SET trip_id = t.id, vehicle_id = t.vehicle_id
FROM public.trips t
WHERE driver_locations.user_id = t.driver_id 
  AND t.status = 'active'
  AND driver_locations.trip_id IS NULL;

-- ===============================================
-- 6. VERIFICATION QUERIES
-- ===============================================

-- Check the results
SELECT 
  'Driver Locations with Trips' as check_type,
  COUNT(*) as count
FROM driver_locations_with_trips
WHERE trip_id IS NOT NULL

UNION ALL

SELECT 
  'Active Trips with Location' as check_type,
  COUNT(*) as count
FROM active_trips_with_location
WHERE current_latitude IS NOT NULL

UNION ALL

SELECT 
  'Total Driver Locations' as check_type,
  COUNT(*) as count
FROM public.driver_locations
WHERE is_visible = true;
