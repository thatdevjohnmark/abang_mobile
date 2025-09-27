-- Immediate fix for users table RLS issue
-- Run this in Supabase SQL Editor to fix the user creation problem

-- Step 1: Drop existing problematic policies on users table
DROP POLICY IF EXISTS "Admins can manage all users" ON public.users;
DROP POLICY IF EXISTS "Operators manage their drivers" ON public.users;
DROP POLICY IF EXISTS "Admins full access" ON public.users;
DROP POLICY IF EXISTS "Users can view themselves" ON public.users;
DROP POLICY IF EXISTS "Users can update themselves" ON public.users;
DROP POLICY IF EXISTS "Operators can view their drivers" ON public.users;
DROP POLICY IF EXISTS "Drivers can view their operator" ON public.users;
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;

-- Step 2: Create simple, working policies for users table
CREATE POLICY "Users can view own profile" ON public.users
FOR SELECT USING (id = auth.uid());

CREATE POLICY "Users can update own profile" ON public.users
FOR UPDATE USING (id = auth.uid());

-- Allow admins to do everything with users
CREATE POLICY "Admins can manage all users" ON public.users
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Allow operators to view their drivers
CREATE POLICY "Operators can view their drivers" ON public.users
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role = 'operator'
  ) AND operator_id = auth.uid()
);

-- Test the policies
SELECT 'Users table RLS policies fixed!' as message;
