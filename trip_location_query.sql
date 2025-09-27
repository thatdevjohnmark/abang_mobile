-- Query to get trips with their current locations from driver_locations
-- This shows how driver location serves as trip location

SELECT 
  t.id as trip_id,
  t.status,
  t.started_at,
  t.speed,
  t.onboard_passengers,
  t.start_location,
  t.end_location,
  
  -- Vehicle info
  v.plate_number,
  v.body_number,
  v.capacity,
  
  -- Driver info
  p.full_name as driver_name,
  
  -- Current trip location (from driver_locations)
  dl.latitude as current_latitude,
  dl.longitude as current_longitude,
  dl.updated_at as location_updated_at,
  dl.is_visible as location_visible,
  
  -- Route info
  r.route_code,
  r.full_route_name,
  r.origin,
  r.destination

FROM public.trips t
JOIN public.vehicles v ON t.vehicle_id = v.id
JOIN public.profiles p ON t.driver_id = p.id
LEFT JOIN public.driver_locations dl ON t.driver_id = dl.user_id
LEFT JOIN public.routes r ON t.route_id = r.id
WHERE t.status = 'active'
ORDER BY t.started_at DESC;
