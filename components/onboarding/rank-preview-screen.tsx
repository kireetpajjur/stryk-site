import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, ScrollView } from 'react-native';
import { Colors, Spacing, Glass, RatingTiers } from '@/constants/theme';
import { RankBadgeIcon } from '@/components/ui/rank-badge-icon';

interface RankPreviewScreenProps {
  active: boolean;
}

const TIER_DESCRIPTIONS: Record<string, string> = {
  Novice: 'Starting your journey — learning the fundamentals',
  Amateur: 'Building solid basics — consistent technique',
  Contender: 'Sharpening your game — ready to compete',
  Fighter: 'Proven skills — dangerous in the ring',
  Elite: 'Top-tier talent — mastery of the craft',
  Champion: 'The pinnacle — complete fighter',
};

export function RankPreviewScreen({ active }: RankPreviewScreenProps) {
  const animations = useRef(
    RatingTiers.map(() => new Animated.Value(0))
  ).current;

  useEffect(() => {
    if (active) {
      const staggered = animations.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          delay: index * 120,
          useNativeDriver: true,
        })
      );
      Animated.stagger(120, staggered).start();
    }
  }, [active]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.title}>The Rank System</Text>
        <Text style={styles.subtitle}>
          Your Fighter Rating reflects your real boxing ability across offense, defense, and conditioning. Climb the ranks as you train and improve.
        </Text>
      </View>

      <View style={styles.tierList}>
        {RatingTiers.map((tier, index) => (
          <Animated.View
            key={tier.label}
            style={[
              styles.tierRow,
              {
                opacity: animations[index],
                transform: [
                  {
                    translateX: animations[index].interpolate({
                      inputRange: [0, 1],
                      outputRange: [40, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.badgeWrap}>
              <RankBadgeIcon tier={tier.label} color={tier.color} size={0.9} unlocked />
            </View>
            <View style={styles.tierInfo}>
              <View style={styles.tierHeader}>
                <Text style={[styles.tierLabel, { color: tier.color }]}>
                  {tier.label}
                </Text>
                <Text style={styles.tierRange}>
                  {tier.min} — {tier.max}
                </Text>
              </View>
              <Text style={styles.tierDesc}>
                {TIER_DESCRIPTIONS[tier.label]}
              </Text>
            </View>
          </Animated.View>
        ))}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>HOW RATINGS WORK</Text>
        <Text style={styles.infoText}>
          Your rating is built from AI video analysis and training sessions. Upload bag, pad, or sparring footage for the most accurate assessment — the more you train, the higher you climb.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  tierList: {
    gap: 8,
    marginBottom: Spacing.lg,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 12,
  },
  badgeWrap: {
    width: 48,
    alignItems: 'center',
  },
  tierInfo: {
    flex: 1,
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierLabel: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  tierRange: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tierDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  infoCard: {
    backgroundColor: Colors.accent + '08',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.accent + '20',
    padding: Spacing.md,
  },
  infoTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 2,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
});
