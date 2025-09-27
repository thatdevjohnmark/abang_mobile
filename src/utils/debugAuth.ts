import { supabase } from '../api/supabase';
import { getRedirectUrl } from '../config/supabase';

export const debugAuthIssue = async (email: string) => {
  try {
    console.log('🔍 Debugging auth issue for:', email);
    
    // Check if user exists in our users table (this works with regular permissions)
    const { data: dbUser, error: dbError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
    
    console.log('DB user found:', dbUser ? 'Yes' : 'No');
    
    if (dbUser) {
      console.log('DB user details:', dbUser);
    }
    
    if (dbError && dbError.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Error fetching DB user:', dbError);
    }
    
    // Try to sign in to test if auth user exists
    let authTestResult = null;
    try {
      // This will fail if user doesn't exist in auth, but we can catch the error
      const { data: testData, error: testError } = await supabase.auth.signInWithPassword({
        email: email,
        password: 'dummy_password_to_test_if_user_exists'
      });
      
      if (testError) {
        if (testError.message.includes('Invalid login credentials')) {
          authTestResult = 'exists_but_wrong_password';
        } else if (testError.message.includes('Email not confirmed')) {
          authTestResult = 'exists_but_not_confirmed';
        } else {
          authTestResult = 'unknown_error';
        }
      } else {
        authTestResult = 'exists_and_working';
      }
    } catch (error) {
      authTestResult = 'test_failed';
    }
    
    // Analyze the results
    if (!dbUser) {
      return {
        success: false,
        message: 'User not found in database. Please register first.',
        dbUser: null,
        authTestResult
      };
    }
    
    if (authTestResult === 'exists_but_not_confirmed') {
      return {
        success: false,
        message: 'User email not confirmed. Check your email for confirmation link.',
        dbUser,
        needsConfirmation: true,
        authTestResult
      };
    }
    
    if (authTestResult === 'exists_but_wrong_password') {
      return {
        success: false,
        message: 'User exists but password is incorrect.',
        dbUser,
        needsPasswordReset: true,
        authTestResult
      };
    }
    
    if (authTestResult === 'unknown_error') {
      return {
        success: false,
        message: 'User exists but there may be an authentication issue.',
        dbUser,
        authTestResult
      };
    }
    
    return {
      success: true,
      message: 'User found and appears to be working',
      dbUser,
      authTestResult
    };
    
  } catch (error) {
    console.error('Debug auth error:', error);
    return {
      success: false,
      message: 'Debug failed',
      error
    };
  }
};

export const resendConfirmationEmail = async (email: string) => {
  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
      options: {
        emailRedirectTo: getRedirectUrl(),
      },
    });
    
    if (error) {
      console.error('Error resending confirmation:', error);
      return { success: false, error };
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error resending confirmation:', error);
    return { success: false, error };
  }
};

export const resetPassword = async (email: string) => {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: getRedirectUrl(),
    });
    
    if (error) {
      console.error('Error resetting password:', error);
      return { success: false, error };
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error resetting password:', error);
    return { success: false, error };
  }
};
