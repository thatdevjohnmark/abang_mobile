// School Environment Configuration
// Use this configuration when running at school with academic IP

export const schoolConfig = {
  // Network settings for academic networks
  network: {
    timeout: 30000, // 30 seconds
    retryAttempts: 3,
    retryDelay: 1000, // 1 second
  },
  
  // Supabase settings optimized for school networks
  supabase: {
    // Keep the same URL and key, but add network optimizations
    url: 'https://mxanzdxajlylaaxmaize.supabase.co',
    anonKey: 'eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YW56ZHhhamx5bGFheG1haXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgyODc0ODMsImV4cCI6MjA3Mzg2MzQ4M30',
    
    // Network optimizations
    realtime: {
      enabled: false, // Disable realtime to reduce network usage
    },
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
  
  // Debug settings for school environment
  debug: {
    enabled: true,
    logLevel: 'info', // Reduce log verbosity
    showNetworkErrors: true,
  },
  
  // Feature flags for school environment
  features: {
    locationTracking: true,
    pushNotifications: false, // May be blocked by school network
    realtimeUpdates: false, // Reduce network usage
    analytics: false, // May be blocked
  },
};
