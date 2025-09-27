-- ======================
-- ABANG RIDE-SHARING DATABASE SCHEMA
-- ======================

-- ======================
-- USERS (Multi-role system)
-- ======================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password TEXT,
  role TEXT CHECK (role IN ('passenger', 'driver', 'operator', 'admin')) NOT NULL DEFAULT 'passenger',
  full_name TEXT,
  phone TEXT,
  is_visible BOOLEAN DEFAULT FALSE, -- Toggle for map visibility
  operator_id UUID REFERENCES users(id), -- For drivers: which operator they belong to
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================
-- VEHICLES (Fleet management)
-- ======================
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plate_number TEXT UNIQUE NOT NULL,
  capacity INT NOT NULL,
  operator_id UUID REFERENCES users(id) NOT NULL, -- Which operator owns this vehicle
  driver_id UUID REFERENCES users(id), -- Currently claimed driver
  status TEXT CHECK (status IN ('available', 'in_use', 'maintenance')) DEFAULT 'available',
  current_latitude DOUBLE PRECISION,
  current_longitude DOUBLE PRECISION,
  is_visible BOOLEAN DEFAULT FALSE, -- Toggle for map visibility
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================
-- TRIPS (Active ride sessions)
-- ======================
CREATE TABLE IF NOT EXISTS trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID REFERENCES vehicles(id) NOT NULL,
  driver_id UUID REFERENCES users(id) NOT NULL,
  start_location TEXT NOT NULL,
  end_location TEXT NOT NULL,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  eta TIMESTAMPTZ,
  speed NUMERIC, -- Latest speed from driver
  onboard_passengers INT DEFAULT 0,
  status TEXT CHECK (status IN ('active', 'completed', 'cancelled')) DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================
-- LOCATIONS (Real-time tracking)
-- ======================
CREATE TABLE IF NOT EXISTS locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID REFERENCES trips(id) NOT NULL,
  vehicle_id UUID REFERENCES vehicles(id) NOT NULL,
  user_id UUID REFERENCES users(id) NOT NULL, -- Driver updating location
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================
-- PASSENGER_TRIPS (Trip history for passengers)
-- ======================
CREATE TABLE IF NOT EXISTS passenger_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID REFERENCES trips(id) NOT NULL,
  passenger_id UUID REFERENCES users(id) NOT NULL,
  boarded_at TIMESTAMPTZ, -- When passenger entered geofence and was confirmed
  alighted_at TIMESTAMPTZ, -- When passenger left
  pickup_location TEXT,
  dropoff_location TEXT,
  fare_amount DECIMAL(10,2),
  status TEXT CHECK (status IN ('boarding', 'onboard', 'completed', 'cancelled')) DEFAULT 'boarding',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================
-- GEOFENCE_EVENTS (Track geofence interactions)
-- ======================
CREATE TABLE IF NOT EXISTS geofence_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID REFERENCES trips(id) NOT NULL,
  passenger_id UUID REFERENCES users(id) NOT NULL,
  vehicle_id UUID REFERENCES vehicles(id) NOT NULL,
  event_type TEXT CHECK (event_type IN ('entered', 'exited', 'boarding_confirmed', 'alighting_confirmed')) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================
-- INDEXES for performance
-- ======================
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_operator ON users(operator_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_operator ON vehicles(operator_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_driver ON vehicles(driver_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);
CREATE INDEX IF NOT EXISTS idx_trips_driver ON trips(driver_id);
CREATE INDEX IF NOT EXISTS idx_trips_vehicle ON trips(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status);
CREATE INDEX IF NOT EXISTS idx_locations_trip ON locations(trip_id);
CREATE INDEX IF NOT EXISTS idx_locations_vehicle ON locations(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_locations_recorded_at ON locations(recorded_at);
CREATE INDEX IF NOT EXISTS idx_passenger_trips_passenger ON passenger_trips(passenger_id);
CREATE INDEX IF NOT EXISTS idx_passenger_trips_trip ON passenger_trips(trip_id);

-- ======================
-- ROW LEVEL SECURITY
-- ======================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE passenger_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE geofence_events ENABLE ROW LEVEL SECURITY;

-- ======================
-- RLS POLICIES
-- ======================

-- Users can read their own data and operators can read their drivers
CREATE POLICY "Users can read own data" ON users
  FOR SELECT USING (auth.uid() = id OR 
    (role = 'operator' AND id = (SELECT operator_id FROM users WHERE id = auth.uid())));

-- Operators can manage their drivers and vehicles
CREATE POLICY "Operators can manage their fleet" ON vehicles
  FOR ALL USING (
    operator_id = (SELECT id FROM users WHERE id = auth.uid() AND role = 'operator')
  );

-- Drivers can update their assigned vehicles
CREATE POLICY "Drivers can update assigned vehicles" ON vehicles
  FOR UPDATE USING (driver_id = auth.uid());

-- All authenticated users can read visible vehicles
CREATE POLICY "Anyone can read visible vehicles" ON vehicles
  FOR SELECT USING (is_visible = true);

-- Drivers can manage their trips
CREATE POLICY "Drivers can manage their trips" ON trips
  FOR ALL USING (driver_id = auth.uid());

-- Passengers can read their trip history
CREATE POLICY "Passengers can read their trips" ON passenger_trips
  FOR SELECT USING (passenger_id = auth.uid());

-- All authenticated users can read active trips
CREATE POLICY "Anyone can read active trips" ON trips
  FOR SELECT USING (status = 'active');

-- ======================
-- REAL-TIME SUBSCRIPTIONS
-- ======================
ALTER PUBLICATION supabase_realtime ADD TABLE vehicles;
ALTER PUBLICATION supabase_realtime ADD TABLE trips;
ALTER PUBLICATION supabase_realtime ADD TABLE locations;
ALTER PUBLICATION supabase_realtime ADD TABLE passenger_trips;
ALTER PUBLICATION supabase_realtime ADD TABLE geofence_events;

-- ======================
-- FUNCTIONS
-- ======================

-- Function to claim a vehicle
CREATE OR REPLACE FUNCTION claim_vehicle(vehicle_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  driver_operator_id UUID;
  vehicle_operator_id UUID;
BEGIN
  -- Get driver's operator
  SELECT operator_id INTO driver_operator_id 
  FROM users 
  WHERE id = auth.uid() AND role = 'driver';
  
  -- Get vehicle's operator
  SELECT operator_id INTO vehicle_operator_id 
  FROM vehicles 
  WHERE id = vehicle_uuid;
  
  -- Check if driver belongs to same operator
  IF driver_operator_id != vehicle_operator_id THEN
    RETURN FALSE;
  END IF;
  
  -- Check if vehicle is available
  IF (SELECT status FROM vehicles WHERE id = vehicle_uuid) != 'available' THEN
    RETURN FALSE;
  END IF;
  
  -- Claim the vehicle
  UPDATE vehicles 
  SET driver_id = auth.uid(), status = 'in_use', updated_at = NOW()
  WHERE id = vehicle_uuid;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to release a vehicle
CREATE OR REPLACE FUNCTION release_vehicle(vehicle_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if driver owns this vehicle
  IF (SELECT driver_id FROM vehicles WHERE id = vehicle_uuid) != auth.uid() THEN
    RETURN FALSE;
  END IF;
  
  -- Release the vehicle
  UPDATE vehicles 
  SET driver_id = NULL, status = 'available', updated_at = NOW()
  WHERE id = vehicle_uuid;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update vehicle location
CREATE OR REPLACE FUNCTION update_vehicle_location(
  vehicle_uuid UUID,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if driver owns this vehicle
  IF (SELECT driver_id FROM vehicles WHERE id = vehicle_uuid) != auth.uid() THEN
    RETURN FALSE;
  END IF;
  
  -- Update vehicle location
  UPDATE vehicles 
  SET current_latitude = lat, current_longitude = lng, updated_at = NOW()
  WHERE id = vehicle_uuid;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ======================
-- TRIGGERS
-- ======================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON vehicles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trips_updated_at BEFORE UPDATE ON trips
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
