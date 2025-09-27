-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES FOR ABANG MOBILE
-- Modern Jeepney Management System
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passenger_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geofence_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_stops ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function to get current user's role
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

-- Function to get current user's operator_id (for operators/drivers)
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

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION auth.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.user_role() = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is operator
CREATE OR REPLACE FUNCTION auth.is_operator()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.user_role() = 'operator';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is driver
CREATE OR REPLACE FUNCTION auth.is_driver()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.user_role() = 'driver';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is passenger
CREATE OR REPLACE FUNCTION auth.is_passenger()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.user_role() = 'passenger';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- USERS TABLE POLICIES
-- =====================================================

-- Policy: Admins can do everything with users
CREATE POLICY "Admins can manage all users" ON public.users
FOR ALL USING (auth.is_admin());

-- Policy: Users can view their own profile
CREATE POLICY "Users can view own profile" ON public.users
FOR SELECT USING (id = auth.uid());

-- Policy: Users can update their own profile (except role and operator_id)
CREATE POLICY "Users can update own profile" ON public.users
FOR UPDATE USING (id = auth.uid())
WITH CHECK (
  id = auth.uid() AND
  role = (SELECT role FROM public.users WHERE id = auth.uid()) AND
  operator_id = (SELECT operator_id FROM public.users WHERE id = auth.uid())
);

-- Policy: Operators can view drivers assigned to them
CREATE POLICY "Operators can view their drivers" ON public.users
FOR SELECT USING (
  auth.is_operator() AND 
  operator_id = auth.user_operator_id()
);

-- Policy: Drivers can view their operator
CREATE POLICY "Drivers can view their operator" ON public.users
FOR SELECT USING (
  auth.is_driver() AND 
  id = (SELECT operator_id FROM public.users WHERE id = auth.uid())
);

-- =====================================================
-- VEHICLES TABLE POLICIES
-- =====================================================

-- Policy: Admins can do everything with vehicles
CREATE POLICY "Admins can manage all vehicles" ON public.vehicles
FOR ALL USING (auth.is_admin());

-- Policy: Operators can view and update their own vehicles
CREATE POLICY "Operators can manage their vehicles" ON public.vehicles
FOR ALL USING (
  auth.is_operator() AND 
  operator_id = auth.user_operator_id()
);

-- Policy: Drivers can view and update their assigned vehicle
CREATE POLICY "Drivers can manage assigned vehicle" ON public.vehicles
FOR ALL USING (
  auth.is_driver() AND 
  driver_id = auth.uid()
);

-- Policy: Passengers can view available vehicles (read-only)
CREATE POLICY "Passengers can view available vehicles" ON public.vehicles
FOR SELECT USING (
  auth.is_passenger() AND 
  status = 'available' AND 
  is_visible = true
);

-- =====================================================
-- ROUTES TABLE POLICIES
-- =====================================================

-- Policy: Admins can do everything with routes
CREATE POLICY "Admins can manage all routes" ON public.routes
FOR ALL USING (auth.is_admin());

-- Policy: Operators can manage their own routes
CREATE POLICY "Operators can manage their routes" ON public.routes
FOR ALL USING (
  auth.is_operator() AND 
  operator_id = auth.user_operator_id()
);

-- Policy: Drivers can view routes for their operator
CREATE POLICY "Drivers can view operator routes" ON public.routes
FOR SELECT USING (
  auth.is_driver() AND 
  operator_id = auth.user_operator_id() AND
  is_active = true
);

-- Policy: Passengers can view active routes
CREATE POLICY "Passengers can view active routes" ON public.routes
FOR SELECT USING (
  auth.is_passenger() AND 
  is_active = true
);

-- =====================================================
-- ROUTE_STOPS TABLE POLICIES
-- =====================================================

-- Policy: Admins can do everything with route stops
CREATE POLICY "Admins can manage all route stops" ON public.route_stops
FOR ALL USING (auth.is_admin());

-- Policy: Operators can manage stops for their routes
CREATE POLICY "Operators can manage their route stops" ON public.route_stops
FOR ALL USING (
  auth.is_operator() AND 
  route_id IN (
    SELECT id FROM public.routes 
    WHERE operator_id = auth.user_operator_id()
  )
);

-- Policy: Drivers can view stops for their operator's routes
CREATE POLICY "Drivers can view operator route stops" ON public.route_stops
FOR SELECT USING (
  auth.is_driver() AND 
  route_id IN (
    SELECT id FROM public.routes 
    WHERE operator_id = auth.user_operator_id() AND is_active = true
  )
);

-- Policy: Passengers can view stops for active routes
CREATE POLICY "Passengers can view active route stops" ON public.route_stops
FOR SELECT USING (
  auth.is_passenger() AND 
  route_id IN (
    SELECT id FROM public.routes 
    WHERE is_active = true
  )
);

-- =====================================================
-- TRIPS TABLE POLICIES
-- =====================================================

-- Policy: Admins can do everything with trips
CREATE POLICY "Admins can manage all trips" ON public.trips
FOR ALL USING (auth.is_admin());

-- Policy: Operators can view trips for their vehicles
CREATE POLICY "Operators can view their vehicle trips" ON public.trips
FOR SELECT USING (
  auth.is_operator() AND 
  vehicle_id IN (
    SELECT id FROM public.vehicles 
    WHERE operator_id = auth.user_operator_id()
  )
);

-- Policy: Drivers can manage trips for their assigned vehicle
CREATE POLICY "Drivers can manage their trips" ON public.trips
FOR ALL USING (
  auth.is_driver() AND 
  driver_id = auth.uid()
);

-- Policy: Passengers can view trips they're part of
CREATE POLICY "Passengers can view their trips" ON public.trips
FOR SELECT USING (
  auth.is_passenger() AND 
  id IN (
    SELECT trip_id FROM public.passenger_trips 
    WHERE passenger_id = auth.uid()
  )
);

-- =====================================================
-- PASSENGER_TRIPS TABLE POLICIES
-- =====================================================

-- Policy: Admins can do everything with passenger trips
CREATE POLICY "Admins can manage all passenger trips" ON public.passenger_trips
FOR ALL USING (auth.is_admin());

-- Policy: Passengers can view and update their own trips
CREATE POLICY "Passengers can manage their trips" ON public.passenger_trips
FOR ALL USING (passenger_id = auth.uid());

-- Policy: Drivers can view passenger trips for their trips
CREATE POLICY "Drivers can view passenger trips for their trips" ON public.passenger_trips
FOR SELECT USING (
  auth.is_driver() AND 
  trip_id IN (
    SELECT id FROM public.trips 
    WHERE driver_id = auth.uid()
  )
);

-- Policy: Operators can view passenger trips for their vehicles
CREATE POLICY "Operators can view passenger trips for their vehicles" ON public.passenger_trips
FOR SELECT USING (
  auth.is_operator() AND 
  trip_id IN (
    SELECT t.id FROM public.trips t
    JOIN public.vehicles v ON t.vehicle_id = v.id
    WHERE v.operator_id = auth.user_operator_id()
  )
);

-- =====================================================
-- LOCATIONS TABLE POLICIES
-- =====================================================

-- Policy: Admins can do everything with locations
CREATE POLICY "Admins can manage all locations" ON public.locations
FOR ALL USING (auth.is_admin());

-- Policy: Drivers can manage locations for their trips
CREATE POLICY "Drivers can manage their trip locations" ON public.locations
FOR ALL USING (
  auth.is_driver() AND 
  trip_id IN (
    SELECT id FROM public.trips 
    WHERE driver_id = auth.uid()
  )
);

-- Policy: Operators can view locations for their vehicle trips
CREATE POLICY "Operators can view their vehicle locations" ON public.locations
FOR SELECT USING (
  auth.is_operator() AND 
  trip_id IN (
    SELECT t.id FROM public.trips t
    JOIN public.vehicles v ON t.vehicle_id = v.id
    WHERE v.operator_id = auth.user_operator_id()
  )
);

-- Policy: Passengers can view locations for their trips
CREATE POLICY "Passengers can view their trip locations" ON public.locations
FOR SELECT USING (
  auth.is_passenger() AND 
  trip_id IN (
    SELECT trip_id FROM public.passenger_trips 
    WHERE passenger_id = auth.uid()
  )
);

-- =====================================================
-- GEOFENCE_EVENTS TABLE POLICIES
-- =====================================================

-- Policy: Admins can do everything with geofence events
CREATE POLICY "Admins can manage all geofence events" ON public.geofence_events
FOR ALL USING (auth.is_admin());

-- Policy: Drivers can manage geofence events for their trips
CREATE POLICY "Drivers can manage their geofence events" ON public.geofence_events
FOR ALL USING (
  auth.is_driver() AND 
  trip_id IN (
    SELECT id FROM public.trips 
    WHERE driver_id = auth.uid()
  )
);

-- Policy: Operators can view geofence events for their vehicle trips
CREATE POLICY "Operators can view their vehicle geofence events" ON public.geofence_events
FOR SELECT USING (
  auth.is_operator() AND 
  trip_id IN (
    SELECT t.id FROM public.trips t
    JOIN public.vehicles v ON t.vehicle_id = v.id
    WHERE v.operator_id = auth.user_operator_id()
  )
);

-- Policy: Passengers can view geofence events for their trips
CREATE POLICY "Passengers can view their geofence events" ON public.geofence_events
FOR SELECT USING (
  auth.is_passenger() AND 
  trip_id IN (
    SELECT trip_id FROM public.passenger_trips 
    WHERE passenger_id = auth.uid()
  )
);

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA auth TO authenticated;

-- Grant permissions on tables
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION auth.user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION auth.user_operator_id() TO authenticated;
GRANT EXECUTE ON FUNCTION auth.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION auth.is_operator() TO authenticated;
GRANT EXECUTE ON FUNCTION auth.is_driver() TO authenticated;
GRANT EXECUTE ON FUNCTION auth.is_passenger() TO authenticated;

-- =====================================================
-- POLICY EXPLANATIONS
-- =====================================================

/*
ROW LEVEL SECURITY (RLS) EXPLANATION:

1. **Purpose**: RLS ensures that users can only access data they're authorized to see,
   based on their role and relationships in the system.

2. **How it works**: 
   - Each table has RLS enabled
   - Policies define who can access what data
   - Policies are checked on every query automatically
   - Users only see rows that match the policy conditions

3. **Role-Based Access**:
   - **ADMIN**: Full access to all data (can bypass RLS with admin privileges)
   - **OPERATOR**: Access to their own fleet data only
   - **DRIVER**: Access to their assigned vehicle and related data only
   - **PASSENGER**: Access to their own trip data only

4. **Key Security Features**:
   - Users cannot access other users' personal data
   - Operators can only see their own vehicles and drivers
   - Drivers can only manage their assigned vehicle
   - Passengers can only see their own trip history
   - All policies are enforced at the database level

5. **Performance**: 
   - Policies use indexes on foreign keys for efficient filtering
   - Helper functions are SECURITY DEFINER for performance
   - Policies are evaluated before data is returned

6. **Maintenance**:
   - Policies automatically adapt to data changes
   - No application-level filtering needed
   - Centralized security logic in the database
*/
