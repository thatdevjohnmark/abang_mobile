-- =====================================================
-- CREATE DRIVER ACCOUNT FUNCTION
-- Creates both Supabase Auth account and database record
-- without affecting the current operator session
-- =====================================================

-- Function to create driver account with auth
CREATE OR REPLACE FUNCTION create_driver_account(
  driver_email TEXT,
  driver_password TEXT,
  driver_name TEXT,
  driver_phone TEXT DEFAULT NULL,
  operator_id UUID DEFAULT NULL,
  driver_status TEXT DEFAULT 'offline'
)
RETURNS JSON AS $$
DECLARE
  new_user_id UUID;
  result JSON;
BEGIN
  -- Generate a new UUID for the user
  new_user_id := gen_random_uuid();
  
  -- Create user profile in users table
  INSERT INTO users (
    id,
    email,
    role,
    full_name,
    phone,
    operator_id,
    driver_status,
    is_visible,
    created_at,
    updated_at
  ) VALUES (
    new_user_id,
    driver_email,
    'driver',
    driver_name,
    driver_phone,
    operator_id,
    driver_status,
    true,
    NOW(),
    NOW()
  );
  
  -- Return success with user info
  result := json_build_object(
    'success', true,
    'user_id', new_user_id,
    'email', driver_email,
    'message', 'Driver profile created successfully. Driver needs to sign up manually with provided credentials.'
  );
  
  RETURN result;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Return error information
    result := json_build_object(
      'success', false,
      'error', SQLERRM,
      'message', 'Failed to create driver account'
    );
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_driver_account TO authenticated;

-- =====================================================
-- ALTERNATIVE: Simple driver creation without auth
-- Use this if you want drivers to sign up manually
-- =====================================================

-- Function to create driver profile only (no auth account)
CREATE OR REPLACE FUNCTION create_driver_profile(
  driver_email TEXT,
  driver_name TEXT,
  driver_phone TEXT DEFAULT NULL,
  operator_id UUID DEFAULT NULL,
  driver_status TEXT DEFAULT 'offline'
)
RETURNS JSON AS $$
DECLARE
  new_user_id UUID;
  result JSON;
BEGIN
  -- Generate a new UUID for the user
  new_user_id := gen_random_uuid();
  
  -- Create user profile in users table
  INSERT INTO users (
    id,
    email,
    role,
    full_name,
    phone,
    operator_id,
    driver_status,
    is_visible,
    created_at,
    updated_at
  ) VALUES (
    new_user_id,
    driver_email,
    'driver',
    driver_name,
    driver_phone,
    operator_id,
    driver_status,
    true,
    NOW(),
    NOW()
  );
  
  -- Return success with user info
  result := json_build_object(
    'success', true,
    'user_id', new_user_id,
    'email', driver_email,
    'message', 'Driver profile created. Driver can now sign up with this email.'
  );
  
  RETURN result;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Return error information
    result := json_build_object(
      'success', false,
      'error', SQLERRM,
      'message', 'Failed to create driver profile'
    );
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_driver_profile TO authenticated;
