import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { useFonts, BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import * as SplashScreen from 'expo-splash-screen';

import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useSubscriptionCache } from '@/hooks/use-subscription';
import { supabase } from '@/lib/supabase';
import { AnalysisNotificationProvider } from '@/contexts/analysis-notification-context';
import { RankNotificationProvider } from '@/contexts/rank-notification-context';

SplashScreen.preventAutoHideAsync();

const strykDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.accent,
    background: Colors.background,
    card: Colors.surface,
    text: Colors.text,
    border: Colors.border,
    notification: Colors.accent,
  },
};

export const unstable_settings = {
  anchor: '(tabs)',
};

function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const { isSubscribed, loading: subLoading } = useSubscriptionCache();
  const segments = useSegments();
  const router = useRouter();
  const topSegment = segments[0];

  useEffect(() => {
    if (loading || subLoading) return;

    const inAuthGroup = topSegment === '(auth)';

    // No session → sign in
    if (!session) {
      if (!inAuthGroup) {
        router.replace('/(auth)/sign-in');
      }
      return;
    }

    // Has session → check onboarding status from DB (always fresh)
    let cancelled = false;

    (async () => {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('onboarding_completed')
          .eq('user_id', session.user.id)
          .single();

        if (cancelled) return;
        const completed = data?.onboarding_completed ?? false;

        if (!completed) {
          if (segments[1] !== 'onboarding') {
            router.replace('/(auth)/onboarding');
          }
        } else if (!isSubscribed) {
          // Onboarding done but no active subscription → paywall
          if (segments[1] !== ('paywall' as any)) {
            router.replace('/(auth)/paywall' as any);
          }
        } else if (inAuthGroup && segments[1] !== 'onboarding') {
          router.replace('/(tabs)');
        }
      } catch {
        if (!cancelled && segments[1] !== 'onboarding') {
          router.replace('/(auth)/onboarding');
        }
      }
    })();

    return () => { cancelled = true; };
  }, [session, loading, subLoading, isSubscribed, topSegment]);

  return (
    <AnalysisNotificationProvider>
      <RankNotificationProvider>
        {children}
      </RankNotificationProvider>
    </AnalysisNotificationProvider>
  );
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={errorStyles.container}>
          <Text style={errorStyles.icon}>!</Text>
          <Text style={errorStyles.title}>Something went wrong</Text>
          <Text style={errorStyles.message}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </Text>
          <TouchableOpacity
            style={errorStyles.retryButton}
            onPress={() => this.setState({ hasError: false, error: null })}
            activeOpacity={0.8}
          >
            <Text style={errorStyles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  icon: {
    fontSize: 48,
    fontWeight: '900',
    color: Colors.accent,
    width: 72,
    height: 72,
    lineHeight: 72,
    textAlign: 'center',
    borderRadius: 36,
    backgroundColor: 'rgba(255,59,48,0.12)',
    marginBottom: Spacing.lg,
    overflow: 'hidden',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  message: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.xl,
  },
  retryButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: BorderRadius.lg,
  },
  retryText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ BebasNeue_400Regular });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <ErrorBoundary>
    <ThemeProvider value={strykDarkTheme}>
      <AuthGate>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="analyze/[id]"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="train/workout-intro"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="train/combo-round"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="train/tempo-round"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="train/defense-drill"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="train/cardio-log"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="profile/settings"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/rating-trend"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/privacy-policy"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="nutrition/setup"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="nutrition/log-meal"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="nutrition/meal-plan"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="train/technique/[id]"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="train/session-results"
            options={{
              headerShown: false,
              presentation: 'fullScreenModal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="train/sparring-round"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="train/cardio-summary"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="train/full-workout-intro"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="train/full-workout"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="train/full-workout-results"
            options={{
              headerShown: false,
              presentation: 'fullScreenModal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="train/score-trends"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="train/combo-mastery"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/training-ratings"
            options={{ presentation: 'card', animation: 'slide_from_right' }}
          />
        </Stack>
      </AuthGate>
      <StatusBar style="light" />
    </ThemeProvider>
    </ErrorBoundary>
  );
}
