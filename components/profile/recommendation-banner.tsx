import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { RatingBreakdown, RoundRatingBreakdown, CareerBreakdown, TrainingMode } from '@/lib/types';
import { getRecommendation } from '@/lib/rating';

interface RecommendationBannerProps {
  breakdown: RatingBreakdown | RoundRatingBreakdown | CareerBreakdown;
  onPress: (mode: TrainingMode) => void;
}

export function RecommendationBanner({ breakdown, onPress }: RecommendationBannerProps) {
  const rec = getRecommendation(breakdown);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress(rec.mode)}
      activeOpacity={0.7}
    >
      <Text style={styles.label}>RECOMMENDED</Text>
      <Text style={styles.message}>{rec.message}</Text>
      <Text style={styles.cta}>Start Training →</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 2,
    marginBottom: Spacing.xs,
  },
  message: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  cta: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.accent,
    marginTop: Spacing.sm,
  },
});
