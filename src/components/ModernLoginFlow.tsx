import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { signIn, supabase } from '../api/supabase';
import { spacing } from '../config/theme';
import { resetPassword } from '../utils/debugAuth';
import { BodyText, Button, Heading1, Input } from './ui';

interface ModernLoginFlowProps {
  onLoginSuccess: () => void;
  onSwitchToSignUp: () => void;
  onUseTraditionalLogin?: () => void;
}

type LoginStep = 'email' | 'password';

const ModernLoginFlow: React.FC<ModernLoginFlowProps> = ({
  onLoginSuccess,
  onSwitchToSignUp,
  onUseTraditionalLogin,
}) => {
  const [currentStep, setCurrentStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [emailExists, setEmailExists] = useState<boolean | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
  // Animation values
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  // Start floating animation
  useEffect(() => {
    const startFloating = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(floatAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    startFloating();
  }, [floatAnim]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const checkEmailExists = async (email: string): Promise<boolean> => {
    try {
      // Check if email exists in Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: 'dummy_password_to_check_existence'
      });

      // If we get a specific error about wrong password, email exists
      if (error?.message?.includes('Invalid login credentials') || 
          error?.message?.includes('Invalid email or password')) {
        return true; // Email exists but password is wrong
      }

      // If we get other errors, email might not exist
      return false;
    } catch (error) {
      console.error('Error checking email existence:', error);
      return false;
    }
  };

  const handleEmailContinue = async () => {
    if (!email.trim()) {
      setEmailError('Please enter your email address');
      return;
    }

    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setEmailError('');

    try {
      const exists = await checkEmailExists(email.trim());
      setEmailExists(exists);

      if (exists) {
        // Email exists, proceed to password step
        animateToStep('password');
      } else {
        // Email doesn't exist
        setEmailError('No account found with this email. Please sign up.');
      }
    } catch (error) {
      console.error('Error checking email:', error);
      setEmailError('Unable to verify email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async () => {
    if (!password.trim()) {
      setPasswordError('Please enter your password');
      return;
    }

    setLoading(true);
    setPasswordError('');

    try {
      const { data, error } = await signIn(email.trim(), password);

      if (error) {
        if (error.message?.includes('Invalid login credentials') || 
            error.message?.includes('Invalid email or password')) {
          setPasswordError('Incorrect password. Try again.');
        } else {
          setPasswordError(error.message || 'Login failed. Please try again.');
        }
      } else {
        // Login successful
        onLoginSuccess();
      }
    } catch (error) {
      console.error('Login error:', error);
      setPasswordError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Email Required', 'Please enter your email address first.');
      return;
    }

    try {
      const { error } = await resetPassword(email.trim());
      
      if (error) {
        Alert.alert('Error', error.message || 'Failed to send reset email.');
      } else {
        Alert.alert(
          'Reset Email Sent',
          'Please check your email for password reset instructions.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      Alert.alert('Error', 'Failed to send reset email. Please try again.');
    }
  };

  const animateToStep = (step: LoginStep) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: step === 'password' ? -50 : 50,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentStep(step);
      slideAnim.setValue(step === 'password' ? 50 : -50);
      
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const goBackToEmail = () => {
    setPassword('');
    setPasswordError('');
    animateToStep('email');
  };


  const renderEmailStep = () => (
    <View style={styles.container}>
          {/* Hero Bus Icon */}
          <View style={styles.heroContainer}>
            <Animated.View
              style={[
                styles.busIconContainer,
                {
                  transform: [
                    {
                      translateY: floatAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -10],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Image 
                source={require('../../assets/images/icons/bus3b icon.png')} 
                style={styles.busIcon}
                resizeMode="contain"
              />
            </Animated.View>
          </View>

      {/* Header */}
      <View style={styles.header}>
        <Heading1 style={styles.welcomeTitle}>Welcome Back</Heading1>
        <BodyText style={styles.subtitle}>Sign in to continue</BodyText>
      </View>

      {/* Form */}
      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <Input
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (emailError) setEmailError('');
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            error={emailError}
            autoFocus
            style={styles.inputField}
          />
        </View>

        <View style={styles.inputContainer}>
          <View style={styles.passwordContainer}>
            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (passwordError) setPasswordError('');
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!loading}
              error={passwordError}
              style={[styles.inputField, styles.passwordInput]}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
              disabled={loading}
            >
              <Ionicons 
                name={showPassword ? "eye-off" : "eye"} 
                size={24} 
                color="#8E8E93" 
              />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.forgotPasswordButton}
          onPress={handleForgotPassword}
          disabled={loading}
        >
          <BodyText style={styles.forgotPasswordText}>Forgot Password?</BodyText>
        </TouchableOpacity>

        <Button
          title="Sign In"
          onPress={handlePasswordLogin}
          loading={loading}
          disabled={!validateEmail(email) || !password.trim() || loading}
          fullWidth
          style={styles.signInButton}
        />


        {/* Footer */}
        <TouchableOpacity 
          style={styles.footerButton}
          onPress={onSwitchToSignUp}
          disabled={loading}
        >
          <BodyText style={styles.footerText}>
            Don't have an account? <BodyText style={styles.signUpLink}>Sign up</BodyText>
          </BodyText>
        </TouchableOpacity>
      </View>
    </View>
  );


  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {renderEmailStep()}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA', // Light gray to white gradient background
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  heroContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingTop: spacing.lg,
  },
  busIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  busIcon: {
    width: 100,
    height: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1D1D1F',
    marginBottom: spacing.sm,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: '#8E8E93',
    fontSize: 17,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '400',
  },
  form: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  inputContainer: {
    marginBottom: spacing.md,
  },
  passwordContainer: {
    position: 'relative',
  },
  inputField: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 17,
  },
  passwordInput: {
    paddingRight: 60, // Make room for the eye button
  },
  eyeButton: {
    position: 'absolute',
    right: spacing.lg,
    top: '50%',
    transform: [{ translateY: -12 }], // Half of icon size to center it
    padding: spacing.sm,
    zIndex: 1,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginBottom: spacing.lg,
    padding: spacing.sm,
  },
  forgotPasswordText: {
    color: '#007AFF',
    fontSize: 17,
    fontWeight: '500',
  },
  signInButton: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    paddingVertical: spacing.lg,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: spacing.xl,
  },
  footerButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  footerText: {
    color: '#8E8E93',
    fontSize: 17,
    textAlign: 'center',
  },
  signUpLink: {
    color: '#007AFF',
    fontWeight: '600',
  },
});

export default ModernLoginFlow;
