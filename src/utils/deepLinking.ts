// Use RN Linking for events and Expo Linking only for parsing
import * as ExpoLinking from 'expo-linking';
import { Linking as RNLinking } from 'react-native';
import { supabase } from '../api/supabase';

export const handleDeepLink = async (url: string) => {
  try {
    // Only handle our app scheme to avoid dev server links (exp:// etc.)
    if (!url.startsWith('abangmobile://')) {
      return { success: false, error: 'Ignored non-app link' };
    }

    // Parse only after confirming the scheme to avoid exp:// pitfalls
    console.log('🔗 Handling deep link:', url);
    const parsed = ExpoLinking.parse(url);
    const path = parsed.path || '';
    const queryParams = parsed.queryParams || {} as Record<string, string | undefined>;

    // Handle email confirmation callback: abangmobile://auth/confirm or abangmobile://auth/callback
    if (path.startsWith('auth/confirm') || path.startsWith('auth/callback')) {
      const token = (queryParams['token'] || queryParams['token_hash']) as string | undefined;
      const type = (queryParams['type']) as string | undefined;

      if (token && type === 'signup') {
        console.log('🔐 Confirming email with token (hash):', token?.slice(0, 6) + '...');
        const { data, error } = await supabase.auth.verifyOtp({ token_hash: token, type: 'signup' });
        if (error) {
          console.error('❌ Email confirmation failed:', error);
          return { success: false, error };
        }
        console.log('✅ Email confirmed successfully:', data);
        return { success: true, data };
      }
    }

    return { success: false, error: 'Unrecognized app deep link' };
  } catch (error) {
    console.error('❌ Deep link handling failed:', error, { source: 'handleDeepLink' });
    return { success: false, error };
  }
};

export const setupDeepLinking = () => {
  // Handle initial URL (when app is opened via deep link)
  RNLinking.getInitialURL().then((url) => {
    if (!url) return;
    // Explicitly skip dev server links
    if (url.startsWith('exp://') || url.startsWith('http://') || url.startsWith('https://')) return;
    handleDeepLink(url).catch((e) => console.error('Deep link init error:', e));
  }).catch((e) => console.error('getInitialURL failed:', e));

  // Handle URL changes (when app is already running)
  const subscription = RNLinking.addEventListener('url', (event) => {
    try {
      handleDeepLink(event.url).catch((e) => console.error('Deep link event error:', e));
    } catch (e) {
      console.error('Deep link event handler threw:', e);
    }
  });

  return subscription;
};
