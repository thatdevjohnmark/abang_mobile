// Supabase configuration for deep linking
export const supabaseConfig = {
  // Deep link scheme for your app
  scheme: 'abangmobile',
  
  // Redirect URLs for different environments
  redirectUrls: {
    development: 'abangmobile://auth/callback',
    production: 'abangmobile://auth/callback',
  },
  
  // Email confirmation settings
  emailConfirmation: {
    enabled: true,
    redirectTo: 'abangmobile://auth/confirm',
  },
  
  // Password reset settings
  passwordReset: {
    redirectTo: 'abangmobile://auth/reset',
  },
};

// Get the current redirect URL based on environment
export const getRedirectUrl = () => {
  const isDevelopment = __DEV__;
  return isDevelopment 
    ? supabaseConfig.redirectUrls.development 
    : supabaseConfig.redirectUrls.production;
};
