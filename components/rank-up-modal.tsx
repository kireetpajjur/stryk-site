import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';
import { RankBadgeIcon } from '@/components/ui/rank-badge-icon';

interface RankChangeModalProps {
  visible: boolean;
  tierLabel: string;
  tierColor: string;
  rating: number;
  direction: 'up' | 'down';
  onViewProfile: () => void;
  onDismiss: () => void;
}

// Keep backward-compat export name
export function RankUpModal({
  visible,
  tierLabel,
  tierColor,
  rating,
  direction = 'up',
  onViewProfile,
  onDismiss,
}: RankChangeModalProps) {
  const isRankUp = direction === 'up';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Badge glow ring */}
          <View style={[styles.glowRing, { borderColor: tierColor + '40' }]}>
            <View style={[styles.badgeContainer, { backgroundColor: tierColor + '10' }]}>
              <RankBadgeIcon tier={tierLabel} color={tierColor} size={1.8} unlocked />
            </View>
          </View>

          {/* Title */}
          <Text style={[styles.rankTitle, { color: tierColor }]} numberOfLines={1} adjustsFontSizeToFit>
            {isRankUp ? 'RANK UP!' : 'RANK CHANGE'}
          </Text>

          {/* Subtitle */}
          <Text style={styles.subtitle}>
            {isRankUp
              ? 'You\'ve reached a new rank!'
              : 'Your rank has changed'}
          </Text>

          {/* Tier badge */}
          <View style={[styles.tierBadge, { backgroundColor: tierColor + '18' }]}>
            <Text style={[styles.tierBadgeText, { color: tierColor }]}>{tierLabel}</Text>
          </View>

          {/* Rating */}
          <Text style={styles.ratingText}>
            Fighter Score: <Text style={[styles.ratingValue, { color: tierColor }]}>{rating}</Text>
          </Text>

          {/* Buttons */}
          <View style={styles.buttons}>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: tierColor }]}
              onPress={onViewProfile}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>View Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={onDismiss}
              activeOpacity={0.7}
            >
              <Text style={styles.secondaryButtonText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  glowRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  badgeContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankTitle: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  tierBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.md,
  },
  tierBadgeText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  ratingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
  },
  ratingValue: {
    fontWeight: '900',
    fontSize: 16,
  },
  buttons: {
    width: '100%',
    gap: Spacing.sm,
  },
  primaryButton: {
    height: 48,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  secondaryButton: {
    height: 44,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Glass.bgLight,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
