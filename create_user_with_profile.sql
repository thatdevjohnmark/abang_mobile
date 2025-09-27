-- Create a database function to handle user profile creation
-- This function can bypass RLS for user creation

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

-- Test the function
SELECT 'User profile creation function created successfully!' as message;
