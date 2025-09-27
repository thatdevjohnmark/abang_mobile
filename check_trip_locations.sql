-- Check if trips have location data
-- This will help understand the location tracking structure

-- Check 1: Basic trip information
SELECT 
  'trips' as table_name,
  COUNT(*) as total_trips,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_trips,
  COUNT(CASE WHEN started_at IS NOT NULL THEN 1 END) as started_trips
FROM public.trips;

-- Check 2: Location data for trips
SELECT 
  'locations' as table_name,
  COUNT(*) as total_location_records,
  COUNT(DISTINCT trip_id) as trips_with_locations,
  COUNT(CASE WHEN recorded_at > NOW() - INTERVAL '1 hour' THEN 1 END) as recent_locations
FROM public.locations;

-- Check 3: Driver locations (current driver positions)
SELECT 
  'driver_locations' as table_name,
  COUNT(*) as total_driver_locations,
  COUNT(CASE WHEN is_visible = true THEN 1 END) as visible_driver_locations,
  COUNT(CASE WHEN trip_id IS NOT NULL THEN 1 END) as drivers_with_trips
FROM public.driver_locations;

-- Check 4: Passenger locations (current passenger positions)
SELECT 
  'passenger_locations' as table_name,
  COUNT(*) as total_passenger_locations,
  COUNT(CASE WHEN is_visible = true THEN 1 END) as visible_passenger_locations
FROM public.passenger_locations;

-- Check 5: Sample trip with location data
SELECT 
  t.id as trip_id,
  t.status,
  t.started_at,
  t.speed,
  t.onboard_passengers,
  v.plate_number,
  p.full_name as driver_name,
  dl.latitude as driver_current_lat,
  dl.longitude as driver_current_lng,
  dl.updated_at as driver_location_updated,
  COUNT(l.id) as location_history_count
FROM public.trips t
LEFT JOIN public.vehicles v ON t.vehicle_id = v.id
LEFT JOIN public.profiles p ON t.driver_id = p.id
LEFT JOIN public.driver_locations dl ON t.driver_id = dl.user_id
LEFT JOIN public.locations l ON t.id = l.trip_id
GROUP BY t.id, t.status, t.started_at, t.speed, t.onboard_passengers, 
         v.plate_number, p.full_name, dl.latitude, dl.longitude, dl.updated_at
ORDER BY t.started_at DESC
LIMIT 5;

-- Check 6: Recent location updates
SELECT 
  l.trip_id,
  l.latitude,
  l.longitude,
  l.recorded_at,
  t.status as trip_status,
  v.plate_number
FROM public.locations l
JOIN public.trips t ON l.trip_id = t.id
JOIN public.vehicles v ON l.vehicle_id = v.id
ORDER BY l.recorded_at DESC
LIMIT 10;
