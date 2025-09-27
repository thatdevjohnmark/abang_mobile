-- ===============================================
-- ESSENTIAL DATABASE UPDATES FOR TRIP-LOCATION LINKING
-- ===============================================
-- This script contains only the essential updates needed

-- ===============================================
-- 1. ADD PERFORMANCE INDEXES
-- ===============================================

-- Index for faster trip-based location queries
CREATE INDEX IF NOT EXISTS idx_driver_locations_trip_id 
ON public.driver_locations(trip_id) 
WHERE trip_id IS NOT NULL;

-- Index for faster visible location queries
CREATE INDEX IF NOT EXISTS idx_driver_locations_visible 
ON public.driver_locations(is_visible, updated_at) 
WHERE is_visible = true;

-- Index for faster passenger location queries
CREATE INDEX IF NOT EXISTS idx_passenger_locations_visible 
ON public.passenger_locations(is_visible, updated_at) 
WHERE is_visible = true;

-- ===============================================
-- 2. ADD HELPFUL VIEW FOR TRIP-LOCATION QUERIES
-- ===============================================

-- View for driver locations with trip information (for passengers)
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
-- 3. UPDATE EXISTING DATA
-- ===============================================

-- Link existing driver locations to their active trips
UPDATE public.driver_locations 
SET trip_id = t.id, vehicle_id = t.vehicle_id
FROM public.trips t
WHERE driver_locations.user_id = t.driver_id 
  AND t.status = 'active'
  AND driver_locations.trip_id IS NULL;

-- ===============================================
-- 4. VERIFICATION
-- ===============================================

-- Check how many driver locations are now linked to trips
SELECT 
  COUNT(*) as linked_driver_locations,
  COUNT(CASE WHEN trip_id IS NOT NULL THEN 1 END) as with_trips,
  COUNT(CASE WHEN trip_id IS NULL THEN 1 END) as without_trips
FROM public.driver_locations
WHERE is_visible = true;
