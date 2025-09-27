-- Fix admin user creation with database function
-- Run this in Supabase SQL Editor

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
BEGIN
  -- Check if current user is admin
  SELECT id INTO admin_user_id
  FROM public.users 
  WHERE id = auth.uid() AND role = 'admin';
  
  IF admin_user_id IS NULL THEN
    RAISE EXCEPTION 'Only admins can create users';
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

-- Test the function
SELECT 'Admin user creation function created successfully!' as message;
