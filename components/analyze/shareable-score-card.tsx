import React, { forwardRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AnalysisResult, RoundType, GroupBreakdown, RoundRatingBreakdown } from '@/lib/types';
import { getRatingTier } from '@/lib/rating';
import { normalizeBreakdown } from '@/lib/rating';
import { GroupColors } from '@/constants/theme';
import { RankBadgeIcon } from '@/components/ui/rank-badge-icon';

interface ShareableScoreCardProps {
  rating: number;
  roundType: RoundType;
  analysis: AnalysisResult;
  ratingBreakdown: RoundRatingBreakdown | any | null;
  roundDate: string;
  careerRating?: number;
}

export const ShareableScoreCard = forwardRef<View, ShareableScoreCardProps>(
  ({ rating, roundType, analysis, ratingBreakdown, roundDate, careerRating }, ref) => {
    const tier = getRatingTier(rating);
    const careerTier = careerRating ? getRatingTier(careerRating) : null;
    const normalized = normalizeBreakdown(ratingBreakdown);
    const dateStr = new Date(roundDate).toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const groups: { key: keyof GroupBreakdown; label: string; color: string }[] = [
      { key: 'offense', label: 'Offense', color: GroupColors.offense },
      { key: 'defense', label: 'Defense', color: GroupColors.defense },
      { key: 'conditioning', label: 'Conditioning', color: GroupColors.conditioning },
    ];

    return (
      <View ref={ref} style={styles.card} collapsable={false}>
        {/* Accent line at top */}
        <View style={styles.accentLine} />

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.brand}>STRYK</Text>
          <Text style={styles.typeLabel}>{roundType.toUpperCase()} ROUND</Text>
        </View>

        {/* Rank badge — centered, prominent */}
        {careerRating != null && careerRating > 0 && careerTier && (
          <View style={styles.badgeSection}>
            <View style={[styles.badgeGlow, { shadowColor: careerTier.color }]}>
              <RankBadgeIcon tier={careerTier.label} color={careerTier.color} size={1.1} unlocked />
            </View>
          </View>
        )}

        {/* Round score hero */}
        <View style={styles.ratingSection}>
          <Text style={styles.roundScoreLabel}>ROUND SCORE</Text>
          <Text style={[styles.ratingValue, { color: tier.color }]}>{rating}</Text>
          <View style={[styles.tierBadge, { backgroundColor: tier.color + '20', borderColor: tier.color + '40' }]}>
            <Text style={[styles.tierText, { color: tier.color }]}>{tier.label}</Text>
          </View>
        </View>

        {/* Separator */}
        <View style={styles.separator} />

        {/* Group breakdown bars */}
        {normalized && (
          <View style={styles.groupsSection}>
            {groups.map(g => (
              <View key={g.key} style={styles.groupRow}>
                <Text style={styles.groupLabel}>{g.label}</Text>
                <View style={styles.groupBarTrack}>
                  <View style={[styles.groupBarFill, {
                    width: `${normalized.groups[g.key]}%`,
                    backgroundColor: g.color,
                  }]} />
                </View>
                <Text style={[styles.groupValue, { color: g.color }]}>
                  {normalized.groups[g.key]}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.dateText}>{dateStr}</Text>
          <Text style={styles.footerText}>AI-analyzed by Stryk</Text>
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    width: 360,
    backgroundColor: '#0A0A0F',
    borderRadius: 24,
    padding: 28,
    gap: 20,
    overflow: 'hidden',
  },
  accentLine: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 3,
    backgroundColor: '#FF3B30',
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FF3B30',
    letterSpacing: 4,
  },
  typeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 2,
  },
  badgeSection: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  badgeGlow: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 8,
  },
  roundScoreLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.35)',
    letterSpacing: 3,
  },
  ratingSection: {
    alignItems: 'center',
    gap: 6,
  },
  ratingValue: {
    fontSize: 72,
    fontWeight: '900',
    letterSpacing: -3,
  },
  tierBadge: {
    paddingHorizontal: 20,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  tierText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2.5,
    textTransform: 'uppercase',
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginHorizontal: 20,
  },
  groupsSection: {
    gap: 12,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  groupLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    width: 85,
    letterSpacing: 0.5,
  },
  groupBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  groupBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  groupValue: {
    fontSize: 14,
    fontWeight: '900',
    width: 28,
    textAlign: 'right',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  dateText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.3)',
  },
  footerText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.3)',
  },
});
