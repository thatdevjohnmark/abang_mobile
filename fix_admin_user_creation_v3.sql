-- Fix admin user creation - Version 3
-- This version checks admin role from JWT token instead of current user context

-- Drop the existing function if it exists
DROP FUNCTION IF EXISTS public.admin_create_user(TEXT, TEXT, TEXT, TEXT, UUID);

-- Create a function that allows admin to create users (bypasses RLS)
CREATE OR REPLACE FUNCTION public.admin_create_user(
  user_email TEXT,
  user_role TEXT,
  user_full_name TEXT DEFAULT NULL,
  user_phone TEXT DEFAULT NULL,
  user_operator_id UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  result JSON;
  admin_user_id UUID;
  current_user_role TEXT;
BEGIN
  -- Get current user ID
  admin_user_id := auth.uid();
  
  -- Check if current user is admin by looking at JWT token
  current_user_role := COALESCE(
    (auth.jwt() ->> 'role')::TEXT,
    (SELECT role FROM public.users WHERE id = admin_user_id)
  );
  
  -- If JWT doesn't have role, check database
  IF current_user_role IS NULL THEN
    SELECT role INTO current_user_role
    FROM public.users 
    WHERE id = admin_user_id;
  END IF;
  
  -- Check if current user is admin
  IF current_user_role != 'admin' THEN
    RAISE EXCEPTION 'Only admins can create users. Current role: %', current_user_role;
  END IF;
  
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
    gen_random_uuid(),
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
  WHERE u.email = user_email;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.admin_create_user(TEXT, TEXT, TEXT, TEXT, UUID) TO authenticated;
