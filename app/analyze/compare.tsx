import { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, GroupColors } from '@/constants/theme';
import { useRound } from '@/hooks/use-rounds';
import { getRatingTier, normalizeBreakdown } from '@/lib/rating';
import { ComparisonBar } from '@/components/analyze/comparison-bar';
import { IconSymbol } from '@/components/ui/icon-symbol';

export default function CompareScreen() {
  const { roundA, roundB } = useLocalSearchParams<{ roundA: string; roundB: string }>();
  const router = useRouter();
  const { round: a, loading: loadingA } = useRound(roundA);
  const { round: b, loading: loadingB } = useRound(roundB);

  if (loadingA || loadingB) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!a || !b || !a.analysis || !b.analysis) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Could not load rounds for comparison</Text>
      </View>
    );
  }

  const tierA = getRatingTier(a.rating || 0);
  const tierB = getRatingTier(b.rating || 0);
  const ratingDelta = (b.rating || 0) - (a.rating || 0);

  const dateA = new Date(a.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
  const dateB = new Date(b.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });

  const bdA = normalizeBreakdown(a.rating_breakdown as any);
  const bdB = normalizeBreakdown(b.rating_breakdown as any);

  const groupSections = bdA && bdB ? [
    {
      key: 'offense', label: 'OFFENSE', color: GroupColors.offense,
      groupA: bdA.groups.offense, groupB: bdB.groups.offense,
      subs: [
        { label: 'Shot Selection', a: bdA.detail.accuracy, b: bdB.detail.accuracy },
        { label: 'Combo Quality', a: bdA.detail.comboDepth, b: bdB.detail.comboDepth },
      ],
    },
    {
      key: 'defense', label: 'DEFENSE', color: GroupColors.defense,
      groupA: bdA.groups.defense, groupB: bdB.groups.defense,
      subs: [
        { label: 'Defensive Awareness', a: bdA.detail.headMovement, b: bdB.detail.headMovement },
        { label: 'Footwork & Positioning', a: bdA.detail.footwork, b: bdB.detail.footwork },
      ],
    },
    {
      key: 'conditioning', label: 'CONDITIONING', color: GroupColors.conditioning,
      groupA: bdA.groups.conditioning, groupB: bdB.groups.conditioning,
      subs: [
        { label: 'Sustained Intensity', a: bdA.detail.endurance, b: bdB.detail.endurance },
        { label: 'Activity Level', a: bdA.detail.workRate, b: bdB.detail.workRate },
      ],
    },
  ] : [];

  const rawStats = [
    { label: 'Punches / Min', valueA: a.analysis.punches_per_minute, valueB: b.analysis.punches_per_minute, max: Math.max(a.analysis.punches_per_minute, b.analysis.punches_per_minute) * 1.2 },
    { label: 'Punch Count', valueA: a.analysis.punch_count, valueB: b.analysis.punch_count, max: Math.max(a.analysis.punch_count, b.analysis.punch_count) * 1.2 },
    { label: 'Combos', valueA: a.analysis.combo_count, valueB: b.analysis.combo_count, max: Math.max(a.analysis.combo_count, b.analysis.combo_count) * 1.2 },
    { label: 'Fatigue Drop', valueA: a.analysis.fatigue_drop_pct, valueB: b.analysis.fatigue_drop_pct, max: 100, unit: '%', invertBetter: true },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Compare Rounds</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Round headers */}
        <View style={styles.roundHeaders}>
          <View style={styles.roundLabel}>
            <View style={[styles.roundDot, { backgroundColor: Colors.accent }]} />
            <Text style={styles.roundLabelText}>Round A</Text>
            <View style={[styles.typeBadge, { borderColor: tierA.color + '25' }]}>
              <Text style={styles.typeText}>{a.type.toUpperCase()}</Text>
            </View>
            <Text style={styles.dateText}>{dateA}</Text>
          </View>
          <View style={styles.roundLabel}>
            <View style={[styles.roundDot, { backgroundColor: '#007AFF' }]} />
            <Text style={styles.roundLabelText}>Round B</Text>
            <View style={[styles.typeBadge, { borderColor: tierB.color + '25' }]}>
              <Text style={styles.typeText}>{b.type.toUpperCase()}</Text>
            </View>
            <Text style={styles.dateText}>{dateB}</Text>
          </View>
        </View>

        {/* Rating comparison hero */}
        <View style={styles.ratingCard}>
          <View style={styles.ratingCompare}>
            <View style={styles.ratingCol}>
              <Text style={[styles.ratingValue, { color: tierA.color }]}>{a.rating}</Text>
              <Text style={[styles.tierLabel, { color: tierA.color }]}>{tierA.label}</Text>
            </View>
            <View style={styles.ratingDeltaBox}>
              {ratingDelta !== 0 && (
                <View style={[styles.deltaBadge, {
                  backgroundColor: ratingDelta > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
                }]}>
                  <Text style={[styles.deltaText, {
                    color: ratingDelta > 0 ? Colors.success : Colors.error,
                  }]}>
                    {ratingDelta > 0 ? '+' : ''}{ratingDelta}
                  </Text>
                </View>
              )}
              <IconSymbol name="arrow.right" size={14} color={Colors.textMuted} />
            </View>
            <View style={styles.ratingCol}>
              <Text style={[styles.ratingValue, { color: tierB.color }]}>{b.rating}</Text>
              <Text style={[styles.tierLabel, { color: tierB.color }]}>{tierB.label}</Text>
            </View>
          </View>
        </View>

        {/* Skills Comparison by Group */}
        {groupSections.length > 0 && (
          <View style={styles.metricsCard}>
            <Text style={styles.sectionTitle}>SKILLS COMPARISON</Text>
            {groupSections.map((g) => (
              <View key={g.key}>
                <View style={styles.groupHeader}>
                  <View style={[styles.groupDot, { backgroundColor: g.color }]} />
                  <Text style={[styles.groupLabel, { color: g.color }]}>{g.label}</Text>
                </View>
                <ComparisonBar
                  label={g.label[0] + g.label.slice(1).toLowerCase()}
                  valueA={g.groupA}
                  valueB={g.groupB}
                  maxValue={99}
                />
                {g.subs.map((sub) => (
                  <View key={sub.label} style={styles.subMetricWrap}>
                    <ComparisonBar label={sub.label} valueA={sub.a} valueB={sub.b} maxValue={99} />
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* Raw Stats */}
        <View style={styles.metricsCard}>
          <Text style={styles.sectionTitle}>RAW STATS</Text>
          {rawStats.map(m => (
            <ComparisonBar
              key={m.label}
              label={m.label}
              valueA={Math.round(m.valueA)}
              valueB={Math.round(m.valueB)}
              maxValue={Math.round(m.max)}
              unit={m.unit}
              invertBetter={m.invertBetter}
            />
          ))}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  errorText: {
    fontSize: 16,
    color: Colors.textMuted,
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
  roundHeaders: {
    flexDirection: 'row',
    gap: 12,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  roundLabel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  roundDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  roundLabelText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  typeBadge: {
    backgroundColor: Glass.bgLight,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  typeText: {
    fontSize: 8,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  dateText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  ratingCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 24,
    marginBottom: Spacing.md,
  },
  ratingCompare: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingCol: {
    alignItems: 'center',
    gap: 4,
  },
  ratingValue: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -2,
  },
  tierLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  ratingDeltaBox: {
    alignItems: 'center',
    gap: 6,
  },
  deltaBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
  },
  deltaText: {
    fontSize: 16,
    fontWeight: '800',
  },
  metricsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 20,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 16,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    marginBottom: 4,
  },
  groupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  groupLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  subMetricWrap: {
    paddingLeft: 12,
  },
});
