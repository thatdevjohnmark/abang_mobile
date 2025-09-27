-- Fix RLS policies to prevent infinite recursion
-- Drop existing policies first
DROP POLICY IF EXISTS "Users can read own data" ON users;
DROP POLICY IF EXISTS "Operators can manage their fleet" ON vehicles;
DROP POLICY IF EXISTS "Drivers can update assigned vehicles" ON vehicles;
DROP POLICY IF EXISTS "Anyone can read visible vehicles" ON vehicles;
DROP POLICY IF EXISTS "Drivers can manage their trips" ON trips;
DROP POLICY IF EXISTS "Passengers can read their trips" ON passenger_trips;
DROP POLICY IF EXISTS "Anyone can read active trips" ON trips;

-- Create fixed policies
-- Users can read their own data
CREATE POLICY "Users can read own data" ON users
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY "Users can update own data" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Operators can read their drivers
CREATE POLICY "Operators can read their drivers" ON users
  FOR SELECT USING (
    role = 'operator' AND 
    id = (SELECT operator_id FROM users WHERE id = auth.uid() AND role = 'driver')
  );

-- All authenticated users can read visible vehicles
CREATE POLICY "Anyone can read visible vehicles" ON vehicles
  FOR SELECT USING (is_visible = true);

-- Operators can manage their vehicles
CREATE POLICY "Operators can manage their vehicles" ON vehicles
  FOR ALL USING (
    operator_id = auth.uid() AND 
    (SELECT role FROM users WHERE id = auth.uid()) = 'operator'
  );

-- Drivers can update their assigned vehicles
CREATE POLICY "Drivers can update assigned vehicles" ON vehicles
  FOR UPDATE USING (
    driver_id = auth.uid() AND 
    (SELECT role FROM users WHERE id = auth.uid()) = 'driver'
  );

-- All authenticated users can read active trips
CREATE POLICY "Anyone can read active trips" ON trips
  FOR SELECT USING (status = 'active');

-- Drivers can manage their trips
CREATE POLICY "Drivers can manage their trips" ON trips
  FOR ALL USING (
    driver_id = auth.uid() AND 
    (SELECT role FROM users WHERE id = auth.uid()) = 'driver'
  );

-- Passengers can read their trip history
CREATE POLICY "Passengers can read their trips" ON passenger_trips
  FOR SELECT USING (
    passenger_id = auth.uid() AND 
    (SELECT role FROM users WHERE id = auth.uid()) = 'passenger'
  );

-- All authenticated users can read locations
CREATE POLICY "Anyone can read locations" ON locations
  FOR SELECT USING (true);

-- All authenticated users can read geofence events
CREATE POLICY "Anyone can read geofence events" ON geofence_events
  FOR SELECT USING (true);
