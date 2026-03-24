import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { RatingTiers } from '@/constants/theme';
import { getRatingTier } from '@/lib/rating';
import { RankBadgeIcon } from '@/components/ui/rank-badge-icon';

interface BadgeShelfProps {
  careerRating: number;
  onPress?: () => void;
}

export function BadgeShelf({ careerRating, onPress }: BadgeShelfProps) {
  const currentTier = getRatingTier(careerRating);

  return (
    <TouchableOpacity style={styles.container} activeOpacity={0.7} onPress={onPress}>
      <Text style={styles.title}>RANK BADGES</Text>
      <View style={styles.shelf}>
        {RatingTiers.map((tier) => {
          const isUnlocked = careerRating >= tier.min;
          const isCurrent = tier.label === currentTier.label;

          return (
            <View key={tier.label} style={styles.badgeContainer}>
              {isCurrent && (
                <View style={[styles.currentGlow, { backgroundColor: tier.color + '15' }]} />
              )}
              <RankBadgeIcon tier={tier.label} color={tier.color} unlocked={isUnlocked} />
              <Text
                style={[
                  styles.badgeLabel,
                  isUnlocked ? { color: tier.color } : { color: Colors.textMuted },
                  isCurrent && styles.currentLabel,
                ]}
                numberOfLines={1}
              >
                {tier.label}
              </Text>
              {isCurrent && (
                <View style={[styles.currentDot, { backgroundColor: tier.color }]} />
              )}
            </View>
          );
        })}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 14,
  },
  shelf: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  badgeContainer: {
    alignItems: 'center',
    flex: 1,
    position: 'relative',
  },
  currentGlow: {
    position: 'absolute',
    top: -4,
    width: 56,
    height: 68,
    borderRadius: 16,
  },
  badgeLabel: {
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginTop: 2,
  },
  currentLabel: {
    fontWeight: '900',
  },
  currentDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
});
