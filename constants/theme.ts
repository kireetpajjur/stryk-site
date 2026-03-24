import { Platform } from 'react-native';

export const Colors = {
  background: '#0A0A0F',
  surface: '#141419',
  surfaceLight: '#1E1E26',
  accent: '#FF3B30',
  accentDark: '#CC2F26',
  gold: '#FFD700',
  goldDark: '#B8A000',
  text: '#FFFFFF',
  textSecondary: '#9A9AAF',
  textMuted: '#5A5A6E',
  border: '#2A2A35',
  success: '#34C759',
  warning: '#FF9500',
  error: '#FF3B30',
  tabBar: '#0F0F14',
  tabIconDefault: '#5A5A6E',
  tabIconSelected: '#FF3B30',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    mono: 'Menlo',
  },
  default: {
    sans: 'System',
    mono: 'monospace',
  },
});

export const Glass = {
  bg: 'rgba(255, 255, 255, 0.03)',
  bgLight: 'rgba(255, 255, 255, 0.06)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderLight: 'rgba(255, 255, 255, 0.12)',
  glow: 'rgba(255, 255, 255, 0.04)',
};

export const GroupColors = {
  offense: '#FF3B30',
  defense: '#007AFF',
  conditioning: '#34C759',
  nutrition: '#FF9500',
} as const;

export const RatingTiers = [
  { min: 0, max: 199, label: 'Novice', color: '#8E8E93' },
  { min: 200, max: 399, label: 'Amateur', color: '#34C759' },
  { min: 400, max: 599, label: 'Contender', color: '#007AFF' },
  { min: 600, max: 799, label: 'Fighter', color: '#AF52DE' },
  { min: 800, max: 899, label: 'Elite', color: '#FFD700' },
  { min: 900, max: 1000, label: 'Champion', color: '#FF3B30' },
] as const;
