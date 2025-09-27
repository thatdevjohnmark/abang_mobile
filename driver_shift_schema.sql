-- =====================================================
-- DRIVER SHIFT SYSTEM - DATABASE SCHEMA UPDATES
-- For Random Shift Assignment Solution
-- =====================================================

-- =====================================================
-- 1. ADD MISSING COLUMNS TO EXISTING TABLES
-- =====================================================

-- Add route_id to trips table (if not already exists)
ALTER TABLE public.trips 
ADD COLUMN IF NOT EXISTS route_id UUID REFERENCES public.routes(id);

-- Add shift-specific fields to trips table
ALTER TABLE public.trips 
ADD COLUMN IF NOT EXISTS shift_started_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS shift_ended_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS is_shift_active BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS shift_ended_by TEXT CHECK (shift_ended_by IN ('driver', 'system', 'admin')) DEFAULT 'driver';

-- Add driver status to users table
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS driver_status TEXT CHECK (driver_status IN ('available', 'on_shift', 'offline')) DEFAULT 'available';

-- =====================================================
-- 2. CREATE SHIFTS TABLE (Alternative approach)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID REFERENCES public.users(id) NOT NULL,
  vehicle_id UUID REFERENCES public.vehicles(id) NOT NULL,
  route_id UUID REFERENCES public.routes(id) NOT NULL,
  operator_id UUID REFERENCES public.users(id) NOT NULL,
  
  -- Shift timing
  shift_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  shift_ended_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Shift management
  ended_by TEXT CHECK (ended_by IN ('driver', 'system', 'admin')) DEFAULT 'driver',
  notes TEXT, -- For admin notes about the shift
  
  -- Trip tracking
  total_trips_completed INTEGER DEFAULT 0,
  total_passengers_served INTEGER DEFAULT 0,
  total_distance_km DECIMAL(10,2) DEFAULT 0,
  
  -- Status tracking
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 3. CREATE SHIFT_TRIPS TABLE (Link shifts to trips)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.shift_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id UUID REFERENCES public.shifts(id) ON DELETE CASCADE,
  trip_id UUID REFERENCES public.trips(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure one trip can only belong to one shift
  UNIQUE(trip_id)
);

-- =====================================================
-- 4. CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- Shifts table indexes
CREATE INDEX IF NOT EXISTS idx_shifts_driver_id ON public.shifts(driver_id);
CREATE INDEX IF NOT EXISTS idx_shifts_vehicle_id ON public.shifts(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_shifts_operator_id ON public.shifts(operator_id);
CREATE INDEX IF NOT EXISTS idx_shifts_is_active ON public.shifts(is_active);
CREATE INDEX IF NOT EXISTS idx_shifts_shift_started_at ON public.shifts(shift_started_at);

-- Shift trips table indexes
CREATE INDEX IF NOT EXISTS idx_shift_trips_shift_id ON public.shift_trips(shift_id);
CREATE INDEX IF NOT EXISTS idx_shift_trips_trip_id ON public.shift_trips(trip_id);

-- Users table indexes for driver status
CREATE INDEX IF NOT EXISTS idx_users_driver_status ON public.users(driver_status) WHERE role = 'driver';

-- Trips table indexes for shift fields
CREATE INDEX IF NOT EXISTS idx_trips_route_id ON public.trips(route_id);
CREATE INDEX IF NOT EXISTS idx_trips_is_shift_active ON public.trips(is_shift_active);

-- =====================================================
-- 5. CREATE AUTOMATIC SHIFT CLEANUP FUNCTION
-- =====================================================

CREATE OR REPLACE FUNCTION public.cleanup_expired_shifts()
RETURNS void AS $$
BEGIN
  -- Update expired shifts (active shifts without end time)
  UPDATE public.shifts 
  SET 
    shift_ended_at = (CURRENT_DATE + INTERVAL '23:59:59')::TIMESTAMPTZ,
    is_active = FALSE,
    ended_by = 'system',
    updated_at = NOW()
  WHERE 
    is_active = TRUE 
    AND shift_ended_at IS NULL
    AND shift_started_at < CURRENT_DATE;

  -- Reset driver statuses for expired shifts
  UPDATE public.users 
  SET 
    driver_status = 'available',
    updated_at = NOW()
  WHERE 
    id IN (
      SELECT driver_id 
      FROM public.shifts 
      WHERE 
        is_active = FALSE 
        AND ended_by = 'system'
        AND shift_ended_at::DATE = CURRENT_DATE
    );

  -- Reset vehicle statuses for expired shifts
  UPDATE public.vehicles 
  SET 
    status = 'available',
    driver_id = NULL,
    updated_at = NOW()
  WHERE 
    id IN (
      SELECT vehicle_id 
      FROM public.shifts 
      WHERE 
        is_active = FALSE 
        AND ended_by = 'system'
        AND shift_ended_at::DATE = CURRENT_DATE
    );

  -- Update trip statuses for expired shifts
  UPDATE public.trips 
  SET 
    status = 'completed',
    ended_at = (CURRENT_DATE + INTERVAL '23:59:59')::TIMESTAMPTZ,
    is_shift_active = FALSE,
    shift_ended_at = (CURRENT_DATE + INTERVAL '23:59:59')::TIMESTAMPTZ,
    shift_ended_by = 'system',
    updated_at = NOW()
  WHERE 
    is_shift_active = TRUE
    AND status = 'active'
    AND shift_started_at < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 6. CREATE SHIFT MANAGEMENT FUNCTIONS
-- =====================================================

-- Function to start a shift
CREATE OR REPLACE FUNCTION public.start_shift(
  p_driver_id UUID,
  p_vehicle_id UUID,
  p_route_id UUID
)
RETURNS UUID AS $$
DECLARE
  v_shift_id UUID;
  v_operator_id UUID;
BEGIN
  -- Get operator_id from vehicle
  SELECT operator_id INTO v_operator_id 
  FROM public.vehicles 
  WHERE id = p_vehicle_id;

  -- Check if driver is available
  IF NOT EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = p_driver_id 
    AND role = 'driver' 
    AND driver_status = 'available'
  ) THEN
    RAISE EXCEPTION 'Driver is not available for shift';
  END IF;

  -- Check if vehicle is available
  IF NOT EXISTS (
    SELECT 1 FROM public.vehicles 
    WHERE id = p_vehicle_id 
    AND status = 'available'
  ) THEN
    RAISE EXCEPTION 'Vehicle is not available';
  END IF;

  -- Check if route is active
  IF NOT EXISTS (
    SELECT 1 FROM public.routes 
    WHERE id = p_route_id 
    AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION 'Route is not active';
  END IF;

  -- Create shift record
  INSERT INTO public.shifts (
    driver_id, 
    vehicle_id, 
    route_id, 
    operator_id,
    shift_started_at,
    is_active
  ) VALUES (
    p_driver_id, 
    p_vehicle_id, 
    p_route_id, 
    v_operator_id,
    NOW(),
    TRUE
  ) RETURNING id INTO v_shift_id;

  -- Update driver status
  UPDATE public.users 
  SET 
    driver_status = 'on_shift',
    updated_at = NOW()
  WHERE id = p_driver_id;

  -- Update vehicle status
  UPDATE public.vehicles 
  SET 
    status = 'in_use',
    driver_id = p_driver_id,
    updated_at = NOW()
  WHERE id = p_vehicle_id;

  RETURN v_shift_id;
END;
$$ LANGUAGE plpgsql;

-- Function to end a shift
CREATE OR REPLACE FUNCTION public.end_shift(
  p_shift_id UUID,
  p_ended_by TEXT DEFAULT 'driver'
)
RETURNS void AS $$
DECLARE
  v_driver_id UUID;
  v_vehicle_id UUID;
BEGIN
  -- Get shift details
  SELECT driver_id, vehicle_id 
  INTO v_driver_id, v_vehicle_id
  FROM public.shifts 
  WHERE id = p_shift_id AND is_active = TRUE;

  IF v_driver_id IS NULL THEN
    RAISE EXCEPTION 'Shift not found or already ended';
  END IF;

  -- Update shift record
  UPDATE public.shifts 
  SET 
    shift_ended_at = NOW(),
    is_active = FALSE,
    ended_by = p_ended_by,
    updated_at = NOW()
  WHERE id = p_shift_id;

  -- Update driver status
  UPDATE public.users 
  SET 
    driver_status = 'available',
    updated_at = NOW()
  WHERE id = v_driver_id;

  -- Update vehicle status
  UPDATE public.vehicles 
  SET 
    status = 'available',
    driver_id = NULL,
    updated_at = NOW()
  WHERE id = v_vehicle_id;

  -- Update any active trips for this shift
  UPDATE public.trips 
  SET 
    status = 'completed',
    ended_at = NOW(),
    is_shift_active = FALSE,
    shift_ended_at = NOW(),
    shift_ended_by = p_ended_by,
    updated_at = NOW()
  WHERE 
    driver_id = v_driver_id 
    AND status = 'active'
    AND is_shift_active = TRUE;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 7. CREATE TRIGGERS FOR AUTOMATIC UPDATES
-- =====================================================

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to shifts table
CREATE TRIGGER update_shifts_updated_at
  BEFORE UPDATE ON public.shifts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- 8. CREATE VIEWS FOR EASY QUERYING
-- =====================================================

-- View for active shifts with driver and vehicle info
CREATE OR REPLACE VIEW public.active_shifts AS
SELECT 
  s.id as shift_id,
  s.shift_started_at,
  s.total_trips_completed,
  s.total_passengers_served,
  d.full_name as driver_name,
  d.id as driver_id,
  v.plate_number as vehicle_plate,
  v.id as vehicle_id,
  r.full_route_name as route_name,
  r.id as route_id,
  op.full_name as operator_name,
  op.id as operator_id
FROM public.shifts s
JOIN public.users d ON s.driver_id = d.id
JOIN public.vehicles v ON s.vehicle_id = v.id
JOIN public.routes r ON s.route_id = r.id
JOIN public.users op ON s.operator_id = op.id
WHERE s.is_active = TRUE;

-- View for shift history
CREATE OR REPLACE VIEW public.shift_history AS
SELECT 
  s.id as shift_id,
  s.shift_started_at,
  s.shift_ended_at,
  s.ended_by,
  s.total_trips_completed,
  s.total_passengers_served,
  s.total_distance_km,
  d.full_name as driver_name,
  v.plate_number as vehicle_plate,
  r.full_route_name as route_name,
  op.full_name as operator_name,
  CASE 
    WHEN s.shift_ended_at IS NOT NULL 
    THEN EXTRACT(EPOCH FROM (s.shift_ended_at - s.shift_started_at))/3600
    ELSE NULL 
  END as shift_duration_hours
FROM public.shifts s
JOIN public.users d ON s.driver_id = d.id
JOIN public.vehicles v ON s.vehicle_id = v.id
JOIN public.routes r ON s.route_id = r.id
JOIN public.users op ON s.operator_id = op.id
WHERE s.is_active = FALSE
ORDER BY s.shift_started_at DESC;

-- =====================================================
-- 9. SAMPLE DATA FOR TESTING
-- =====================================================

-- Insert sample routes (if not exists)
INSERT INTO public.routes (route_code, origin, destination, suffix, full_route_name, distance_km, estimated_duration_minutes, operator_id) 
SELECT 
  'SJ-CAB-VIA-MUNOZ', 
  'San Jose City', 
  'Cabanatuan', 
  'VIA MUNOZ TALAVERA ROAD', 
  'San Jose City - Cabanatuan VIA MUNOZ TALAVERA ROAD', 
  45.5, 
  60, 
  (SELECT id FROM public.users WHERE role = 'operator' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM public.routes WHERE route_code = 'SJ-CAB-VIA-MUNOZ'
);

-- =====================================================
-- 10. COMMENTS AND DOCUMENTATION
-- =====================================================

COMMENT ON TABLE public.shifts IS 'Driver shift management - tracks when drivers start/end shifts with specific vehicles and routes';
COMMENT ON TABLE public.shift_trips IS 'Links shifts to individual trips for tracking and analytics';
COMMENT ON FUNCTION public.start_shift IS 'Starts a new shift for a driver with a specific vehicle and route';
COMMENT ON FUNCTION public.end_shift IS 'Ends an active shift and resets driver/vehicle statuses';
COMMENT ON FUNCTION public.cleanup_expired_shifts IS 'Automatically cleans up expired shifts at midnight';
COMMENT ON VIEW public.active_shifts IS 'Shows all currently active shifts with driver, vehicle, and route information';
COMMENT ON VIEW public.shift_history IS 'Shows completed shift history with duration and statistics';
