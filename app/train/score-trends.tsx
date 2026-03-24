import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, BorderRadius } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MetricTrendChart } from '@/components/analyze/metric-trend-chart';
import { useTrainingScoreTrends, ScoreTrendPoint } from '@/hooks/use-training-score-trends';
import { TrainingMode } from '@/lib/types';

type FilterMode = 'all' | TrainingMode;

const FILTER_OPTIONS: { key: FilterMode; label: string; color: string }[] = [
  { key: 'all', label: 'All', color: Colors.text },
  { key: 'combo', label: 'Combo', color: Colors.accent },
  { key: 'tempo', label: 'Tempo', color: Colors.gold },
  { key: 'defense', label: 'Defense', color: '#007AFF' },
  { key: 'sparring', label: 'Sparring', color: '#AF52DE' },
  { key: 'cardio', label: 'Cardio', color: '#34C759' },
];

function computeStats(data: ScoreTrendPoint[]) {
  if (data.length === 0) return { count: 0, average: 0, best: 0, trend: 'neutral' as const };

  const scores = data.map(d => d.score);
  const average = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const best = Math.max(...scores);

  // Trend: compare last 3 average vs first 3 average
  let trend: 'up' | 'down' | 'neutral' = 'neutral';
  if (data.length >= 4) {
    const first3 = scores.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
    const last3 = scores.slice(-3).reduce((a, b) => a + b, 0) / 3;
    if (last3 > first3 + 2) trend = 'up';
    else if (last3 < first3 - 2) trend = 'down';
  }

  return { count: data.length, average, best, trend };
}

export default function ScoreTrendsScreen() {
  const router = useRouter();
  const trends = useTrainingScoreTrends();
  const [filter, setFilter] = useState<FilterMode>('all');

  const filteredData = useMemo(() => {
    return trends[filter] || [];
  }, [trends, filter]);

  const stats = useMemo(() => computeStats(filteredData), [filteredData]);

  const chartData = useMemo(() => {
    return filteredData.map(d => ({
      value: d.score,
      date: d.date,
    }));
  }, [filteredData]);

  const activeFilter = FILTER_OPTIONS.find(f => f.key === filter) || FILTER_OPTIONS[0];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <IconSymbol name="chevron.left" size={20} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Score Trends</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Filter pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTER_OPTIONS.map(opt => {
            const isActive = filter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.filterPill,
                  isActive && { backgroundColor: opt.color + '20', borderColor: opt.color + '40' },
                ]}
                activeOpacity={0.7}
                onPress={() => setFilter(opt.key)}
              >
                <Text style={[
                  styles.filterPillText,
                  isActive && { color: opt.color },
                ]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Chart */}
        <View style={styles.chartCard}>
          {trends.loading ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Loading scores...</Text>
            </View>
          ) : filteredData.length === 0 ? (
            <View style={styles.emptyState}>
              <IconSymbol name="chart.line.uptrend.xyaxis" size={32} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No scores yet</Text>
              <Text style={styles.emptyText}>
                Complete {filter === 'all' ? '' : `${activeFilter.label} `}training sessions to see your score trends here.
              </Text>
            </View>
          ) : (
            <MetricTrendChart
              data={chartData}
              label="Training Score"
              unit=""
              color={activeFilter.color}
              height={220}
            />
          )}
        </View>

        {/* Stats row */}
        {stats.count > 0 && (
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.count}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.average}</Text>
              <Text style={styles.statLabel}>Average</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: Colors.gold }]}>{stats.best}</Text>
              <Text style={styles.statLabel}>Best</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <IconSymbol
                name={stats.trend === 'up' ? 'arrow.up.right' : stats.trend === 'down' ? 'arrow.down.right' : 'arrow.right'}
                size={18}
                color={stats.trend === 'up' ? Colors.success : stats.trend === 'down' ? Colors.accent : Colors.textMuted}
              />
              <Text style={styles.statLabel}>Trend</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Glass.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  filterRow: {
    gap: 8,
    paddingBottom: Spacing.md,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Glass.border,
    backgroundColor: Glass.bg,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chartCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    marginBottom: Spacing.md,
    minHeight: 240,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  statDivider: {
    width: 1,
    backgroundColor: Glass.border,
  },
});
