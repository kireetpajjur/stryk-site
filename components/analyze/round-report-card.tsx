import { TouchableOpacity, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';
import { Round } from '@/lib/types';
import { getRatingTier } from '@/lib/rating';
import { IconSymbol } from '@/components/ui/icon-symbol';

interface RoundReportCardProps {
  round: Round;
  onPress: () => void;
}

export function RoundReportCard({ round, onPress }: RoundReportCardProps) {
  const isProcessing = round.status === 'uploading' || round.status === 'processing';
  const isFailed = round.status === 'failed';
  const tier = round.rating ? getRatingTier(round.rating) : null;

  const date = new Date(round.created_at);
  const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateString = date.toLocaleDateString([], { month: 'short', day: 'numeric' });

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      disabled={isProcessing}
      activeOpacity={0.7}
    >
      <View style={styles.left}>
        {/* Type badge with accent */}
        <View style={[styles.typeBadge, tier && { borderColor: tier.color + '25' }]}>
          <Text style={styles.typeText}>{round.type.toUpperCase()}</Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.date}>{dateString} at {timeString}</Text>
          {round.analysis && (
            <View style={styles.statsRow}>
              <View style={styles.statChip}>
                <Text style={styles.statChipText}>{round.analysis.punch_count} punches</Text>
              </View>
              <View style={styles.statChip}>
                <Text style={styles.statChipText}>{round.analysis.punches_per_minute} PPM</Text>
              </View>
            </View>
          )}
          {isProcessing && (
            <View style={styles.processingRow}>
              <ActivityIndicator size="small" color={Colors.accent} />
              <Text style={styles.processingText}>
                {round.status === 'uploading' ? 'Uploading...' : 'Analyzing...'}
              </Text>
            </View>
          )}
          {isFailed && (
            <Text style={styles.failedText}>Analysis failed</Text>
          )}
        </View>
      </View>

      {tier && round.rating !== null && (
        <View style={styles.ratingSection}>
          <Text style={[styles.rating, { color: tier.color }]}>{round.rating}</Text>
          <View style={[styles.tierLabel, { backgroundColor: tier.color + '15' }]}>
            <Text style={[styles.tierText, { color: tier.color }]}>{tier.label}</Text>
          </View>
        </View>
      )}

      {/* Arrow indicator for completed */}
      {round.status === 'completed' && (
        <IconSymbol name="chevron.right" size={14} color={Colors.textMuted} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 18,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Glass.border,
    gap: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  typeBadge: {
    backgroundColor: Glass.bgLight,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  typeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  date: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  statChip: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statChipText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  processingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: 2,
  },
  processingText: {
    fontSize: 12,
    color: Colors.accent,
    fontWeight: '600',
  },
  failedText: {
    fontSize: 12,
    color: Colors.error,
    fontWeight: '600',
    marginTop: 2,
  },
  ratingSection: {
    alignItems: 'center',
    gap: 2,
    minWidth: 52,
  },
  rating: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -1,
  },
  tierLabel: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  tierText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
