-- ============================================
-- TEST SCRIPT: Available Vehicles for Drivers
-- ============================================

-- This script helps test the available vehicles functionality
-- Run these queries to verify the driver-vehicle relationship

-- 1. Check if you have any drivers with operator assignments
SELECT 
    u.id as driver_id,
    u.email as driver_email,
    u.full_name as driver_name,
    u.operator_id,
    op.email as operator_email,
    op.full_name as operator_name
FROM users u
LEFT JOIN users op ON u.operator_id = op.id
WHERE u.role = 'driver'
ORDER BY u.created_at DESC;

-- 2. Check available vehicles for each operator
SELECT 
    v.id as vehicle_id,
    v.plate_number,
    v.capacity,
    v.body_number,
    v.status,
    v.is_visible,
    v.operator_id,
    op.email as operator_email,
    op.full_name as operator_name,
    CASE 
        WHEN v.driver_id IS NULL THEN 'Available'
        ELSE 'Assigned to Driver'
    END as availability_status
FROM vehicles v
LEFT JOIN users op ON v.operator_id = op.id
WHERE v.is_visible = true
ORDER BY v.operator_id, v.plate_number;

-- 3. Check vehicles that should be available for drivers
SELECT 
    v.id as vehicle_id,
    v.plate_number,
    v.capacity,
    v.body_number,
    v.operator_id,
    op.email as operator_email,
    COUNT(d.id) as drivers_count
FROM vehicles v
LEFT JOIN users op ON v.operator_id = op.id
LEFT JOIN users d ON d.operator_id = v.operator_id AND d.role = 'driver'
WHERE v.status = 'available' 
  AND v.is_visible = true 
  AND v.driver_id IS NULL
GROUP BY v.id, v.plate_number, v.capacity, v.body_number, v.operator_id, op.email
ORDER BY v.operator_id, v.plate_number;

-- 4. Test query that matches the app's loadAvailableVehicles function
-- Replace 'YOUR_OPERATOR_ID' with an actual operator ID from query #1
/*
SELECT 
    id, 
    plate_number, 
    capacity, 
    body_number, 
    status, 
    is_visible
FROM vehicles
WHERE operator_id = 'YOUR_OPERATOR_ID'
  AND driver_id IS NULL
  AND status = 'available'
  AND is_visible = true;
*/

-- 5. Create test data (if needed)
-- Uncomment and run these if you need test data

/*
-- Create a test operator
INSERT INTO users (email, role, full_name, is_visible)
VALUES ('test-operator@example.com', 'operator', 'Test Operator', true);

-- Get the operator ID (replace with actual ID from above)
-- INSERT INTO users (email, role, full_name, operator_id, is_visible)
-- VALUES ('test-driver@example.com', 'driver', 'Test Driver', 'OPERATOR_ID_HERE', true);

-- Create test vehicles for the operator
-- INSERT INTO vehicles (plate_number, capacity, operator_id, status, is_visible)
-- VALUES 
--   ('ABC-123', 20, 'OPERATOR_ID_HERE', 'available', true),
--   ('XYZ-789', 15, 'OPERATOR_ID_HERE', 'available', true),
--   ('DEF-456', 25, 'OPERATOR_ID_HERE', 'available', true);
*/

-- 6. Troubleshooting queries

-- Check if any drivers are missing operator assignments
SELECT 
    id, email, full_name, role, operator_id
FROM users 
WHERE role = 'driver' AND operator_id IS NULL;

-- Check if any vehicles are missing operator assignments
SELECT 
    id, plate_number, capacity, operator_id, status
FROM vehicles 
WHERE operator_id IS NULL;

-- Check for vehicles that are assigned to drivers but marked as available
SELECT 
    v.id, v.plate_number, v.status, v.driver_id,
    d.email as driver_email, d.full_name as driver_name
FROM vehicles v
LEFT JOIN users d ON v.driver_id = d.id
WHERE v.status = 'available' AND v.driver_id IS NOT NULL;
