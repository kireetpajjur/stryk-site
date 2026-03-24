import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, TouchableOpacity } from 'react-native';
import { Colors, Glass, RatingTiers } from '@/constants/theme';
import { RankBadgeIcon } from '@/components/ui/rank-badge-icon';

interface RankDetailModalProps {
  visible: boolean;
  careerRating: number;
  onClose: () => void;
}

interface TierContent {
  description: string;
  howToReach: string;
}

const TIER_CONTENT: Record<string, TierContent> = {
  Novice: {
    description:
      "You're just getting started on your boxing journey. Every champion began right here — learning fundamentals, building habits, and putting in the first reps. The path ahead is wide open.",
    howToReach:
      'Upload your first rounds and start training consistently. Focus on learning the basics: proper stance, a clean jab-cross, and keeping your hands up.',
  },
  Amateur: {
    description:
      "You've moved beyond the basics and are building real boxing skills. Your fundamentals are taking shape — punches are more intentional, your guard is becoming habitual, and you're developing rhythm.",
    howToReach:
      'Improve your offense and defense scores above 40. Train at least 3 times a week and focus on combining punches with purpose rather than throwing single shots.',
  },
  Contender: {
    description:
      "You're a serious competitor now. Your combinations flow with intent, your defense is becoming instinctive, and you can sustain output through rounds. You're building the complete skillset.",
    howToReach:
      'Push all three skill groups above 55. Work on stringing 3-4 punch combinations with defensive resets between them. Consistency in training is key at this level.',
  },
  Fighter: {
    description:
      "You fight with real craft. Your shot selection is sharp, your defense is disciplined, and your conditioning lets you maintain intensity. You understand timing, distance, and when to let your hands go.",
    howToReach:
      'Elevate all skill groups above 70. At this level, refinement matters — work on subtle timing, varied combo endings, and maintaining sharpness in the late rounds.',
  },
  Elite: {
    description:
      "You're among the best. Your technique is polished, your fight IQ is high, and you can adapt mid-round. Every punch has purpose, every movement has meaning, and your conditioning is exceptional.",
    howToReach:
      'Reach 80+ across all skill groups and train with elite consistency. Focus on the details that separate good from great — feints, angle changes, and output management.',
  },
  Champion: {
    description:
      "The pinnacle. You've mastered offense, defense, and conditioning at the highest level. Your skills are sharp, your fight IQ is elite, and you perform at your peak consistently. This is where legends live.",
    howToReach:
      'Score 90+ across all skill groups with near-perfect training consistency. Only sustained excellence across every dimension earns this rank.',
  },
};

export function RankDetailModal({ visible, careerRating, onClose }: RankDetailModalProps) {
  const currentTier =
    RatingTiers.find((t) => careerRating >= t.min && careerRating <= t.max) || RatingTiers[0];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.overlayTap} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handleBar} />

          <Text style={styles.sheetTitle}>ALL RANKS</Text>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
            {RatingTiers.map((tier, index) => {
              const content = TIER_CONTENT[tier.label] || TIER_CONTENT.Novice;
              const isUnlocked = careerRating >= tier.min;
              const isCurrent = tier.label === currentTier.label;

              return (
                <View
                  key={tier.label}
                  style={[
                    styles.rankCard,
                    isCurrent && [styles.rankCardCurrent, { borderColor: tier.color + '30' }],
                    index < RatingTiers.length - 1 && { marginBottom: 14 },
                  ]}
                >
                  {/* Rank header row */}
                  <View style={styles.rankHeader}>
                    <View style={[styles.badgeCircle, { backgroundColor: tier.color + '10' }]}>
                      <RankBadgeIcon tier={tier.label} color={tier.color} size={0.85} unlocked={isUnlocked} />
                    </View>
                    <View style={styles.rankHeaderText}>
                      <View style={styles.nameRow}>
                        <Text style={[styles.rankName, { color: isUnlocked ? tier.color : Colors.textMuted }]}>
                          {tier.label}
                        </Text>
                        {isCurrent && (
                          <View style={[styles.currentBadge, { backgroundColor: tier.color + '18' }]}>
                            <Text style={[styles.currentText, { color: tier.color }]}>CURRENT</Text>
                          </View>
                        )}
                        {!isUnlocked && (
                          <View style={styles.lockedBadge}>
                            <Text style={styles.lockedText}>LOCKED</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.ratingRange}>
                        {tier.min}{tier.max < 1000 ? `\u2013${tier.max}` : '+'} rating
                      </Text>
                    </View>
                  </View>

                  {/* Description */}
                  <Text style={[styles.description, !isUnlocked && { color: Colors.textMuted }]}>
                    {content.description}
                  </Text>

                  {/* How to reach */}
                  <View style={[styles.howToBox, { borderColor: tier.color + '12' }]}>
                    <Text style={styles.howToLabel}>
                      {isUnlocked ? 'HOW YOU GOT HERE' : 'HOW TO REACH'}
                    </Text>
                    <Text style={styles.howToText}>{content.howToReach}</Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Close button */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  overlayTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingHorizontal: 22,
    paddingBottom: 34,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: Colors.textSecondary,
    letterSpacing: 3,
    marginBottom: 16,
  },

  // Rank card
  rankCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
  },
  rankCardCurrent: {
    borderWidth: 1.5,
  },

  // Rank header
  rankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  badgeCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankHeaderText: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rankName: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  ratingRange: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  currentBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  currentText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  lockedBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  lockedText: {
    fontSize: 8,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1.2,
  },

  // Description
  description: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.text,
    marginBottom: 10,
  },

  // How to reach
  howToBox: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 10,
  },
  howToLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 5,
  },
  howToText: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textSecondary,
  },

  // Close
  closeButton: {
    backgroundColor: Glass.bgLight,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Glass.border,
    marginTop: 8,
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
});
