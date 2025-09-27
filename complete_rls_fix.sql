-- Complete RLS Fix for Abang Mobile
-- This script fixes all RLS issues and enables proper user creation

-- Step 1: Create the user profile creation function (bypasses RLS)
CREATE OR REPLACE FUNCTION public.create_user_profile(
  user_id UUID,
  user_email TEXT,
  user_role TEXT,
  user_full_name TEXT DEFAULT NULL,
  user_phone TEXT DEFAULT NULL,
  user_operator_id UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  -- Insert user profile with SECURITY DEFINER to bypass RLS
  INSERT INTO public.users (
    id,
    email,
    role,
    full_name,
    phone,
    operator_id,
    is_visible,
    created_at,
    updated_at
  ) VALUES (
    user_id,
    user_email,
    user_role,
    user_full_name,
    user_phone,
    user_operator_id,
    CASE 
      WHEN user_role = 'admin' THEN true
      WHEN user_role = 'operator' THEN true
      WHEN user_role = 'driver' THEN true
      ELSE false
    END,
    NOW(),
    NOW()
  );
  
  -- Return the created user data
  SELECT to_json(u.*) INTO result
  FROM public.users u
  WHERE u.id = user_id;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_user_profile(UUID, TEXT, TEXT, TEXT, TEXT, UUID) TO authenticated;

-- Step 2: Create helper functions
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN (
    SELECT role 
    FROM public.users 
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.get_user_operator_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT operator_id 
    FROM public.users 
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_operator_id() TO authenticated;

-- Step 3: Drop all existing problematic policies
DROP POLICY IF EXISTS "Admins can manage all geofence events" ON public.geofence_events;
DROP POLICY IF EXISTS "Drivers can manage their geofence events" ON public.geofence_events;
DROP POLICY IF EXISTS "Passengers can view their geofence events" ON public.geofence_events;
DROP POLICY IF EXISTS "Operators can view their vehicle geofence events" ON public.geofence_events;

DROP POLICY IF EXISTS "Drivers can manage their trip locations" ON public.locations;
DROP POLICY IF EXISTS "Passengers can view their trip locations" ON public.locations;
DROP POLICY IF EXISTS "Operators can view their vehicle locations" ON public.locations;
DROP POLICY IF EXISTS "Admins can manage all locations" ON public.locations;

DROP POLICY IF EXISTS "Admins can manage all passenger trips" ON public.passenger_trips;
DROP POLICY IF EXISTS "Passengers can manage their trips" ON public.passenger_trips;
DROP POLICY IF EXISTS "Drivers can view passenger trips for their trips" ON public.passenger_trips;
DROP POLICY IF EXISTS "Operators can view passenger trips for their vehicles" ON public.passenger_trips;

DROP POLICY IF EXISTS "Passengers can view active route stops" ON public.route_stops;
DROP POLICY IF EXISTS "Operators can manage their route stops" ON public.route_stops;
DROP POLICY IF EXISTS "Admins can manage all route stops" ON public.route_stops;
DROP POLICY IF EXISTS "Drivers can view operator route stops" ON public.route_stops;

DROP POLICY IF EXISTS "Admins can manage all routes" ON public.routes;
DROP POLICY IF EXISTS "Drivers can view operator routes" ON public.routes;
DROP POLICY IF EXISTS "Passengers can view active routes" ON public.routes;
DROP POLICY IF EXISTS "Operators can manage their routes" ON public.routes;

DROP POLICY IF EXISTS "Admins can manage all trips" ON public.trips;
DROP POLICY IF EXISTS "Drivers can manage their trips" ON public.trips;
DROP POLICY IF EXISTS "Operators can view their vehicle trips" ON public.trips;
DROP POLICY IF EXISTS "Passengers can view their trips" ON public.trips;

DROP POLICY IF EXISTS "Operators manage their drivers" ON public.users;
DROP POLICY IF EXISTS "Admins full access" ON public.users;
DROP POLICY IF EXISTS "Users can view themselves" ON public.users;
DROP POLICY IF EXISTS "Users can update themselves" ON public.users;
DROP POLICY IF EXISTS "Admins can manage all users" ON public.users;
DROP POLICY IF EXISTS "Operators can view their drivers" ON public.users;
DROP POLICY IF EXISTS "Drivers can view their operator" ON public.users;
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;

DROP POLICY IF EXISTS "Passengers can view available vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Drivers can manage assigned vehicle" ON public.vehicles;
DROP POLICY IF EXISTS "Operators can manage their vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Admins can manage all vehicles" ON public.vehicles;

-- Step 4: Create simple, working RLS policies

-- USERS TABLE - Simple policies
CREATE POLICY "Users can view own profile" ON public.users
FOR SELECT USING (id = auth.uid());

CREATE POLICY "Users can update own profile" ON public.users
FOR UPDATE USING (id = auth.uid());

CREATE POLICY "Admins can manage all users" ON public.users
FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Operators can view their drivers" ON public.users
FOR SELECT USING (
  public.get_user_role() = 'operator' AND 
  operator_id = auth.uid()
);

-- VEHICLES TABLE - Simple policies
CREATE POLICY "Admins can manage all vehicles" ON public.vehicles
FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Operators can manage their vehicles" ON public.vehicles
FOR ALL USING (
  public.get_user_role() = 'operator' AND 
  operator_id = auth.uid()
);

CREATE POLICY "Drivers can manage assigned vehicle" ON public.vehicles
FOR ALL USING (
  public.get_user_role() = 'driver' AND 
  driver_id = auth.uid()
);

CREATE POLICY "Passengers can view available vehicles" ON public.vehicles
FOR SELECT USING (
  public.get_user_role() = 'passenger' AND 
  status = 'available' AND 
  is_visible = true
);

-- ROUTES TABLE - Simple policies
CREATE POLICY "Admins can manage all routes" ON public.routes
FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Operators can manage their routes" ON public.routes
FOR ALL USING (
  public.get_user_role() = 'operator' AND 
  operator_id = auth.uid()
);

CREATE POLICY "Everyone can view active routes" ON public.routes
FOR SELECT USING (is_active = true);

-- TRIPS TABLE - Simple policies
CREATE POLICY "Admins can manage all trips" ON public.trips
FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Drivers can manage their trips" ON public.trips
FOR ALL USING (
  public.get_user_role() = 'driver' AND 
  driver_id = auth.uid()
);

CREATE POLICY "Operators can view their vehicle trips" ON public.trips
FOR SELECT USING (
  public.get_user_role() = 'operator' AND 
  vehicle_id IN (
    SELECT id FROM public.vehicles 
    WHERE operator_id = auth.uid()
  )
);

-- PASSENGER_TRIPS TABLE - Simple policies
CREATE POLICY "Admins can manage all passenger trips" ON public.passenger_trips
FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Passengers can manage their trips" ON public.passenger_trips
FOR ALL USING (passenger_id = auth.uid());

CREATE POLICY "Drivers can view passenger trips for their trips" ON public.passenger_trips
FOR SELECT USING (
  public.get_user_role() = 'driver' AND 
  trip_id IN (
    SELECT id FROM public.trips 
    WHERE driver_id = auth.uid()
  )
);

-- LOCATIONS TABLE - Simple policies
CREATE POLICY "Admins can manage all locations" ON public.locations
FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Drivers can manage their trip locations" ON public.locations
FOR ALL USING (
  public.get_user_role() = 'driver' AND 
  trip_id IN (
    SELECT id FROM public.trips 
    WHERE driver_id = auth.uid()
  )
);

-- GEOFENCE_EVENTS TABLE - Simple policies
CREATE POLICY "Admins can manage all geofence events" ON public.geofence_events
FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Passengers can view their geofence events" ON public.geofence_events
FOR SELECT USING (passenger_id = auth.uid());

-- ROUTE_STOPS TABLE - Simple policies
CREATE POLICY "Admins can manage all route stops" ON public.route_stops
FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Operators can manage their route stops" ON public.route_stops
FOR ALL USING (
  public.get_user_role() = 'operator' AND 
  route_id IN (
    SELECT id FROM public.routes 
    WHERE operator_id = auth.uid()
  )
);

CREATE POLICY "Everyone can view active route stops" ON public.route_stops
FOR SELECT USING (
  route_id IN (
    SELECT id FROM public.routes 
    WHERE is_active = true
  )
);

-- Test the setup
SELECT 'Complete RLS fix applied successfully!' as message;
SELECT 'Testing helper functions:' as test;
SELECT public.get_user_role() as current_user_role;
SELECT public.get_user_operator_id() as current_user_operator_id;
