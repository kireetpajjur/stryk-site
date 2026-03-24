import { useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing } from '@/constants/theme';
import { useRound } from '@/hooks/use-rounds';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { calculateCareerRating } from '@/lib/rating';
import { AnalysisSlideshow } from '@/components/analyze/analysis-slideshow';

export default function RoundReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { round, loading } = useRound(id);
  const {
    rounds, defenseDrillRating, cardioConditioningRating,
    comboOffenseRating, tempoEnduranceRating, recentSessionCount,
  } = useFighterRating();

  // Career AT this point in time: only rounds up to and including this one
  const afterCareer = useMemo(() => {
    if (!round || rounds.length === 0) return null;
    const roundTime = new Date(round.created_at).getTime();
    const roundsUpToThis = rounds.filter(
      (r) => new Date(r.created_at).getTime() <= roundTime,
    );
    return calculateCareerRating(
      roundsUpToThis, defenseDrillRating, cardioConditioningRating,
      comboOffenseRating, tempoEnduranceRating, recentSessionCount,
    );
  }, [round, rounds, defenseDrillRating, cardioConditioningRating, comboOffenseRating, tempoEnduranceRating, recentSessionCount]);

  // Career BEFORE this round: only rounds strictly before this one
  const beforeCareer = useMemo(() => {
    if (!round || rounds.length === 0) return null;
    const roundTime = new Date(round.created_at).getTime();
    const roundsBefore = rounds.filter(
      (r) => new Date(r.created_at).getTime() < roundTime,
    );
    return calculateCareerRating(
      roundsBefore, defenseDrillRating, cardioConditioningRating,
      comboOffenseRating, tempoEnduranceRating, recentSessionCount,
    );
  }, [round, rounds, defenseDrillRating, cardioConditioningRating, comboOffenseRating, tempoEnduranceRating, recentSessionCount]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!round) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Round not found</Text>
      </View>
    );
  }

  if (round.status === 'processing' || round.status === 'uploading') {
    return (
      <View style={styles.centered}>
        <View style={styles.processingRing}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
        <Text style={styles.processingText}>
          {round.status === 'uploading' ? 'Uploading video...' : 'AI is analyzing your round...'}
        </Text>
        <Text style={styles.processingSubtext}>This usually takes 30-60 seconds</Text>
      </View>
    );
  }

  if (round.status === 'failed') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Analysis Failed</Text>
        <Text style={styles.processingSubtext}>Please try uploading again</Text>
      </View>
    );
  }

  const analysis = round.analysis!;

  return (
    <AnalysisSlideshow
      analysis={analysis}
      rating={round.rating || 0}
      ratingBreakdown={round.rating_breakdown}
      roundType={round.type}
      durationSeconds={round.duration_seconds}
      onClose={() => router.back()}
      onTrain={() => {
        router.back();
        setTimeout(() => router.push('/(tabs)/train'), 100);
      }}
      afterCareer={afterCareer}
      beforeCareer={beforeCareer}
      roundDate={round.created_at}
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.xl,
  },
  processingRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,59,48,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  processingText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  processingSubtext: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.error,
  },
});

