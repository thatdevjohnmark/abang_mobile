-- Populate Database with Sample Data for Reports
-- Run this script to add realistic test data

-- First, let's add some operators
INSERT INTO public.users (id, email, password, role, full_name, phone, is_visible, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'operator1@abang.com', 'password123', 'operator', 'Juan Dela Cruz', '+639171234567', true, NOW() - INTERVAL '30 days'),
('550e8400-e29b-41d4-a716-446655440002', 'operator2@abang.com', 'password123', 'operator', 'Maria Santos', '+639171234568', true, NOW() - INTERVAL '25 days'),
('550e8400-e29b-41d4-a716-446655440003', 'operator3@abang.com', 'password123', 'operator', 'Pedro Rodriguez', '+639171234569', true, NOW() - INTERVAL '20 days');

-- Add drivers
INSERT INTO public.users (id, email, password, role, full_name, phone, is_visible, operator_id, driver_status, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440011', 'driver1@abang.com', 'password123', 'driver', 'Jose Garcia', '+639171234570', true, '550e8400-e29b-41d4-a716-446655440001', 'available', NOW() - INTERVAL '28 days'),
('550e8400-e29b-41d4-a716-446655440012', 'driver2@abang.com', 'password123', 'driver', 'Ana Lopez', '+639171234571', true, '550e8400-e29b-41d4-a716-446655440001', 'available', NOW() - INTERVAL '26 days'),
('550e8400-e29b-41d4-a716-446655440013', 'driver3@abang.com', 'password123', 'driver', 'Carlos Mendoza', '+639171234572', true, '550e8400-e29b-41d4-a716-446655440002', 'available', NOW() - INTERVAL '24 days'),
('550e8400-e29b-41d4-a716-446655440014', 'driver4@abang.com', 'password123', 'driver', 'Elena Torres', '+639171234573', true, '550e8400-e29b-41d4-a716-446655440002', 'available', NOW() - INTERVAL '22 days'),
('550e8400-e29b-41d4-a716-446655440015', 'driver5@abang.com', 'password123', 'driver', 'Miguel Ramos', '+639171234574', true, '550e8400-e29b-41d4-a716-446655440003', 'available', NOW() - INTERVAL '20 days');

-- Add passengers
INSERT INTO public.users (id, email, password, role, full_name, phone, is_visible, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440021', 'passenger1@abang.com', 'password123', 'passenger', 'Sofia Cruz', '+639171234575', true, NOW() - INTERVAL '15 days'),
('550e8400-e29b-41d4-a716-446655440022', 'passenger2@abang.com', 'password123', 'passenger', 'Luis Martinez', '+639171234576', true, NOW() - INTERVAL '12 days'),
('550e8400-e29b-41d4-a716-446655440023', 'passenger3@abang.com', 'password123', 'passenger', 'Isabella Reyes', '+639171234577', true, NOW() - INTERVAL '10 days'),
('550e8400-e29b-41d4-a716-446655440024', 'passenger4@abang.com', 'password123', 'passenger', 'Diego Flores', '+639171234578', true, NOW() - INTERVAL '8 days'),
('550e8400-e29b-41d4-a716-446655440025', 'passenger5@abang.com', 'password123', 'passenger', 'Valentina Herrera', '+639171234579', true, NOW() - INTERVAL '5 days');

-- Add vehicles
INSERT INTO public.vehicles (id, plate_number, capacity, operator_id, driver_id, status, current_latitude, current_longitude, is_visible, body_number, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440031', 'ABC-1234', 25, '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440011', 'available', 14.5995, 120.9842, true, 'B001', NOW() - INTERVAL '30 days'),
('550e8400-e29b-41d4-a716-446655440032', 'DEF-5678', 30, '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440012', 'available', 14.6042, 120.9821, true, 'B002', NOW() - INTERVAL '28 days'),
('550e8400-e29b-41d4-a716-446655440033', 'GHI-9012', 25, '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440013', 'in_use', 14.6015, 120.9855, true, 'B003', NOW() - INTERVAL '25 days'),
('550e8400-e29b-41d4-a716-446655440034', 'JKL-3456', 30, '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440014', 'available', 14.5988, 120.9833, true, 'B004', NOW() - INTERVAL '22 days'),
('550e8400-e29b-41d4-a716-446655440035', 'MNO-7890', 25, '550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440015', 'maintenance', 14.6021, 120.9815, true, 'B005', NOW() - INTERVAL '20 days');

-- Add routes
INSERT INTO public.routes (id, route_code, origin, destination, suffix, full_route_name, distance_km, estimated_duration_minutes, is_active, operator_id, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440041', 'R001', 'Manila', 'Quezon City', 'VIA EDSA', 'Manila to Quezon City VIA EDSA', 15.5, 45, true, '550e8400-e29b-41d4-a716-446655440001', NOW() - INTERVAL '30 days'),
('550e8400-e29b-41d4-a716-446655440042', 'R002', 'Makati', 'Taguig', 'VIA BGC', 'Makati to Taguig VIA BGC', 8.2, 25, true, '550e8400-e29b-41d4-a716-446655440001', NOW() - INTERVAL '28 days'),
('550e8400-e29b-41d4-a716-446655440043', 'R003', 'Pasig', 'Marikina', 'VIA ORTIGAS', 'Pasig to Marikina VIA ORTIGAS', 12.8, 35, true, '550e8400-e29b-41d4-a716-446655440002', NOW() - INTERVAL '25 days'),
('550e8400-e29b-41d4-a716-446655440044', 'R004', 'Mandaluyong', 'San Juan', 'VIA SHAW', 'Mandaluyong to San Juan VIA SHAW', 6.5, 20, true, '550e8400-e29b-41d4-a716-446655440002', NOW() - INTERVAL '22 days'),
('550e8400-e29b-41d4-a716-446655440045', 'R005', 'Caloocan', 'Valenzuela', 'VIA MCARTHUR', 'Caloocan to Valenzuela VIA MCARTHUR', 18.3, 50, true, '550e8400-e29b-41d4-a716-446655440003', NOW() - INTERVAL '20 days');

-- Add trips (last 30 days with various statuses)
INSERT INTO public.trips (id, vehicle_id, driver_id, start_location, end_location, started_at, ended_at, eta, speed, onboard_passengers, status, route_id, is_shift_active, created_at) VALUES
-- Completed trips
('550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440011', 'Manila Terminal', 'Quezon City Terminal', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour', NOW() - INTERVAL '1 hour', 25.5, 18, 'completed', '550e8400-e29b-41d4-a716-446655440041', false, NOW() - INTERVAL '2 hours'),
('550e8400-e29b-41d4-a716-446655440052', '550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440012', 'Makati Terminal', 'Taguig Terminal', NOW() - INTERVAL '4 hours', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '3 hours', 22.8, 22, 'completed', '550e8400-e29b-41d4-a716-446655440042', false, NOW() - INTERVAL '4 hours'),
('550e8400-e29b-41d4-a716-446655440053', '550e8400-e29b-41d4-a716-446655440033', '550e8400-e29b-41d4-a716-446655440013', 'Pasig Terminal', 'Marikina Terminal', NOW() - INTERVAL '6 hours', NOW() - INTERVAL '5 hours', NOW() - INTERVAL '5 hours', 28.2, 15, 'completed', '550e8400-e29b-41d4-a716-446655440043', false, NOW() - INTERVAL '6 hours'),

-- Active trips
('550e8400-e29b-41d4-a716-446655440054', '550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440014', 'Mandaluyong Terminal', 'San Juan Terminal', NOW() - INTERVAL '30 minutes', NULL, NOW() + INTERVAL '15 minutes', 20.5, 12, 'active', '550e8400-e29b-41d4-a716-446655440044', true, NOW() - INTERVAL '30 minutes'),

-- Historical trips (last 30 days)
('550e8400-e29b-41d4-a716-446655440055', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440011', 'Manila Terminal', 'Quezon City Terminal', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '45 minutes', NOW() - INTERVAL '1 day' + INTERVAL '45 minutes', 24.8, 20, 'completed', '550e8400-e29b-41d4-a716-446655440041', false, NOW() - INTERVAL '1 day'),
('550e8400-e29b-41d4-a716-446655440056', '550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440012', 'Makati Terminal', 'Taguig Terminal', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '25 minutes', NOW() - INTERVAL '2 days' + INTERVAL '25 minutes', 26.2, 25, 'completed', '550e8400-e29b-41d4-a716-446655440042', false, NOW() - INTERVAL '2 days'),
('550e8400-e29b-41d4-a716-446655440057', '550e8400-e29b-41d4-a716-446655440033', '550e8400-e29b-41d4-a716-446655440013', 'Pasig Terminal', 'Marikina Terminal', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days' + INTERVAL '35 minutes', NOW() - INTERVAL '3 days' + INTERVAL '35 minutes', 23.5, 18, 'completed', '550e8400-e29b-41d4-a716-446655440043', false, NOW() - INTERVAL '3 days'),
('550e8400-e29b-41d4-a716-446655440058', '550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440014', 'Mandaluyong Terminal', 'San Juan Terminal', NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days' + INTERVAL '20 minutes', NOW() - INTERVAL '4 days' + INTERVAL '20 minutes', 27.8, 16, 'completed', '550e8400-e29b-41d4-a716-446655440044', false, NOW() - INTERVAL '4 days'),
('550e8400-e29b-41d4-a716-446655440059', '550e8400-e29b-41d4-a716-446655440035', '550e8400-e29b-41d4-a716-446655440015', 'Caloocan Terminal', 'Valenzuela Terminal', NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days' + INTERVAL '50 minutes', NOW() - INTERVAL '5 days' + INTERVAL '50 minutes', 21.2, 22, 'completed', '550e8400-e29b-41d4-a716-446655440045', false, NOW() - INTERVAL '5 days');

-- Add more trips for better reporting data
INSERT INTO public.trips (id, vehicle_id, driver_id, start_location, end_location, started_at, ended_at, eta, speed, onboard_passengers, status, route_id, is_shift_active, created_at) VALUES
-- More completed trips
('550e8400-e29b-41d4-a716-446655440061', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440011', 'Manila Terminal', 'Quezon City Terminal', NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days' + INTERVAL '45 minutes', NOW() - INTERVAL '6 days' + INTERVAL '45 minutes', 25.1, 19, 'completed', '550e8400-e29b-41d4-a716-446655440041', false, NOW() - INTERVAL '6 days'),
('550e8400-e29b-41d4-a716-446655440062', '550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440012', 'Makati Terminal', 'Taguig Terminal', NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days' + INTERVAL '25 minutes', NOW() - INTERVAL '7 days' + INTERVAL '25 minutes', 24.3, 23, 'completed', '550e8400-e29b-41d4-a716-446655440042', false, NOW() - INTERVAL '7 days'),
('550e8400-e29b-41d4-a716-446655440063', '550e8400-e29b-41d4-a716-446655440033', '550e8400-e29b-41d4-a716-446655440013', 'Pasig Terminal', 'Marikina Terminal', NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days' + INTERVAL '35 minutes', NOW() - INTERVAL '8 days' + INTERVAL '35 minutes', 26.7, 17, 'completed', '550e8400-e29b-41d4-a716-446655440043', false, NOW() - INTERVAL '8 days'),
('550e8400-e29b-41d4-a716-446655440064', '550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440014', 'Mandaluyong Terminal', 'San Juan Terminal', NOW() - INTERVAL '9 days', NOW() - INTERVAL '9 days' + INTERVAL '20 minutes', NOW() - INTERVAL '9 days' + INTERVAL '20 minutes', 22.9, 14, 'completed', '550e8400-e29b-41d4-a716-446655440044', false, NOW() - INTERVAL '9 days'),
('550e8400-e29b-41d4-a716-446655440065', '550e8400-e29b-41d4-a716-446655440035', '550e8400-e29b-41d4-a716-446655440015', 'Caloocan Terminal', 'Valenzuela Terminal', NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days' + INTERVAL '50 minutes', NOW() - INTERVAL '10 days' + INTERVAL '50 minutes', 23.8, 21, 'completed', '550e8400-e29b-41d4-a716-446655440045', false, NOW() - INTERVAL '10 days');

-- Add passenger trips
INSERT INTO public.passenger_trips (id, trip_id, passenger_id, boarded_at, alighted_at, pickup_location, dropoff_location, fare_amount, status, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440071', '550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440021', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour 30 minutes', 'Manila Terminal', 'Quezon City Mall', 15.00, 'completed', NOW() - INTERVAL '2 hours'),
('550e8400-e29b-41d4-a716-446655440072', '550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440022', NOW() - INTERVAL '2 hours 5 minutes', NOW() - INTERVAL '1 hour 25 minutes', 'Manila Terminal', 'Quezon City Hospital', 15.00, 'completed', NOW() - INTERVAL '2 hours 5 minutes'),
('550e8400-e29b-41d4-a716-446655440073', '550e8400-e29b-41d4-a716-446655440052', '550e8400-e29b-41d4-a716-446655440023', NOW() - INTERVAL '4 hours', NOW() - INTERVAL '3 hours 20 minutes', 'Makati Terminal', 'Taguig Mall', 12.00, 'completed', NOW() - INTERVAL '4 hours'),
('550e8400-e29b-41d4-a716-446655440074', '550e8400-e29b-41d4-a716-446655440052', '550e8400-e29b-41d4-a716-446655440024', NOW() - INTERVAL '4 hours 3 minutes', NOW() - INTERVAL '3 hours 15 minutes', 'Makati Terminal', 'Taguig Office', 12.00, 'completed', NOW() - INTERVAL '4 hours 3 minutes'),
('550e8400-e29b-41d4-a716-446655440075', '550e8400-e29b-41d4-a716-446655440053', '550e8400-e29b-41d4-a716-446655440025', NOW() - INTERVAL '6 hours', NOW() - INTERVAL '5 hours 10 minutes', 'Pasig Terminal', 'Marikina Market', 18.00, 'completed', NOW() - INTERVAL '6 hours');

-- Add some cancelled trips
INSERT INTO public.trips (id, vehicle_id, driver_id, start_location, end_location, started_at, ended_at, eta, speed, onboard_passengers, status, route_id, is_shift_active, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440081', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440011', 'Manila Terminal', 'Quezon City Terminal', NOW() - INTERVAL '12 days', NULL, NULL, NULL, 0, 'cancelled', '550e8400-e29b-41d4-a716-446655440041', false, NOW() - INTERVAL '12 days'),
('550e8400-e29b-41d4-a716-446655440082', '550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440012', 'Makati Terminal', 'Taguig Terminal', NOW() - INTERVAL '15 days', NULL, NULL, NULL, 0, 'cancelled', '550e8400-e29b-41d4-a716-446655440042', false, NOW() - INTERVAL '15 days');

-- Add some locations for active trips
INSERT INTO public.locations (id, trip_id, vehicle_id, user_id, latitude, longitude, recorded_at) VALUES
('550e8400-e29b-41d4-a716-446655440091', '550e8400-e29b-41d4-a716-446655440054', '550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440014', 14.5988, 120.9833, NOW() - INTERVAL '30 minutes'),
('550e8400-e29b-41d4-a716-446655440092', '550e8400-e29b-41d4-a716-446655440054', '550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440014', 14.5995, 120.9842, NOW() - INTERVAL '25 minutes'),
('550e8400-e29b-41d4-a716-446655440093', '550e8400-e29b-41d4-a716-446655440054', '550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440014', 14.6002, 120.9851, NOW() - INTERVAL '20 minutes'),
('550e8400-e29b-41d4-a716-446655440094', '550e8400-e29b-41d4-a716-446655440054', '550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440014', 14.6009, 120.9860, NOW() - INTERVAL '15 minutes'),
('550e8400-e29b-41d4-a716-446655440095', '550e8400-e29b-41d4-a716-446655440054', '550e8400-e29b-41d4-a716-446655440034', '550e8400-e29b-41d4-a716-446655440014', 14.6016, 120.9869, NOW() - INTERVAL '10 minutes');

-- Add some geofence events
INSERT INTO public.geofence_events (id, trip_id, passenger_id, vehicle_id, event_type, latitude, longitude, recorded_at) VALUES
('550e8400-e29b-41d4-a716-446655440101', '550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440031', 'entered', 14.5995, 120.9842, NOW() - INTERVAL '2 hours'),
('550e8400-e29b-41d4-a716-446655440102', '550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440031', 'boarding_confirmed', 14.5995, 120.9842, NOW() - INTERVAL '2 hours 1 minute'),
('550e8400-e29b-41d4-a716-446655440103', '550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440031', 'alighting_confirmed', 14.6042, 120.9821, NOW() - INTERVAL '1 hour 30 minutes'),
('550e8400-e29b-41d4-a716-446655440104', '550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440031', 'exited', 14.6042, 120.9821, NOW() - INTERVAL '1 hour 31 minutes');

-- Add route stops for routes
INSERT INTO public.route_stops (id, route_id, stop_name, stop_order, latitude, longitude, is_pickup_point, is_dropoff_point, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440111', '550e8400-e29b-41d4-a716-446655440041', 'Manila Terminal', 1, 14.5995, 120.9842, true, true, NOW()),
('550e8400-e29b-41d4-a716-446655440112', '550e8400-e29b-41d4-a716-446655440041', 'EDSA Ayala', 2, 14.6015, 120.9855, true, true, NOW()),
('550e8400-e29b-41d4-a716-446655440113', '550e8400-e29b-41d4-a716-446655440041', 'Quezon City Terminal', 3, 14.6042, 120.9821, true, true, NOW()),
('550e8400-e29b-41d4-a716-446655440114', '550e8400-e29b-41d4-a716-446655440042', 'Makati Terminal', 1, 14.5988, 120.9833, true, true, NOW()),
('550e8400-e29b-41d4-a716-446655440115', '550e8400-e29b-41d4-a716-446655440042', 'BGC Stop', 2, 14.6021, 120.9815, true, true, NOW()),
('550e8400-e29b-41d4-a716-446655440116', '550e8400-e29b-41d4-a716-446655440042', 'Taguig Terminal', 3, 14.6002, 120.9851, true, true, NOW());

-- Update some statistics
UPDATE public.vehicles SET 
  current_latitude = 14.6009, 
  current_longitude = 120.9869,
  updated_at = NOW()
WHERE id = '550e8400-e29b-41d4-a716-446655440034';

-- Add more recent trips for better reporting
INSERT INTO public.trips (id, vehicle_id, driver_id, start_location, end_location, started_at, ended_at, eta, speed, onboard_passengers, status, route_id, is_shift_active, created_at) VALUES
-- Recent completed trips
('550e8400-e29b-41d4-a716-446655440121', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440011', 'Manila Terminal', 'Quezon City Terminal', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '45 minutes', NOW() - INTERVAL '1 day' + INTERVAL '45 minutes', 24.8, 20, 'completed', '550e8400-e29b-41d4-a716-446655440041', false, NOW() - INTERVAL '1 day'),
('550e8400-e29b-41d4-a716-446655440122', '550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440012', 'Makati Terminal', 'Taguig Terminal', NOW() - INTERVAL '1 day 2 hours', NOW() - INTERVAL '1 day 2 hours' + INTERVAL '25 minutes', NOW() - INTERVAL '1 day 2 hours' + INTERVAL '25 minutes', 26.2, 25, 'completed', '550e8400-e29b-41d4-a716-446655440042', false, NOW() - INTERVAL '1 day 2 hours'),
('550e8400-e29b-41d4-a716-446655440123', '550e8400-e29b-41d4-a716-446655440033', '550e8400-e29b-41d4-a716-446655440013', 'Pasig Terminal', 'Marikina Terminal', NOW() - INTERVAL '1 day 4 hours', NOW() - INTERVAL '1 day 4 hours' + INTERVAL '35 minutes', NOW() - INTERVAL '1 day 4 hours' + INTERVAL '35 minutes', 23.5, 18, 'completed', '550e8400-e29b-41d4-a716-446655440043', false, NOW() - INTERVAL '1 day 4 hours');

-- Add more passenger trips for recent trips
INSERT INTO public.passenger_trips (id, trip_id, passenger_id, boarded_at, alighted_at, pickup_location, dropoff_location, fare_amount, status, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440131', '550e8400-e29b-41d4-a716-446655440121', '550e8400-e29b-41d4-a716-446655440021', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '30 minutes', 'Manila Terminal', 'Quezon City Mall', 15.00, 'completed', NOW() - INTERVAL '1 day'),
('550e8400-e29b-41d4-a716-446655440132', '550e8400-e29b-41d4-a716-446655440121', '550e8400-e29b-41d4-a716-446655440022', NOW() - INTERVAL '1 day 5 minutes', NOW() - INTERVAL '1 day 25 minutes', 'Manila Terminal', 'Quezon City Hospital', 15.00, 'completed', NOW() - INTERVAL '1 day 5 minutes'),
('550e8400-e29b-41d4-a716-446655440133', '550e8400-e29b-41d4-a716-446655440122', '550e8400-e29b-41d4-a716-446655440023', NOW() - INTERVAL '1 day 2 hours', NOW() - INTERVAL '1 day 2 hours 15 minutes', 'Makati Terminal', 'Taguig Mall', 12.00, 'completed', NOW() - INTERVAL '1 day 2 hours'),
('550e8400-e29b-41d4-a716-446655440134', '550e8400-e29b-41d4-a716-446655440122', '550e8400-e29b-41d4-a716-446655440024', NOW() - INTERVAL '1 day 2 hours 3 minutes', NOW() - INTERVAL '1 day 2 hours 12 minutes', 'Makati Terminal', 'Taguig Office', 12.00, 'completed', NOW() - INTERVAL '1 day 2 hours 3 minutes'),
('550e8400-e29b-41d4-a716-446655440135', '550e8400-e29b-41d4-a716-446655440123', '550e8400-e29b-41d4-a716-446655440025', NOW() - INTERVAL '1 day 4 hours', NOW() - INTERVAL '1 day 4 hours 20 minutes', 'Pasig Terminal', 'Marikina Market', 18.00, 'completed', NOW() - INTERVAL '1 day 4 hours');

-- Summary of data added:
-- 3 Operators
-- 5 Drivers  
-- 5 Passengers
-- 5 Vehicles (different statuses)
-- 5 Routes
-- 20+ Trips (completed, active, cancelled)
-- 10+ Passenger Trips
-- 5 Location records
-- 4 Geofence events
-- 6 Route stops

SELECT 'Database populated successfully with sample data!' as message;
