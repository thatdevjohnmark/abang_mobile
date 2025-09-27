-- Create Test Accounts for All User Types - Abang App
-- Paste this into your Supabase SQL Editor

-- IMPORTANT: First create these users in Supabase Auth Dashboard:
-- 1. Go to Authentication → Users → Add User
-- 2. Create users with these emails and any password you want
-- 3. Copy the User IDs and replace the UUIDs below

-- ========================================
-- CREATE TEST ACCOUNTS FOR ALL ROLES
-- ========================================

-- 1. ADMIN ACCOUNT
INSERT INTO users (
  id,
  email,
  role,
  full_name,
  phone,
  is_visible,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000001',  -- Replace with actual Supabase Auth user ID
  'admin@abang.com',
  'admin',
  'System Administrator',
  '+1234567890',
  false,
  NOW(),
  NOW()
);

-- 2. OPERATOR ACCOUNT
INSERT INTO users (
  id,
  email,
  role,
  full_name,
  phone,
  is_visible,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000002',  -- Replace with actual Supabase Auth user ID
  'operator@abang.com',
  'operator',
  'Fleet Operator',
  '+1234567891',
  false,
  NOW(),
  NOW()
);

-- 3. DRIVER ACCOUNT (belongs to operator)
INSERT INTO users (
  id,
  email,
  role,
  full_name,
  phone,
  is_visible,
  operator_id,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000003',  -- Replace with actual Supabase Auth user ID
  'driver@abang.com',
  'driver',
  'John Driver',
  '+1234567892',
  false,
  '00000000-0000-0000-0000-000000000002',  -- References operator above
  NOW(),
  NOW()
);

-- 4. PASSENGER ACCOUNT
INSERT INTO users (
  id,
  email,
  role,
  full_name,
  phone,
  is_visible,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000004',  -- Replace with actual Supabase Auth user ID
  'passenger@abang.com',
  'passenger',
  'Jane Passenger',
  '+1234567893',
  false,
  NOW(),
  NOW()
);

-- ========================================
-- CREATE TEST VEHICLES
-- ========================================

-- Create vehicles for the operator
INSERT INTO vehicles (
  id,
  plate_number,
  capacity,
  operator_id,
  status,
  current_latitude,
  current_longitude,
  is_visible,
  created_at,
  updated_at
) VALUES 
(
  '00000000-0000-0000-0000-000000000101',
  'ABC-123',
  4,
  '00000000-0000-0000-0000-000000000002',  -- Operator ID
  'available',
  14.5995,  -- Manila coordinates
  120.9842,
  true,
  NOW(),
  NOW()
),
(
  '00000000-0000-0000-0000-000000000102',
  'XYZ-789',
  6,
  '00000000-0000-0000-0000-000000000002',  -- Operator ID
  'available',
  14.6000,
  120.9850,
  true,
  NOW(),
  NOW()
);

-- ========================================
-- VERIFY CREATED ACCOUNTS
-- ========================================

-- Check all users
SELECT 
  id,
  email,
  role,
  full_name,
  phone,
  is_visible,
  operator_id,
  created_at
FROM users 
ORDER BY role, created_at;

-- Check vehicles
SELECT 
  id,
  plate_number,
  capacity,
  operator_id,
  status,
  is_visible,
  created_at
FROM vehicles 
ORDER BY created_at;

-- ========================================
-- TEST CREDENTIALS SUMMARY
-- ========================================

/*
TEST ACCOUNTS CREATED:

1. ADMIN
   Email: admin@abang.com
   Password: (set in Supabase Auth)
   Role: admin
   Can: Manage everything

2. OPERATOR  
   Email: operator@abang.com
   Password: (set in Supabase Auth)
   Role: operator
   Can: Manage drivers and vehicles

3. DRIVER
   Email: driver@abang.com
   Password: (set in Supabase Auth)
   Role: driver
   Can: Claim vehicles, manage trips
   Belongs to: operator@abang.com

4. PASSENGER
   Email: passenger@abang.com
   Password: (set in Supabase Auth)
   Role: passenger
   Can: Book rides, view trip history

VEHICLES CREATED:
- ABC-123 (4 passengers, available)
- XYZ-789 (6 passengers, available)
Both belong to operator@abang.com

NEXT STEPS:
1. Create these users in Supabase Auth Dashboard
2. Replace the UUIDs above with actual Auth user IDs
3. Run this SQL script
4. Test login with any of these accounts
*/
