import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    View
} from 'react-native';
import { clearAppCache, debugDatabaseState, fixDatabaseInconsistency, getCurrentUser, signUp } from '../api/supabase';
import ModernLoginFlow from '../components/ModernLoginFlow';
import ModernSignUpFlow from '../components/ModernSignUpFlow';
import { BodyText, Button, Card, Heading1, Heading2, Input } from '../components/ui';
import { colors, spacing } from '../config/theme';
import { useAuth } from '../hooks/useAuth';
import { debugAuthIssue, resendConfirmationEmail, resetPassword } from '../utils/debugAuth';
import { resetOnboarding } from '../utils/onboardingUtils';
import { testSupabaseConnection } from '../utils/testConnection';

export default function AuthScreen() {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [useModernLogin, setUseModernLogin] = useState<boolean>(true);
  const { signIn, loading } = useAuth();

  const handleModernLoginSuccess = () => {
    // Login successful - navigation will be handled by auth state change
    console.log('Modern login successful');
  };

  const handleSwitchToSignUp = () => {
    setIsSignUp(true);
    setUseModernLogin(false);
  };

  const handleUseTraditionalLogin = () => {
    setUseModernLogin(false);
    setIsSignUp(false);
  };

  const handleSignUpSuccess = () => {
    // Sign up successful - navigation will be handled by auth state change
    console.log('Sign up successful');
  };

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (isSignUp) {
      if (!fullName) {
        Alert.alert('Error', 'Please enter your full name');
        return;
      }
    }

    try {
      const { data, error } = isSignUp 
        ? await signUp(email, password, 'passenger', fullName, phone)
        : await signIn(email, password);

      if (error) {
        Alert.alert('Error', error.message);
      } else {
        if (isSignUp) {
          Alert.alert('Success', 'Passenger account created successfully! You can now sign in.');
          setIsSignUp(false);
          // Clear form
          setFullName('');
          setPhone('');
        }
        // Navigation will be handled automatically by the auth state change
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    }
  };

  const handleDebugConnection = async () => {
    Alert.alert('Debug', 'Testing database connection...');
    
    try {
      console.log('🔍 Starting debug connection test...');
      
      // Test environment variables (removed - function doesn't exist)
      
      // Test Supabase connection
      const connectionResult = await testSupabaseConnection();
      
      // Test database functions (removed - function doesn't exist)
      
      // Test user authentication
      const { user: currentUser, error: userError } = await getCurrentUser();
      
      let debugMessage = '🔍 Debug Results:\n\n';
      debugMessage += `🌐 Environment Variables:\n`;
      debugMessage += `  • URL: ${envVars.urlSet ? '✅ Set' : '❌ Missing'}\n`;
      debugMessage += `  • Key: ${envVars.keySet ? '✅ Set' : '❌ Missing'}\n\n`;
      debugMessage += `🔗 Supabase Connection: ${connectionResult ? '✅ SUCCESS' : '❌ FAILED'}\n`;
      debugMessage += `⚙️ Database Functions: ${functionsResult ? '✅ SUCCESS' : '❌ FAILED'}\n`;
      debugMessage += `👤 User Authentication: ${userError ? '❌ FAILED' : '✅ SUCCESS'}\n`;
      
      if (currentUser) {
        debugMessage += `📊 Current User: ${currentUser.email || 'Not logged in'}\n`;
        debugMessage += `📊 User Role: ${(currentUser as any).profile?.role || 'Unknown'}\n`;
      }
      
      if (userError) {
        debugMessage += `❌ Auth Error: ${userError.message}\n`;
      }
      
      debugMessage += '\n📱 Check console for detailed logs.';
      
      Alert.alert('Debug Results', debugMessage);
      
    } catch (error) {
      console.error('Debug test failed:', error);
      Alert.alert('Debug Error', `Debug test failed: ${error}`);
    }
  };

  const handleDebugLogin = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email first');
      return;
    }

    Alert.alert('Debug', 'Checking login issue...');

    try {
      const result = await debugAuthIssue(email);
      
      let message = `🔍 Login Debug Results for ${email}:\n\n`;
      message += `Status: ${result.success ? '✅ Found' : '❌ Issue Found'}\n`;
      message += `Message: ${result.message}\n\n`;
      
      if (result.needsConfirmation) {
        message += `📧 Email not confirmed! Check your email for confirmation link.\n\n`;
        message += `Would you like to resend the confirmation email?`;
        
        Alert.alert('Email Not Confirmed', message, [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Resend Email', 
            onPress: async () => {
              const resendResult = await resendConfirmationEmail(email);
              if (resendResult.success) {
                Alert.alert('Success', 'Confirmation email sent! Check your inbox.');
              } else {
                Alert.alert('Error', 'Failed to resend confirmation email.');
              }
            }
          }
        ]);
      } else if (result.needsPasswordReset) {
        message += `🔑 Password is incorrect.\n\n`;
        message += `Would you like to reset your password?`;
        
        Alert.alert('Wrong Password', message, [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Reset Password', 
            onPress: async () => {
              const resetResult = await resetPassword(email);
              if (resetResult.success) {
                Alert.alert('Success', 'Password reset email sent! Check your inbox.');
              } else {
                Alert.alert('Error', 'Failed to send password reset email.');
              }
            }
          }
        ]);
      } else if (!result.success) {
        message += `🔧 Possible Solutions:\n`;
        message += `• Try registering again\n`;
        message += `• Check if email is correct\n`;
        message += `• Contact support if issue persists`;
        
        Alert.alert('Login Issue Found', message, [
          { text: 'OK' },
          { 
            text: 'Reset Password', 
            onPress: async () => {
              const resetResult = await resetPassword(email);
              if (resetResult.success) {
                Alert.alert('Success', 'Password reset email sent! Check your inbox.');
              } else {
                Alert.alert('Error', 'Failed to send password reset email.');
              }
            }
          }
        ]);
      } else {
        message += `✅ User account is properly set up.\n`;
        message += `If you still can't login, try:\n`;
        message += `• Double-check your password\n`;
        message += `• Reset your password`;
        
        Alert.alert('Account Found', message, [
          { text: 'OK' },
          { 
            text: 'Reset Password', 
            onPress: async () => {
              const resetResult = await resetPassword(email);
              if (resetResult.success) {
                Alert.alert('Success', 'Password reset email sent! Check your inbox.');
              } else {
                Alert.alert('Error', 'Failed to send password reset email.');
              }
            }
          }
        ]);
      }
      
    } catch (error) {
      console.error('Debug login failed:', error);
      Alert.alert('Debug Error', `Debug failed: ${error}`);
    }
  };

  const handleDebugDatabase = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email first');
      return;
    }

    try {
      console.log('🔍 Starting debug database state...');
      
      const result = await debugDatabaseState(email);
      console.log('🔍 Debug database result:', result);
      
      Alert.alert(
        'Debug Database State', 
        `Result: ${JSON.stringify(result, null, 2)}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('❌ Debug database error:', error);
      Alert.alert('Debug Error', `Error: ${error}`);
    }
  };

  const handleFixDatabaseInconsistency = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email first');
      return;
    }

    try {
      console.log('🔧 Starting database inconsistency fix...');
      
      const result = await fixDatabaseInconsistency(email);
      console.log('🔧 Fix result:', result);
      
      Alert.alert(
        'Database Fix Result', 
        `Success: ${result.success}\nMessage: ${result.message}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('❌ Database fix error:', error);
      Alert.alert('Fix Error', `Error: ${error}`);
    }
  };

  const handleClearAppCache = async () => {
    try {
      console.log('🧹 Starting app cache clear...');
      
      const result = await clearAppCache();
      console.log('🧹 Cache clear result:', result);
      
      Alert.alert(
        'Cache Clear Result', 
        `Success: ${result.success}\nMessage: ${result.message}`,
        [
          { 
            text: 'OK',
            onPress: () => {
              // Restart the app or refresh data
              Alert.alert('Info', 'Please restart the app to see fresh data');
            }
          }
        ]
      );
    } catch (error) {
      console.error('❌ Cache clear error:', error);
      Alert.alert('Cache Clear Error', `Error: ${error}`);
    }
  };

  // Show modern login flow for login
  if (useModernLogin && !isSignUp) {
    return (
      <ModernLoginFlow
        onLoginSuccess={handleModernLoginSuccess}
        onSwitchToSignUp={handleSwitchToSignUp}
        onUseTraditionalLogin={handleUseTraditionalLogin}
      />
    );
  }

  // Show modern sign up flow for signup
  if (isSignUp) {
    return (
      <ModernSignUpFlow
        onSignUpSuccess={handleSignUpSuccess}
        onSwitchToLogin={() => {
          setIsSignUp(false);
          setUseModernLogin(true);
        }}
      />
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Card style={styles.formContainer} padding="large">
          <View style={styles.header}>
            <Heading1 color={colors.primary}>Abang</Heading1>
            <Heading2>
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </Heading2>
            <BodyText textAlign="center">
              {isSignUp 
                ? 'Create a passenger account to start your journey' 
                : 'Sign in to access your dashboard'
              }
            </BodyText>
            {isSignUp && (
              <BodyText textAlign="center" style={styles.infoText}>
                Create a passenger account to find and join trips{'\n'}
                Driver, Operator, and Admin accounts are created by administrators
              </BodyText>
            )}
          </View>

          <Input
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            required
          />


          {isSignUp && (
            <Input
              label="Full Name"
              placeholder="Enter your full name"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              editable={!loading}
              required
            />
          )}

          {isSignUp && (
            <Input
              label="Phone Number"
              placeholder="Enter your phone number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              editable={!loading}
            />
          )}


          <Input
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            editable={!loading}
            required
          />

          <Button
            title={isSignUp ? 'Sign Up' : 'Sign In'}
            onPress={handleAuth}
            disabled={loading}
            loading={loading}
            fullWidth
            style={{ marginTop: spacing.sm }}
          />

        <Button
          title={isSignUp 
            ? 'Already have an account? Sign In' 
            : "Don't have an account? Sign Up"
          }
          onPress={() => {
            if (isSignUp) {
              // Switch to modern login
              setUseModernLogin(true);
              setIsSignUp(false);
            } else {
              // Switch to sign up
              setIsSignUp(true);
            }
          }}
          disabled={loading}
          variant="ghost"
          size="small"
          style={{ marginTop: spacing.sm }}
        />

        {/* Debug Buttons */}
        <View style={styles.debugContainer}>
          <Button
            title="🔍 Debug DB Connection"
            onPress={handleDebugConnection}
            disabled={loading}
            variant="outline"
            size="small"
            style={{ marginBottom: spacing.sm }}
          />
          
          <Button
            title="🔐 Debug Login Issue"
            onPress={handleDebugLogin}
            disabled={loading || !email}
            variant="outline"
            size="small"
            style={{ marginBottom: spacing.sm }}
          />
          
          <Button
            title="🗄️ Debug Database State"
            onPress={handleDebugDatabase}
            disabled={loading || !email}
            variant="outline"
            size="small"
            style={{ marginBottom: spacing.sm }}
          />
          
          <Button
            title="🔧 Fix Database Inconsistency"
            onPress={handleFixDatabaseInconsistency}
            disabled={loading || !email}
            variant="outline"
            size="small"
            style={{ marginBottom: spacing.sm }}
          />
          
          <Button
            title="🧹 Clear App Cache"
            onPress={handleClearAppCache}
            disabled={loading}
            variant="outline"
            size="small"
            style={{ marginBottom: spacing.sm }}
          />
          
          <Button
            title="🔄 Reset Onboarding"
            onPress={async () => {
              await resetOnboarding();
              Alert.alert('Success', 'Onboarding has been reset. Restart the app to see onboarding flow.');
            }}
            disabled={loading}
            variant="ghost"
            size="small"
            style={{ marginBottom: spacing.sm }}
          />

          <Button
            title="⏭️ Skip Onboarding"
            onPress={async () => {
              // Mark onboarding as completed
              const AsyncStorage = require('@react-native-async-storage/async-storage').default;
              await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
              await AsyncStorage.setItem('hasCompletedPermissions', 'true');
              Alert.alert('Success', 'Onboarding skipped. Restart the app to go to dashboard.');
            }}
            disabled={loading}
            variant="outline"
            size="small"
            style={{ marginBottom: spacing.sm }}
          />

          <Button
            title="🚀 Force Dashboard"
            onPress={async () => {
              // Mark onboarding as completed and force navigation
              const AsyncStorage = require('@react-native-async-storage/async-storage').default;
              await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
              await AsyncStorage.setItem('hasCompletedPermissions', 'true');
              Alert.alert('Success', 'Dashboard access enabled. The app should now show the dashboard.');
            }}
            disabled={loading}
            variant="secondary"
            size="small"
          />
        </View>
        </Card>
      </ScrollView>
  </KeyboardAvoidingView>
);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  formContainer: {
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  infoText: {
    marginTop: spacing.sm,
    fontStyle: 'italic',
    opacity: 0.8,
  },
  debugContainer: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
});
