import { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polyline, Line, Circle } from 'react-native-svg';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { useTrainingHistory } from '@/hooks/use-training-history';
import { useTrainingScores } from '@/hooks/use-training-scores';
import { IconSymbol } from '@/components/ui/icon-symbol';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 48;
const CHART_HEIGHT = 200;
const CHART_PADDING = { top: 20, right: 16, bottom: 28, left: 36 };

const CATEGORIES = [
  { key: 'combo', label: 'Combos', color: Colors.accent },
  { key: 'tempo', label: 'Tempo', color: Colors.gold },
  { key: 'defense', label: 'Defense', color: '#007AFF' },
  { key: 'cardio', label: 'Cardio', color: Colors.success },
] as const;

export default function TrainingRatingsScreen() {
  const router = useRouter();

  const { history } = useTrainingHistory();
  const trainingScores = useTrainingScores();

  const currentRatings = useMemo(() => ({
    combo: trainingScores.combo.average ?? 0,
    tempo: trainingScores.tempo.average ?? 0,
    defense: trainingScores.defense.average ?? 0,
    cardio: trainingScores.cardio.average ?? 0,
  }), [trainingScores]);

  const scored = [currentRatings.combo, currentRatings.tempo, currentRatings.defense, currentRatings.cardio].filter(v => v > 0);
  const averageRating = scored.length > 0
    ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length)
    : 0;

  // Chart dimensions
  const plotWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;

  // Y-axis: 0-100
  const toX = (i: number, total: number) => CHART_PADDING.left + (i / Math.max(total - 1, 1)) * plotWidth;
  const toY = (v: number) => CHART_PADDING.top + (1 - v / 100) * plotHeight;

  // Y-axis labels
  const yLabels = [0, 25, 50, 75, 100];

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity style={s.backButton} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Training Ratings</Text>
        <View style={s.backButton} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Current ratings */}
        <View style={s.heroRow}>
          <View>
            <Text style={s.heroValue}>{averageRating > 0 ? averageRating : '–'}</Text>
            <Text style={s.heroLabel}>AVG TRAINING</Text>
          </View>
        </View>

        {/* Individual rating bars */}
        <View style={s.ratingsCard}>
          {CATEGORIES.map((cat) => {
            const value = currentRatings[cat.key];
            return (
              <View key={cat.key} style={s.ratingRow}>
                <View style={s.ratingLeft}>
                  <View style={[s.ratingDot, { backgroundColor: cat.color }]} />
                  <Text style={s.ratingLabel}>{cat.label}</Text>
                </View>
                <View style={s.ratingBarTrack}>
                  <View style={[s.ratingBarFill, { width: `${value}%`, backgroundColor: cat.color }]} />
                </View>
                <Text style={[s.ratingValue, { color: value > 0 ? cat.color : Colors.textMuted }]}>{value > 0 ? value : '–'}</Text>
              </View>
            );
          })}
        </View>

        {/* Chart */}
        {history.length > 1 && (
          <View style={s.chartCard}>
            <Text style={s.chartTitle}>PROGRESS OVER TIME</Text>
            <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
              {/* Grid lines */}
              {yLabels.map((v) => (
                <Line
                  key={`grid-${v}`}
                  x1={CHART_PADDING.left}
                  y1={toY(v)}
                  x2={CHART_PADDING.left + plotWidth}
                  y2={toY(v)}
                  stroke="rgba(255,255,255,0.04)"
                  strokeWidth={1}
                />
              ))}

              {/* Y-axis labels */}
              {yLabels.map((v) => (
                <Svg key={`label-${v}`}>
                  {/* Using circle as placeholder for text positioning */}
                </Svg>
              ))}

              {/* Lines for each category */}
              {CATEGORIES.map((cat) => {
                const data = history.map((h) => h[cat.key as keyof typeof h] as number);
                if (data.length < 2) return null;
                const points = data.map((v, i) => `${toX(i, data.length)},${toY(v)}`).join(' ');
                return (
                  <Polyline
                    key={cat.key}
                    points={points}
                    fill="none"
                    stroke={cat.color}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity={0.85}
                  />
                );
              })}

              {/* Latest points */}
              {CATEGORIES.map((cat) => {
                const data = history.map((h) => h[cat.key as keyof typeof h] as number);
                if (data.length === 0) return null;
                const lastIdx = data.length - 1;
                return (
                  <Circle
                    key={`dot-${cat.key}`}
                    cx={toX(lastIdx, data.length)}
                    cy={toY(data[lastIdx])}
                    r={3.5}
                    fill={cat.color}
                  />
                );
              })}
            </Svg>

            {/* Y-axis labels overlay */}
            <View style={s.yAxisOverlay}>
              {yLabels.map((v) => (
                <Text
                  key={v}
                  style={[s.yAxisLabel, { top: toY(v) - 6 }]}
                >
                  {v}
                </Text>
              ))}
            </View>

            {/* Legend */}
            <View style={s.legend}>
              {CATEGORIES.map((cat) => (
                <View key={cat.key} style={s.legendItem}>
                  <View style={[s.legendDot, { backgroundColor: cat.color }]} />
                  <Text style={[s.legendLabel, { color: cat.color }]}>{cat.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Category details */}
        <View style={s.detailsCard}>
          <Text style={s.detailsTitle}>CATEGORY DETAILS</Text>
          {CATEGORIES.map((cat) => {
            const value = currentRatings[cat.key];
            const grade = value >= 80 ? 'A' : value >= 65 ? 'B' : value >= 45 ? 'C' : value >= 25 ? 'D' : 'F';
            const modeScores = trainingScores[cat.key];
            const descriptions: Record<string, string> = {
              combo: 'How well you execute called combinations — punch accuracy, sequence completion, and variety. Averaged across all your Guided Combo sessions.',
              tempo: 'Your ability to maintain pace under pressure — output consistency, rhythm, and endurance across tempo rounds. Averaged across all your Tempo sessions.',
              defense: 'Slip reactions, guard discipline, and counter-punch timing. Averaged across all your Defense Drill sessions.',
              cardio: 'Overall cardiovascular fitness from logged cardio activities like running, jump rope, and cycling. Averaged across all your Cardio sessions.',
            };
            return (
              <View key={cat.key} style={s.detailRow}>
                <View style={s.detailHeader}>
                  <View style={s.detailLeft}>
                    <View style={[s.detailDot, { backgroundColor: cat.color }]} />
                    <Text style={s.detailLabel}>{cat.label}</Text>
                  </View>
                  <View style={s.detailRight}>
                    <Text style={[s.detailValue, { color: value > 0 ? cat.color : Colors.textMuted }]}>{value > 0 ? value : '–'}</Text>
                    {value > 0 && <Text style={s.detailGrade}>{grade}</Text>}
                  </View>
                </View>
                <View style={s.detailBarTrack}>
                  <View style={[s.detailBarFill, { width: `${value}%`, backgroundColor: cat.color + 'CC' }]} />
                </View>
                {modeScores.count > 0 && (
                  <Text style={s.avgScoreCount}>{modeScores.count} session{modeScores.count !== 1 ? 's' : ''}</Text>
                )}
                <Text style={s.detailDesc}>{descriptions[cat.key]}</Text>
              </View>
            );
          })}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  heroRow: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  heroValue: {
    fontSize: 48,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -2,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginTop: 2,
  },
  ratingsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    marginBottom: Spacing.md,
    gap: 12,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ratingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: 80,
  },
  ratingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  ratingLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  ratingBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  ratingBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  ratingValue: {
    width: 28,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'right',
  },
  chartCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    marginBottom: Spacing.md,
  },
  chartTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 12,
  },
  yAxisOverlay: {
    position: 'absolute',
    left: 8,
    top: 16 + 12, // padding + title
  },
  yAxisLabel: {
    position: 'absolute',
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 12,
    paddingLeft: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
  },
  detailsTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 14,
  },
  detailRow: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    marginBottom: 8,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  detailLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  detailRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailValue: {
    fontSize: 20,
    fontWeight: '900',
  },
  detailGrade: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  detailBarTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  detailBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  avgScoreCount: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    marginBottom: 4,
  },
  detailDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
  },
});
