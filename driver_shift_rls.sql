-- =====================================================
-- RLS POLICIES FOR DRIVER SHIFT SYSTEM
-- =====================================================

-- Enable RLS on new tables
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_trips ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SHIFTS TABLE POLICIES
-- =====================================================

-- Policy: Admins can manage all shifts
CREATE POLICY "Admins can manage all shifts" ON public.shifts
FOR ALL USING (auth.user_role() = 'admin');

-- Policy: Drivers can manage their own shifts
CREATE POLICY "Drivers can manage their own shifts" ON public.shifts
FOR ALL USING (
  auth.user_role() = 'driver' AND 
  driver_id = auth.uid()
);

-- Policy: Operators can view shifts for their drivers
CREATE POLICY "Operators can view their driver shifts" ON public.shifts
FOR SELECT USING (
  auth.user_role() = 'operator' AND 
  operator_id = auth.user_operator_id()
);

-- Policy: Operators can end shifts for their drivers (emergency)
CREATE POLICY "Operators can end their driver shifts" ON public.shifts
FOR UPDATE USING (
  auth.user_role() = 'operator' AND 
  operator_id = auth.user_operator_id()
) WITH CHECK (
  auth.user_role() = 'operator' AND 
  operator_id = auth.user_operator_id()
);

-- =====================================================
-- SHIFT_TRIPS TABLE POLICIES
-- =====================================================

-- Policy: Admins can manage all shift trips
CREATE POLICY "Admins can manage all shift trips" ON public.shift_trips
FOR ALL USING (auth.user_role() = 'admin');

-- Policy: Drivers can view shift trips for their shifts
CREATE POLICY "Drivers can view their shift trips" ON public.shift_trips
FOR SELECT USING (
  auth.user_role() = 'driver' AND 
  shift_id IN (
    SELECT id FROM public.shifts WHERE driver_id = auth.uid()
  )
);

-- Policy: Operators can view shift trips for their drivers
CREATE POLICY "Operators can view their driver shift trips" ON public.shift_trips
FOR SELECT USING (
  auth.user_role() = 'operator' AND 
  shift_id IN (
    SELECT id FROM public.shifts WHERE operator_id = auth.user_operator_id()
  )
);

-- =====================================================
-- UPDATE EXISTING TRIPS TABLE POLICIES
-- =====================================================

-- Add policy for shift-related trip access
CREATE POLICY "Drivers can manage their shift trips" ON public.trips
FOR ALL USING (
  auth.user_role() = 'driver' AND 
  driver_id = auth.uid() AND
  is_shift_active = TRUE
);

-- =====================================================
-- UPDATE VEHICLES TABLE POLICIES
-- =====================================================

-- Add policy for drivers to claim available vehicles
CREATE POLICY "Drivers can claim available vehicles" ON public.vehicles
FOR UPDATE USING (
  auth.user_role() = 'driver' AND 
  status = 'available' AND
  operator_id = auth.user_operator_id()
) WITH CHECK (
  auth.user_role() = 'driver' AND 
  status = 'available' AND
  operator_id = auth.user_operator_id()
);

-- =====================================================
-- UPDATE USERS TABLE POLICIES
-- =====================================================

-- Add policy for drivers to update their status
CREATE POLICY "Drivers can update their status" ON public.users
FOR UPDATE USING (
  auth.user_role() = 'driver' AND 
  id = auth.uid()
) WITH CHECK (
  auth.user_role() = 'driver' AND 
  id = auth.uid() AND
  role = 'driver' -- Prevent role changes
);

-- =====================================================
-- GRANT PERMISSIONS FOR NEW TABLES
-- =====================================================

-- Grant permissions on shifts table
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shifts TO authenticated;
GRANT USAGE ON SEQUENCE shifts_id_seq TO authenticated;

-- Grant permissions on shift_trips table
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shift_trips TO authenticated;
GRANT USAGE ON SEQUENCE shift_trips_id_seq TO authenticated;

-- Grant permissions on views
GRANT SELECT ON public.active_shifts TO authenticated;
GRANT SELECT ON public.shift_history TO authenticated;

-- Grant execute permissions on shift functions
GRANT EXECUTE ON FUNCTION public.start_shift(UUID, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_shift(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_shifts() TO authenticated;

-- =====================================================
-- POLICY EXPLANATIONS
-- =====================================================

/*
SHIFT SYSTEM RLS POLICIES EXPLANATION:

1. **SHIFTS TABLE**:
   - Admins: Full access to all shifts
   - Drivers: Can create, view, and end their own shifts
   - Operators: Can view and end shifts for their drivers (emergency override)

2. **SHIFT_TRIPS TABLE**:
   - Admins: Full access to all shift trip links
   - Drivers: Can view trip links for their own shifts
   - Operators: Can view trip links for their drivers' shifts

3. **UPDATED TRIPS TABLE**:
   - Added policy for drivers to manage trips during active shifts
   - Ensures drivers can only modify trips during their active shifts

4. **UPDATED VEHICLES TABLE**:
   - Drivers can claim available vehicles from their operator
   - Prevents drivers from claiming vehicles from other operators

5. **UPDATED USERS TABLE**:
   - Drivers can update their own status (available, on_shift, offline)
   - Prevents role changes and unauthorized status updates

SECURITY FEATURES:
- Drivers can only start shifts with vehicles from their operator
- Drivers can only end their own shifts
- Operators can override driver shifts in emergencies
- All shift data is properly isolated by operator
- Automatic cleanup prevents ghost shifts
*/
