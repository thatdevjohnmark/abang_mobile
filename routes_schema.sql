-- ======================
-- ROUTES TABLE FOR MODERN JEEPNEYS
-- ======================

CREATE TABLE IF NOT EXISTS routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_code TEXT UNIQUE NOT NULL, -- e.g., "SJ-CAB-VIA-MUNOZ"
  origin TEXT NOT NULL, -- e.g., "San Jose City"
  destination TEXT NOT NULL, -- e.g., "Cabanatuan"
  suffix TEXT, -- e.g., "VIA MUNOZ TALAVERA ROAD"
  full_route_name TEXT NOT NULL, -- e.g., "San Jose City - Cabanatuan VIA MUNOZ TALAVERA ROAD"
  distance_km DECIMAL(10,2), -- Distance in kilometers
  estimated_duration_minutes INTEGER, -- Estimated travel time in minutes
  is_active BOOLEAN DEFAULT TRUE, -- Route is active/available
  operator_id UUID REFERENCES users(id), -- Which operator manages this route
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================
-- ROUTE STOPS TABLE (Optional - for detailed stop management)
-- ======================

CREATE TABLE IF NOT EXISTS route_stops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID REFERENCES routes(id) ON DELETE CASCADE,
  stop_name TEXT NOT NULL, -- e.g., "Munoz Market", "Talavera Terminal"
  stop_order INTEGER NOT NULL, -- Order of stops along the route
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  is_pickup_point BOOLEAN DEFAULT TRUE, -- Can passengers board here
  is_dropoff_point BOOLEAN DEFAULT TRUE, -- Can passengers alight here
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================
-- UPDATE TRIPS TABLE TO REFERENCE ROUTES
-- ======================

-- Add route_id to trips table (this would be an ALTER TABLE statement)
-- ALTER TABLE trips ADD COLUMN route_id UUID REFERENCES routes(id);

-- ======================
-- SAMPLE DATA
-- ======================

INSERT INTO routes (route_code, origin, destination, suffix, full_route_name, distance_km, estimated_duration_minutes, operator_id) VALUES
('SJ-CAB-VIA-MUNOZ', 'San Jose City', 'Cabanatuan', 'VIA MUNOZ TALAVERA ROAD', 'San Jose City - Cabanatuan VIA MUNOZ TALAVERA ROAD', 45.5, 60, (SELECT id FROM users WHERE role = 'operator' LIMIT 1)),
('CAB-SJ-VIA-MUNOZ', 'Cabanatuan', 'San Jose City', 'VIA MUNOZ TALAVERA ROAD', 'Cabanatuan - San Jose City VIA MUNOZ TALAVERA ROAD', 45.5, 60, (SELECT id FROM users WHERE role = 'operator' LIMIT 1)),
('SJ-CAB-VIA-PANTABANGAN', 'San Jose City', 'Cabanatuan', 'VIA PANTABANGAN', 'San Jose City - Cabanatuan VIA PANTABANGAN', 52.0, 75, (SELECT id FROM users WHERE role = 'operator' LIMIT 1));

-- Sample route stops for the main route
INSERT INTO route_stops (route_id, stop_name, stop_order, is_pickup_point, is_dropoff_point) VALUES
((SELECT id FROM routes WHERE route_code = 'SJ-CAB-VIA-MUNOZ'), 'San Jose City Terminal', 1, TRUE, TRUE),
((SELECT id FROM routes WHERE route_code = 'SJ-CAB-VIA-MUNOZ'), 'Munoz Market', 2, TRUE, TRUE),
((SELECT id FROM routes WHERE route_code = 'SJ-CAB-VIA-MUNOZ'), 'Talavera Terminal', 3, TRUE, TRUE),
((SELECT id FROM routes WHERE route_code = 'SJ-CAB-VIA-MUNOZ'), 'Cabanatuan Terminal', 4, TRUE, TRUE);
