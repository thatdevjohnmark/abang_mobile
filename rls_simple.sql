-- =====================================================
-- SIMPLIFIED RLS POLICIES FOR ABANG MOBILE
-- Easy to implement and understand
-- =====================================================

-- Step 1: Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passenger_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geofence_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_stops ENABLE ROW LEVEL SECURITY;

-- Step 2: Create helper functions
CREATE OR REPLACE FUNCTION auth.user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN (
    SELECT role 
    FROM public.users 
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION auth.user_operator_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT operator_id 
    FROM public.users 
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Basic policies for each table

-- USERS TABLE
CREATE POLICY "Users can view own profile" ON public.users
FOR SELECT USING (id = auth.uid());

CREATE POLICY "Users can update own profile" ON public.users
FOR UPDATE USING (id = auth.uid());

CREATE POLICY "Admins can manage all users" ON public.users
FOR ALL USING (auth.user_role() = 'admin');

-- VEHICLES TABLE
CREATE POLICY "Admins can manage all vehicles" ON public.vehicles
FOR ALL USING (auth.user_role() = 'admin');

CREATE POLICY "Operators can manage their vehicles" ON public.vehicles
FOR ALL USING (
  auth.user_role() = 'operator' AND 
  operator_id = auth.user_operator_id()
);

CREATE POLICY "Drivers can manage assigned vehicle" ON public.vehicles
FOR ALL USING (
  auth.user_role() = 'driver' AND 
  driver_id = auth.uid()
);

CREATE POLICY "Passengers can view available vehicles" ON public.vehicles
FOR SELECT USING (
  auth.user_role() = 'passenger' AND 
  status = 'available' AND 
  is_visible = true
);

-- ROUTES TABLE
CREATE POLICY "Admins can manage all routes" ON public.routes
FOR ALL USING (auth.user_role() = 'admin');

CREATE POLICY "Operators can manage their routes" ON public.routes
FOR ALL USING (
  auth.user_role() = 'operator' AND 
  operator_id = auth.user_operator_id()
);

CREATE POLICY "Drivers can view operator routes" ON public.routes
FOR SELECT USING (
  auth.user_role() = 'driver' AND 
  operator_id = auth.user_operator_id() AND
  is_active = true
);

CREATE POLICY "Passengers can view active routes" ON public.routes
FOR SELECT USING (
  auth.user_role() = 'passenger' AND 
  is_active = true
);

-- TRIPS TABLE
CREATE POLICY "Admins can manage all trips" ON public.trips
FOR ALL USING (auth.user_role() = 'admin');

CREATE POLICY "Drivers can manage their trips" ON public.trips
FOR ALL USING (
  auth.user_role() = 'driver' AND 
  driver_id = auth.uid()
);

CREATE POLICY "Operators can view their vehicle trips" ON public.trips
FOR SELECT USING (
  auth.user_role() = 'operator' AND 
  vehicle_id IN (
    SELECT id FROM public.vehicles 
    WHERE operator_id = auth.user_operator_id()
  )
);

-- PASSENGER_TRIPS TABLE
CREATE POLICY "Admins can manage all passenger trips" ON public.passenger_trips
FOR ALL USING (auth.user_role() = 'admin');

CREATE POLICY "Passengers can manage their trips" ON public.passenger_trips
FOR ALL USING (passenger_id = auth.uid());

CREATE POLICY "Drivers can view passenger trips for their trips" ON public.passenger_trips
FOR SELECT USING (
  auth.user_role() = 'driver' AND 
  trip_id IN (
    SELECT id FROM public.trips 
    WHERE driver_id = auth.uid()
  )
);

-- LOCATIONS TABLE
CREATE POLICY "Admins can manage all locations" ON public.locations
FOR ALL USING (auth.user_role() = 'admin');

CREATE POLICY "Drivers can manage their trip locations" ON public.locations
FOR ALL USING (
  auth.user_role() = 'driver' AND 
  trip_id IN (
    SELECT id FROM public.trips 
    WHERE driver_id = auth.uid()
  )
);

-- GEOFENCE_EVENTS TABLE
CREATE POLICY "Admins can manage all geofence events" ON public.geofence_events
FOR ALL USING (auth.user_role() = 'admin');

CREATE POLICY "Drivers can manage their geofence events" ON public.geofence_events
FOR ALL USING (
  auth.user_role() = 'driver' AND 
  trip_id IN (
    SELECT id FROM public.trips 
    WHERE driver_id = auth.uid()
  )
);

-- ROUTE_STOPS TABLE
CREATE POLICY "Admins can manage all route stops" ON public.route_stops
FOR ALL USING (auth.user_role() = 'admin');

CREATE POLICY "Operators can manage their route stops" ON public.route_stops
FOR ALL USING (
  auth.user_role() = 'operator' AND 
  route_id IN (
    SELECT id FROM public.routes 
    WHERE operator_id = auth.user_operator_id()
  )
);

-- Step 4: Grant permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION auth.user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION auth.user_operator_id() TO authenticated;
