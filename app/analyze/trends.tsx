import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { useRounds } from '@/hooks/use-rounds';
import { useMetricTrends, METRIC_CONFIGS, MetricKey } from '@/hooks/use-metric-trends';
import { MetricTrendChart } from '@/components/analyze/metric-trend-chart';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { RoundType } from '@/lib/types';

type TypeFilter = 'all' | RoundType;

const TYPE_FILTERS: { key: TypeFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'bag', label: 'Bag' },
  { key: 'sparring', label: 'Sparring' },
  { key: 'padwork', label: 'Pad Work' },
];

export default function TrendsScreen() {
  const router = useRouter();
  const { rounds } = useRounds();
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('rating');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const { data, stats, config } = useMetricTrends(rounds, selectedMetric, typeFilter);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trends</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Metric selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.metricRow}
        >
          {METRIC_CONFIGS.map(m => {
            const isActive = selectedMetric === m.key;
            return (
              <TouchableOpacity
                key={m.key}
                style={[styles.metricPill, isActive && { backgroundColor: m.color + '18', borderColor: m.color + '30' }]}
                onPress={() => setSelectedMetric(m.key)}
                activeOpacity={0.7}
              >
                <View style={[styles.metricDot, { backgroundColor: isActive ? m.color : Colors.textMuted }]} />
                <Text style={[styles.metricPillText, isActive && { color: m.color }]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Type filter */}
        <View style={styles.typeRow}>
          {TYPE_FILTERS.map(f => {
            const isActive = typeFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.typePill, isActive && styles.typePillActive]}
                onPress={() => setTypeFilter(f.key)}
                activeOpacity={0.7}
              >
                <Text style={[styles.typePillText, isActive && styles.typePillTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartLabel}>{config.label}</Text>
          <MetricTrendChart
            data={data}
            label={config.label}
            unit={config.unit}
            color={config.color}
            height={220}
          />
        </View>

        {/* Stats summary */}
        {stats && (
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.min}{config.unit}</Text>
              <Text style={styles.statLabel}>{config.invertBetter ? 'Best' : 'Min'}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.max}{config.unit}</Text>
              <Text style={styles.statLabel}>{config.invertBetter ? 'Worst' : 'Max'}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.avg}{config.unit}</Text>
              <Text style={styles.statLabel}>Average</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[
                styles.statValue,
                stats.trend !== 0 && {
                  color: (config.invertBetter ? stats.trend < 0 : stats.trend > 0)
                    ? Colors.success
                    : Colors.error,
                },
              ]}>
                {stats.trend > 0 ? '+' : ''}{stats.trend}{config.unit}
              </Text>
              <Text style={styles.statLabel}>Last Change</Text>
            </View>
          </View>
        )}

        {/* Data count */}
        <Text style={styles.dataCount}>{data.length} data points</Text>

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
  metricRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: Spacing.md,
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Glass.bg,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  metricDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metricPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  typePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Glass.bg,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  typePillActive: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.15)',
  },
  typePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  typePillTextActive: {
    color: Colors.text,
  },
  chartCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    marginBottom: Spacing.md,
  },
  chartLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  dataCount: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
