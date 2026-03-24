import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type ScreenState = 'landing' | 'signin' | 'signup';

export default function SignInScreen() {
  const { signInWithEmail, signUpWithEmail, signInWithApple } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [screenState, setScreenState] = useState<ScreenState>('landing');

  const formSlide = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const landingOpacity = useRef(new Animated.Value(1)).current;

  const showForm = (state: 'signin' | 'signup') => {
    setEmail('');
    setPassword('');
    setScreenState(state);
    Animated.parallel([
      Animated.spring(formSlide, {
        toValue: 0,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }),
      Animated.timing(landingOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const hideForm = () => {
    Animated.parallel([
      Animated.spring(formSlide, {
        toValue: SCREEN_HEIGHT,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }),
      Animated.timing(landingOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setScreenState('landing');
    });
  };

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please enter both email and password.');
      return;
    }

    try {
      setLoading(true);
      if (screenState === 'signup') {
        await signUpWithEmail(email.trim(), password);
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } catch (error: any) {
      Alert.alert(
        screenState === 'signup' ? 'Sign Up Failed' : 'Sign In Failed',
        error.message || 'Something went wrong',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Hero image area — pushed down so subject is visible */}
      <View style={styles.heroContainer}>
        <Image
          source={require('@/assets/images/get-started.jpg')}
          style={styles.heroImage}
          resizeMode="cover"
        />
        {/* Top gradient — fade for logo legibility */}
        <LinearGradient
          colors={[Colors.background, 'rgba(10,10,15,0.5)', 'transparent']}
          locations={[0, 0.4, 1]}
          style={styles.heroGradientTop}
        />
        {/* Bottom gradient — fade into background for text */}
        <LinearGradient
          colors={['transparent', 'rgba(10,10,15,0.4)', 'rgba(10,10,15,0.75)', Colors.background]}
          locations={[0, 0.3, 0.65, 1]}
          style={styles.heroGradient}
        />
      </View>

      {/* Top logo — always visible */}
      <Animated.View style={[styles.topBar, { opacity: landingOpacity }]}>
        <Text style={styles.logoText}>STRYK</Text>
      </Animated.View>

      {/* Landing content */}
      <Animated.View style={[styles.landingContent, { opacity: landingOpacity }]}>
        <View style={styles.textContent}>
          <Text style={styles.headline}>Train Smarter. Fight Better.</Text>
          <Text style={styles.subtitle}>
            AI-powered boxing analysis and guided training to elevate your game
          </Text>
        </View>

        <View style={styles.ctaContainer}>
          {Platform.OS === 'ios' && (
            <TouchableOpacity
              style={styles.appleButton}
              onPress={async () => {
                try {
                  setAppleLoading(true);
                  await signInWithApple();
                } catch (error: any) {
                  if (error.code !== 'ERR_REQUEST_CANCELED') {
                    Alert.alert('Sign In Failed', error.message || 'Something went wrong');
                  }
                } finally {
                  setAppleLoading(false);
                }
              }}
              disabled={appleLoading}
              activeOpacity={0.8}
            >
              {appleLoading ? (
                <ActivityIndicator color={Colors.background} />
              ) : (
                <>
                  <Text style={styles.appleIcon}>{'\uF8FF'}</Text>
                  <Text style={styles.appleButtonText}>Continue with Apple</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.getStartedButton}
            onPress={() => showForm('signup')}
            activeOpacity={0.8}
          >
            <Text style={styles.getStartedText}>Get Started</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.signInLink}
            onPress={() => showForm('signin')}
            activeOpacity={0.7}
          >
            <Text style={styles.signInLinkText}>Sign In</Text>
          </TouchableOpacity>

          <Text style={styles.legalText}>
            By continuing, you agree to our{' '}
            <Text style={styles.legalLink} onPress={() => Linking.openURL('https://stryk.app/terms')}>
              Terms of Use
            </Text>
            {' '}and{' '}
            <Text style={styles.legalLink} onPress={() => Linking.openURL('https://stryk.app/privacy')}>
              Privacy Policy
            </Text>
          </Text>
        </View>
      </Animated.View>

      {/* Auth form overlay */}
      <Animated.View
        style={[
          styles.formOverlay,
          { transform: [{ translateY: formSlide }] },
        ]}
        pointerEvents={screenState === 'landing' ? 'none' : 'auto'}
      >
        <KeyboardAvoidingView
          style={styles.formKeyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.formContainer}>
            {/* Handle bar */}
            <View style={styles.handleBar} />

            {/* Back button */}
            <TouchableOpacity style={styles.backButton} onPress={hideForm} activeOpacity={0.7}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>

            {/* Form header */}
            <Text style={styles.formTitle}>
              {screenState === 'signup' ? 'Create Account' : 'Welcome Back'}
            </Text>
            <Text style={styles.formSubtitle}>
              {screenState === 'signup'
                ? 'Start your boxing journey with Stryk'
                : 'Sign in to continue training'}
            </Text>

            {/* Form fields */}
            <View style={styles.fields}>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={Colors.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={Colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                textContentType={screenState === 'signup' ? 'newPassword' : 'password'}
              />

              <TouchableOpacity
                style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color={Colors.text} />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {screenState === 'signup' ? 'Create Account' : 'Sign In'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Toggle */}
            <TouchableOpacity
              style={styles.toggleButton}
              onPress={() => {
                setEmail('');
                setPassword('');
                setScreenState(screenState === 'signup' ? 'signin' : 'signup');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.toggleText}>
                {screenState === 'signup'
                  ? 'Already have an account? '
                  : "Don't have an account? "}
                <Text style={styles.toggleHighlight}>
                  {screenState === 'signup' ? 'Sign In' : 'Sign Up'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // Hero
  heroContainer: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.05,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT * 0.7,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroGradientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '35%',
  },
  heroGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },

  // Top logo
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 90,
    alignItems: 'center',
    zIndex: 10,
  },
  logoText: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: 10,
  },

  // Landing
  landingContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingBottom: 50,
  },
  textContent: {
    marginBottom: 40,
  },
  headline: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 34,
    letterSpacing: -0.5,
    marginBottom: Spacing.md,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textSecondary,
    lineHeight: 22,
  },

  // CTAs
  ctaContainer: {
    gap: Spacing.md,
  },
  appleButton: {
    backgroundColor: Colors.text,
    borderRadius: BorderRadius.xl,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  appleIcon: {
    fontSize: 20,
    color: Colors.background,
  },
  appleButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.background,
  },
  getStartedButton: {
    borderRadius: BorderRadius.xl,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  getStartedText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  signInLink: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  signInLinkText: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  legalText: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
  legalLink: {
    color: Colors.textSecondary,
    textDecorationLine: 'underline',
  },

  // Form overlay
  formOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
  },
  formKeyboard: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  formContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: 50,
    borderTopWidth: 1,
    borderColor: Glass.border,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textMuted,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: Spacing.md,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  formTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  formSubtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
  },
  fields: {
    gap: Spacing.sm,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 15,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  submitButton: {
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.md,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  toggleButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  toggleText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  toggleHighlight: {
    color: Colors.accent,
    fontWeight: '600',
  },
});
