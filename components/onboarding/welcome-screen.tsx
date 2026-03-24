import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Image } from 'react-native';
import { Colors, Spacing } from '@/constants/theme';

interface WelcomeScreenProps {
  active: boolean;
}

export function WelcomeScreen({ active }: WelcomeScreenProps) {
  const iconOpacity = useRef(new Animated.Value(0)).current;
  const iconTranslate = useRef(new Animated.Value(-15)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslate = useRef(new Animated.Value(20)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (active) {
      Animated.sequence([
        // Icon fades in
        Animated.parallel([
          Animated.timing(iconOpacity, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(iconTranslate, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
        // Title fades in
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(textTranslate, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
        // Subtitle fades in
        Animated.timing(subtitleOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [active]);

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        {/* Icon */}
        <Animated.View
          style={{
            opacity: iconOpacity,
            transform: [{ translateY: iconTranslate }],
            marginBottom: 32,
          }}
        >
          <Image
            source={require('@/assets/images/app-icon.png')}
            style={styles.appIcon}
            resizeMode="contain"
          />
        </Animated.View>

        {/* App name */}
        <Animated.View
          style={{
            opacity: textOpacity,
            transform: [{ translateY: textTranslate }],
          }}
        >
          <Text style={styles.appName}>STRYK</Text>
        </Animated.View>

        {/* Subtitle */}
        <Animated.View style={{ opacity: subtitleOpacity }}>
          <Text style={styles.subtitle}>BOXING APP</Text>
        </Animated.View>
      </View>

      {/* Health disclaimer */}
      <Animated.View style={[styles.disclaimerContainer, { opacity: subtitleOpacity }]}>
        <Text style={styles.disclaimer}>
          Consult a physician before starting any exercise program. Boxing involves physical risk — train safely and at your own risk.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
  },
  appIcon: {
    width: 120,
    height: 120,
    borderRadius: 28,
  },
  appName: {
    fontSize: 64,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 2,
    lineHeight: 68,
    fontStyle: 'italic',
    transform: [{ skewX: '-8deg' }],
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 8,
    marginTop: 16,
  },
  disclaimerContainer: {
    position: 'absolute',
    bottom: Spacing.lg,
    left: Spacing.lg,
    right: Spacing.lg,
  },
  disclaimer: {
    fontSize: 11,
    lineHeight: 16,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
