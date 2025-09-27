import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';
import { getRedirectUrl } from '../config/supabase';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://mxanzdxajlylaaxmaize.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YW56ZHhhamx5bGFheG1haXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgyODc0ODMsImV4cCI6MjA3Mzg2MzQ4M30';

// Custom storage adapter to handle boolean type conversion
const customStorage = {
  getItem: async (key: string) => {
    const value = await AsyncStorage.getItem(key);
    return value;
  },
  setItem: async (key: string, value: string) => {
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string) => {
    await AsyncStorage.removeItem(key);
  },
};

// Create Supabase client with custom storage for session persistence
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: customStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Configure redirect URLs for deep linking
    // redirectTo: getRedirectUrl(), // Removed - not supported in current Supabase version
  },
  // Network optimizations for school/academic networks
  global: {
    headers: {
      'User-Agent': 'AbangMobile/1.0.0',
    },
  },
  realtime: {
    // Disable realtime for school networks to reduce bandwidth
    // enabled: false, // Removed - not supported in current Supabase version
  },
});

// Data transformation utilities
export const transformDatabaseResult = <T>(data: any): T => {
  if (!data) return data;
  
  // Handle arrays
  if (Array.isArray(data)) {
    return data.map(transformDatabaseResult) as T;
  }
  
  // Handle objects
  if (typeof data === 'object') {
    const transformed: any = {};
    for (const [key, value] of Object.entries(data)) {
      // Convert string booleans to actual booleans
      if (key === 'is_visible' && (value === 'true' || value === 'false')) {
        transformed[key] = value === 'true';
      } else {
        transformed[key] = value;
      }
    }
    return transformed as T;
  }
  
  return data as T;
};

// Auth helper functions
export const signIn = async (email: string, password: string) => {
  try {
    console.log('🔍 DEBUG: Starting signIn');
    console.log('🔍 DEBUG: Email:', email);
    console.log('🔍 DEBUG: Password length:', password.length);
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    console.log('🔍 DEBUG: SignIn result:', { data, error });
    
    if (data.user && !error) {
      console.log('✅ DEBUG: Auth signin successful, user ID:', data.user.id);
      console.log('🔍 DEBUG: User email:', data.user.email);
      console.log('🔍 DEBUG: User email confirmed:', data.user.email_confirmed_at);
      
      // Get user profile from our users table
      console.log('🔍 DEBUG: Fetching user profile...');
      const { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();
      
      console.log('🔍 DEBUG: Profile fetch result:', { userProfile, profileError });
      
      if (profileError) {
        console.error('❌ DEBUG: Error fetching user profile:', profileError);
      } else {
        console.log('✅ DEBUG: User profile found:', userProfile);
      }
      
      return { 
        data: { 
          ...data, 
          user: { ...data.user, profile: userProfile } 
        }, 
        error: profileError || error 
      };
    }
    
    console.log('❌ DEBUG: SignIn failed:', error);
    return { data, error };
  } catch (error) {
    console.error('❌ DEBUG: SignIn exception:', error);
    return { data: null, error };
  }
};

export const signUp = async (
  email: string, 
  password: string, 
  role: 'passenger' | 'driver' | 'operator' | 'admin',
  fullName?: string,
  phone?: string,
  operatorId?: string
) => {
  try {
    // First, sign up with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: getRedirectUrl(),
      },
    });
    
    if (authError || !authData.user) {
      return { data: null, error: authError };
    }
    
    // Then, create user profile using our database function (bypasses RLS)
    let finalUserData;
    const { data: userData, error: userError } = await supabase
      .rpc('create_user_profile', {
        user_id: authData.user.id,
        user_email: email,
        user_role: role,
        user_full_name: fullName,
        user_phone: phone,
        user_operator_id: operatorId,
      });
    
    if (userError) {
      console.error('Error creating user profile via RPC:', userError);
      
      // Fallback: Try direct insert if RPC function doesn't exist
      console.log('Attempting fallback: direct user profile creation...');
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email: email,
          role: role,
          full_name: fullName,
          phone: phone,
          operator_id: operatorId,
          is_visible: role === 'admin' || role === 'operator' || role === 'driver',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (fallbackError) {
        console.error('Fallback user profile creation also failed:', fallbackError);
        return { data: null, error: fallbackError };
      }
      
      console.log('Fallback user profile creation successful');
      finalUserData = fallbackData;
    } else {
      console.log('RPC user profile creation successful');
      finalUserData = userData;
    }
    
    // Note: We don't sign out here to avoid logging out the admin
    // The newly created user will be automatically signed in, but this is expected behavior
    
    return { 
      data: { 
        ...authData, 
        user: { ...authData.user, profile: finalUserData } 
      }, 
      error: null 
    };
  } catch (error) {
    return { data: null, error };
  }
};

// Admin-only function to create users without auto-login
export const createUserAsAdmin = async (
  email: string, 
  password: string, 
  role: 'passenger' | 'driver' | 'operator' | 'admin',
  fullName?: string,
  phone?: string,
  operatorId?: string
) => {
  try {
    console.log('🔧 ADMIN: Creating user without affecting admin session...');
    
    // Store current admin session before creating new user
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (!currentSession) {
      console.error('❌ No admin session found');
      return { data: null, error: { message: 'Admin session required' } };
    }
    
    console.log('✅ Admin session preserved:', currentSession.user.id);
    
    // Create Supabase Auth account first
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: getRedirectUrl(),
      },
    });
    
    if (authError || !authData.user) {
      console.error('❌ Auth creation failed:', authError);
      return { data: null, error: authError };
    }
    
    console.log('✅ Auth account created:', authData.user.id);
    
    // Create user profile directly with auth user ID
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email: email,
        role: role,
        full_name: fullName,
        phone: phone,
        operator_id: operatorId,
        is_visible: role === 'admin' || role === 'operator' || role === 'driver',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    
    if (userError) {
      console.error('❌ Profile creation failed:', userError);
      return { data: null, error: userError };
    }
    
    console.log('✅ User profile created:', userData);
    
    // Restore admin session immediately
    await supabase.auth.setSession({
      access_token: currentSession.access_token,
      refresh_token: currentSession.refresh_token,
    });
    
    console.log('✅ Admin session restored');
    
    return { 
      data: { 
        user: { 
          id: userData.id,
          email: userData.email,
          profile: userData 
        } 
      }, 
      error: null 
    };
  } catch (error) {
    console.error('❌ Error creating user:', error);
    return { data: null, error };
  }
};

// Modified signUp function that checks for existing user profile
export const signUpWithExistingProfile = async (
  email: string, 
  password: string
) => {
  try {
    console.log('🔍 DEBUG: Starting signUpWithExistingProfile');
    console.log('🔍 DEBUG: Email:', email);
    console.log('🔍 DEBUG: Password length:', password.length);
    
    // First, check if user profile exists (created by admin)
    console.log('🔍 DEBUG: Checking for existing profile...');
    const { data: existingProfile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
    
    console.log('🔍 DEBUG: Profile query result:', { existingProfile, profileError });
    
    if (profileError || !existingProfile) {
      console.log('❌ DEBUG: No existing profile found');
      return { data: null, error: { message: 'No user profile found. Please contact administrator.' } };
    }
    
    console.log('✅ DEBUG: Found existing profile:', existingProfile);
    
    // Check if user already has an auth account
    console.log('🔍 DEBUG: Checking if auth account already exists...');
    try {
      const { data: existingAuth, error: authCheckError } = await supabase.auth.signInWithPassword({
        email,
        password: 'dummy_password_to_check_if_exists'
      });
      
      if (existingAuth.user) {
        console.log('⚠️ DEBUG: Auth account already exists, trying to update profile...');
        
        // Try to sign in with the correct password
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (signInData.user && !signInError) {
          console.log('✅ DEBUG: User can already sign in, updating profile...');
          
          // Update the existing profile with the auth user ID
          const { data: updatedProfile, error: updateError } = await supabase
            .from('users')
            .update({ 
              id: signInData.user.id
            })
            .eq('email', email)
            .select()
            .single();
          
          if (updateError) {
            console.error('❌ DEBUG: Error updating profile:', updateError);
            return { data: null, error: updateError };
          }
          
          console.log('✅ DEBUG: Profile updated successfully:', updatedProfile);
          
          return { 
            data: { 
              ...signInData, 
              user: { ...signInData.user, profile: updatedProfile } 
            }, 
            error: null 
          };
        } else {
          console.log('❌ DEBUG: Auth account exists but password is wrong');
          return { data: null, error: { message: 'Invalid password. Please contact administrator for password reset.' } };
        }
      }
    } catch (checkError) {
      console.log('🔍 DEBUG: No existing auth account found, proceeding with signup...');
    }
    
    // Create Supabase Auth account
    console.log('🔍 DEBUG: Creating Supabase Auth account...');
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: getRedirectUrl(),
      },
    });
    
    console.log('🔍 DEBUG: Auth signup result:', { authData, authError });
    
    if (authError || !authData.user) {
      console.error('❌ DEBUG: Auth signup failed:', authError);
      
      // Check if it's a "User already registered" error
      if (authError?.message?.includes('already registered') || authError?.message?.includes('already exists')) {
        console.log('⚠️ DEBUG: User already registered, trying to sign in...');
        
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (signInData.user && !signInError) {
          console.log('✅ DEBUG: User can sign in, updating profile...');
          
          // Update the existing profile with the auth user ID
          const { data: updatedProfile, error: updateError } = await supabase
            .from('users')
            .update({ 
              id: signInData.user.id
            })
            .eq('email', email)
            .select()
            .single();
          
          if (updateError) {
            console.error('❌ DEBUG: Error updating profile:', updateError);
            return { data: null, error: updateError };
          }
          
          console.log('✅ DEBUG: Profile updated successfully:', updatedProfile);
          
          return { 
            data: { 
              ...signInData, 
              user: { ...signInData.user, profile: updatedProfile } 
            }, 
            error: null 
          };
        } else {
          console.log('❌ DEBUG: User already registered but password is wrong');
          return { data: null, error: { message: 'Invalid password. Please contact administrator for password reset.' } };
        }
      }
      
      return { data: null, error: authError };
    }
    
    console.log('✅ DEBUG: Auth account created successfully:', authData.user.id);
    console.log('🔍 DEBUG: Auth user email:', authData.user.email);
    console.log('🔍 DEBUG: Auth user email confirmed:', authData.user.email_confirmed_at);
    
    // Delete the old profile and create a new one with the auth user ID
    console.log('🔍 DEBUG: Deleting old profile...');
    const { error: deleteError } = await supabase
      .from('users')
      .delete()
      .eq('email', email);
    
    if (deleteError) {
      console.error('❌ DEBUG: Error deleting old profile:', deleteError);
      return { data: null, error: deleteError };
    }
    
    console.log('✅ DEBUG: Old profile deleted successfully');
    
    // Create new profile with auth user ID
    console.log('🔍 DEBUG: Creating new profile with auth user ID...');
    const { data: newProfile, error: createError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email: existingProfile.email,
        role: existingProfile.role,
        full_name: existingProfile.full_name,
        phone: existingProfile.phone,
        operator_id: existingProfile.operator_id,
        is_visible: existingProfile.is_visible,
      })
      .select()
      .single();
    
    console.log('🔍 DEBUG: New profile creation result:', { newProfile, createError });
    
    if (createError) {
      console.error('❌ DEBUG: Error creating new profile:', createError);
      return { data: null, error: createError };
    }
    
    console.log('✅ DEBUG: New profile created successfully:', newProfile);
    
    // Verify the profile was created correctly
    console.log('🔍 DEBUG: Verifying profile creation...');
    const { data: verifyProfile, error: verifyError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authData.user.id)
      .single();
    
    console.log('🔍 DEBUG: Profile verification result:', { verifyProfile, verifyError });
    
    return { 
      data: { 
        ...authData, 
        user: { ...authData.user, profile: newProfile } 
      }, 
      error: null 
    };
  } catch (error) {
    console.error('❌ DEBUG: Error in signUpWithExistingProfile:', error);
    return { data: null, error };
  }
};

// Debug function to check database state
export const debugDatabaseState = async (email: string) => {
  try {
    console.log('🔍 DEBUG: Checking database state for email:', email);
    
    // Check users table
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email);
    
    console.log('🔍 DEBUG: Users table result:', { users, usersError });
    
    // Check auth users (if we have access)
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    console.log('🔍 DEBUG: Current auth user:', { user, authError });
    
    return { users, usersError, authUser: user, authError };
  } catch (error) {
    console.error('❌ DEBUG: Error checking database state:', error);
    return { error };
  }
};

// Comprehensive database fixer
export const fixDatabaseInconsistency = async (email: string) => {
  try {
    console.log('🔧 DEBUG: Starting database inconsistency fix for:', email);
    
    // Step 1: Check if user exists in database
    const { data: existingUsers, error: usersError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email);
    
    console.log('🔧 DEBUG: Existing users check:', { existingUsers, usersError });
    
    if (usersError) {
      console.error('❌ DEBUG: Error checking users table:', usersError);
      return { success: false, error: usersError, message: 'Failed to check users table' };
    }
    
    // Step 2: Check if auth account exists
    console.log('🔧 DEBUG: Checking if auth account exists...');
    let authAccountExists = false;
    let authUserId = null;
    
    try {
      // Try to get user by email (this might not work due to RLS, but worth trying)
      const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
      
      if (authUsers && authUsers.users) {
        const authUser = authUsers.users.find(u => u.email === email);
        if (authUser) {
          authAccountExists = true;
          authUserId = authUser.id;
          console.log('🔧 DEBUG: Found auth account:', authUser.id);
        }
      }
    } catch (authCheckError) {
      console.log('🔧 DEBUG: Could not check auth accounts (expected if not admin):', authCheckError);
    }
    
    // Step 3: Determine the issue and fix it
    if (existingUsers && existingUsers.length > 0) {
      console.log('🔧 DEBUG: User exists in database:', existingUsers[0]);
      
      if (authAccountExists) {
        console.log('🔧 DEBUG: Both database and auth account exist - checking ID mismatch');
        
        const dbUser = existingUsers[0];
        if (dbUser.id !== authUserId) {
          console.log('🔧 DEBUG: ID mismatch detected - fixing...');
          
          // Update database user with correct auth ID
          const { data: updatedUser, error: updateError } = await supabase
            .from('users')
            .update({ id: authUserId })
            .eq('email', email)
            .select()
            .single();
          
          if (updateError) {
            console.error('❌ DEBUG: Failed to update user ID:', updateError);
            return { success: false, error: updateError, message: 'Failed to update user ID' };
          }
          
          console.log('✅ DEBUG: User ID updated successfully:', updatedUser);
          return { success: true, message: 'User ID mismatch fixed' };
        } else {
          console.log('✅ DEBUG: User ID matches - no fix needed');
          return { success: true, message: 'User data is consistent' };
        }
      } else {
        console.log('🔧 DEBUG: Database user exists but no auth account - user needs to signup');
        return { success: true, message: 'User exists in database but needs to complete signup process' };
      }
    } else {
      console.log('🔧 DEBUG: No user in database');
      
      if (authAccountExists) {
        console.log('🔧 DEBUG: Auth account exists but no database user - this is a problem');
        return { success: false, message: 'Auth account exists but no database user - data corruption detected' };
      } else {
        console.log('🔧 DEBUG: Neither database nor auth account exists - user was never created');
        return { success: true, message: 'User was never created - admin needs to create user again' };
      }
    }
  } catch (error) {
    console.error('❌ DEBUG: Error in fixDatabaseInconsistency:', error);
    return { success: false, error, message: 'Failed to fix database inconsistency' };
  }
};

// Clear app cache and refresh data
export const clearAppCache = async () => {
  try {
    console.log('🧹 DEBUG: Clearing app cache...');
    
    // Clear any cached user data
    await supabase.auth.signOut();
    
    // Clear AsyncStorage
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.clear();
    
    console.log('✅ DEBUG: App cache cleared');
    return { success: true, message: 'App cache cleared successfully' };
  } catch (error) {
    console.error('❌ DEBUG: Error clearing app cache:', error);
    return { success: false, error, message: 'Failed to clear app cache' };
  }
};

export const signOut = async () => {
  try {
    const { error } = await supabase.auth.signOut();
    return { error };
  } catch (error) {
    return { error };
  }
};

export const getCurrentUser = async () => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    // If no user is authenticated, return null without error
    if (!user || error) {
      return { user: null, error: null };
    }
    
    // Only query the users table if we have an authenticated user
    try {
      const { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (profileError) {
        console.error('Error fetching user profile:', profileError);
        
        // If user doesn't exist in users table, don't create a default profile
        // This prevents accidentally creating passenger profiles for admin-created users
        if (profileError.code === 'PGRST116') { // No rows returned
          console.log('User not found in users table. This might be an admin-created user that needs proper profile setup.');
          return { user: null, error: { message: 'User profile not found. Please contact administrator.' } };
        }
        
        // Return the auth user even if profile fetch fails
        return { user, error: null };
      }
      
      return { 
        user: { ...user, profile: userProfile }, 
        error: null 
      };
    } catch (profileError) {
      console.error('Error in profile query:', profileError);
      // Return the auth user even if profile query fails
      return { user, error: null };
    }
  } catch (error) {
    console.error('Error in getCurrentUser:', error);
    return { user: null, error: null };
  }
};

// Get all operators for driver registration
export const getOperators = async () => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email')
      .eq('role', 'operator');
    return { data, error };
  } catch (error) {
    return { data: null, error };
  }
};

// Update user profile
export const updateUserProfile = async (userId: string, updates: {
  full_name?: string;
  phone?: string;
  is_visible?: boolean;
}) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();
    return { data, error };
  } catch (error) {
    return { data: null, error };
  }
};

// Database helper functions for vehicles
export const getVehicles = async () => {
  try {
    const { data, error } = await supabase
      .from('vehicles')
      .select('*');
    return { data, error };
  } catch (error) {
    return { data: null, error };
  }
};

export const updateVehicleLocation = async (vehicleId: string, latitude: number, longitude: number) => {
  try {
    const { data, error } = await supabase
      .from('vehicles')
      .update({ 
        latitude, 
        longitude,
        updated_at: new Date().toISOString()
      })
      .eq('id', vehicleId);
    return { data, error };
  } catch (error) {
    return { data: null, error };
  }
};

// Realtime subscription for vehicle locations
export const subscribeToVehicleUpdates = (callback: (payload: any) => void) => {
  return supabase
    .channel('vehicle-locations')
    .on('postgres_changes', 
      { event: '*', schema: 'public', table: 'vehicles' },
      callback
    )
    .subscribe();
};

// Create user account while preserving current session
export const createUserWithSessionPreservation = async (
  email: string,
  password: string,
  role: 'passenger' | 'driver' | 'operator' | 'admin',
  fullName?: string,
  phone?: string,
  operatorId?: string
) => {
  try {
    console.log('🔧 Creating user with session preservation...');
    
    // Store current session details
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (!currentSession) {
      return { data: null, error: { message: 'No active session found' } };
    }
    
    console.log('✅ Current session preserved:', currentSession.user.id);
    console.log('Current user email:', currentSession.user.email);
    
    // Create a new Supabase client instance for the new user creation
    // This prevents session interference
    const tempSupabase = createClient(
      process.env.EXPO_PUBLIC_SUPABASE_URL!,
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          autoRefreshToken: true,
          persistSession: false, // Don't persist the temp session
          detectSessionInUrl: false
        }
      }
    );
    
    // Create auth account using the temporary client
    const { data: authData, error: authError } = await tempSupabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: undefined,
      },
    });
    
    if (authError) {
      console.error('❌ Auth creation failed:', authError);
      
      // If auth account already exists, that's fine - we can still create the profile
      if (authError.message?.includes('already registered') || authError.message?.includes('already exists')) {
        console.log('⚠️ Auth account already exists, creating profile only');
        // Continue with profile creation using a generated UUID
      } else {
        return { data: null, error: authError };
      }
    }
    
    console.log('✅ Auth account created:', authData.user?.id);
    
    // Create user profile using the original client (with admin session)
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert({
        id: authData?.user?.id || undefined, // Use auth user ID if available, otherwise let DB generate one
        email,
        role,
        full_name: fullName,
        phone,
        operator_id: operatorId,
        is_visible: role === 'admin' || role === 'operator' || role === 'driver',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    
    if (userError) {
      console.error('❌ Profile creation failed:', userError);
      return { data: null, error: userError };
    }
    
    console.log('✅ User profile created:', userData);
    
    // Verify the original session is still intact
    const { data: { session: verifySession } } = await supabase.auth.getSession();
    if (verifySession?.user?.id === currentSession.user.id) {
      console.log('✅ Session verification successful - admin session is still active');
    } else {
      console.error('❌ Session verification failed - admin session was lost');
      // Try to restore the session
      console.log('🔄 Attempting to restore admin session...');
      const { data: restoreData, error: restoreError } = await supabase.auth.setSession({
        access_token: currentSession.access_token,
        refresh_token: currentSession.refresh_token,
      });
      
      if (restoreError) {
        console.error('❌ Failed to restore session:', restoreError);
      } else {
        console.log('✅ Admin session restored successfully');
      }
    }
    
    return { 
      data: { 
        user: { 
          id: userData.id,
          email: userData.email,
          profile: userData 
        } 
      }, 
      error: null 
    };
  } catch (error) {
    console.error('❌ Error in createUserWithSessionPreservation:', error);
    return { data: null, error };
  }
};