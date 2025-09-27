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
import { signUp } from '../api/supabase';
import { spacing } from '../config/theme';
import { BodyText, Button, Heading1, Input } from './ui';

interface ModernSignUpFlowProps {
  onSignUpSuccess: () => void;
  onSwitchToLogin: () => void;
}

const ModernSignUpFlow: React.FC<ModernSignUpFlowProps> = ({
  onSignUpSuccess,
  onSwitchToLogin,
}) => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [emailError, setEmailError] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');
  const [nameError, setNameError] = useState<string>('');
  
  // Animation values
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

  const validatePassword = (password: string): boolean => {
    return password.length >= 6;
  };

  const handleSignUp = async () => {
    // Clear previous errors
    setEmailError('');
    setPasswordError('');
    setNameError('');

    // Validation
    if (!fullName.trim()) {
      setNameError('Please enter your full name');
      return;
    }

    if (!email.trim()) {
      setEmailError('Please enter your email address');
      return;
    }

    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }

    if (!password.trim()) {
      setPasswordError('Please enter your password');
      return;
    }

    if (!validatePassword(password)) {
      setPasswordError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await signUp(email, password, 'passenger', fullName, phone);

      if (error) {
        if (error.message.includes('already registered')) {
          setEmailError('An account with this email already exists');
        } else {
          Alert.alert('Error', error.message);
        }
      } else {
        Alert.alert(
          'Success', 
          'Account created successfully! Please check your email to confirm your account.',
          [
            {
              text: 'OK',
              onPress: () => {
                onSignUpSuccess();
                onSwitchToLogin();
              }
            }
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = () => {
    return fullName.trim() && 
           email.trim() && 
           validateEmail(email) && 
           password.trim() && 
           validatePassword(password);
  };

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
            <Heading1 style={styles.welcomeTitle}>Join Abang</Heading1>
            <BodyText style={styles.subtitle}>Create your passenger account</BodyText>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Input
                label="Full Name"
                placeholder="Enter your full name"
                value={fullName}
                onChangeText={(text) => {
                  setFullName(text);
                  if (nameError) setNameError('');
                }}
                autoCapitalize="words"
                editable={!loading}
                error={nameError}
                autoFocus
                style={styles.inputField}
              />
            </View>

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
                style={styles.inputField}
              />
            </View>

            <View style={styles.inputContainer}>
              <Input
                label="Phone Number (Optional)"
                placeholder="Enter your phone number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                editable={!loading}
                style={styles.inputField}
              />
            </View>

            <View style={styles.inputContainer}>
              <Input
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (passwordError) setPasswordError('');
                }}
                secureTextEntry
                autoCapitalize="none"
                editable={!loading}
                error={passwordError}
                style={styles.inputField}
              />
            </View>

            <Button
              title="Create Account"
              onPress={handleSignUp}
              loading={loading}
              disabled={!isFormValid() || loading}
              fullWidth
              style={styles.signUpButton}
            />

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <BodyText style={styles.dividerText}>Or continue with</BodyText>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Login */}
            <View style={styles.socialContainer}>
              <TouchableOpacity style={styles.socialButton}>
                <Ionicons name="logo-apple" size={24} color="#000" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton}>
                <Ionicons name="logo-google" size={24} color="#4285F4" />
              </TouchableOpacity>
            </View>

            {/* Footer */}
            <TouchableOpacity 
              style={styles.footerButton}
              onPress={onSwitchToLogin}
              disabled={loading}
            >
              <BodyText style={styles.footerText}>
                Already have an account? <BodyText style={styles.signInLink}>Sign in</BodyText>
              </BodyText>
            </TouchableOpacity>
          </View>
        </View>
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
  signUpButton: {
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
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E5EA',
  },
  dividerText: {
    color: '#8E8E93',
    fontSize: 15,
    marginHorizontal: spacing.md,
    fontWeight: '500',
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    gap: spacing.lg,
  },
  socialButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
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
  signInLink: {
    color: '#007AFF',
    fontWeight: '600',
  },
});

export default ModernSignUpFlow;
