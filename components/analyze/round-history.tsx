import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Polyline, Circle, Line } from 'react-native-svg';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { Round, RoundType } from '@/lib/types';
import { getRatingTier } from '@/lib/rating';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { RoundReportCard } from './round-report-card';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 96;
const CHART_HEIGHT = 80;
const CHART_PADDING = 12;

type FilterType = 'all' | RoundType;

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'bag', label: 'Bag' },
  { key: 'sparring', label: 'Sparring' },
  { key: 'padwork', label: 'Pad Work' },
];

const TYPE_COLORS: Record<string, string> = {
  bag: Colors.accent,
  sparring: '#007AFF',
  padwork: Colors.gold,
};

interface RoundHistoryProps {
  rounds: Round[];
}

export function RoundHistory({ rounds }: RoundHistoryProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterType>('all');

  // Only completed video-upload rounds (not training sessions)
  const completedRounds = useMemo(
    () => rounds.filter(r => r.status === 'completed' && !r.training_session_id && r.rating !== null),
    [rounds],
  );

  const filteredRounds = useMemo(
    () => filter === 'all' ? completedRounds : completedRounds.filter(r => r.type === filter),
    [completedRounds, filter],
  );

  // Ratings for mini chart (chronological order)
  const chartRatings = useMemo(
    () => [...filteredRounds].reverse().map(r => r.rating!),
    [filteredRounds],
  );

  if (completedRounds.length === 0) return null;

  return (
    <View style={styles.container}>
      {/* Section header */}
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>ROUND HISTORY</Text>
        {chartRatings.length >= 2 && (
          <TouchableOpacity
            style={styles.trendsLink}
            onPress={() => router.push('/analyze/trends')}
            activeOpacity={0.7}
          >
            <Text style={styles.trendsLinkText}>View All Trends</Text>
            <IconSymbol name="chevron.right" size={10} color={Colors.accent} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter pills */}
      <View style={styles.filterRow}>
        {FILTERS.map(f => {
          const isActive = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterPill, isActive && styles.filterPillActive]}
              onPress={() => setFilter(f.key)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Mini trend chart */}
      {chartRatings.length >= 2 && (
        <TouchableOpacity
          style={styles.chartCard}
          onPress={() => router.push('/analyze/trends')}
          activeOpacity={0.7}
        >
          <MiniTrendChart ratings={chartRatings} />
        </TouchableOpacity>
      )}

      {/* Round list */}
      {filteredRounds.length > 0 ? (
        <View style={styles.roundList}>
          {filteredRounds.slice(0, 10).map(round => (
            <RoundReportCard
              key={round.id}
              round={round}
              onPress={() => router.push(`/analyze/${round.id}`)}
            />
          ))}
          {filteredRounds.length > 10 && (
            <Text style={styles.moreText}>
              +{filteredRounds.length - 10} more rounds
            </Text>
          )}
        </View>
      ) : (
        <View style={styles.emptyFilter}>
          <Text style={styles.emptyFilterText}>
            No {filter} rounds yet
          </Text>
        </View>
      )}
    </View>
  );
}

function MiniTrendChart({ ratings }: { ratings: number[] }) {
  const width = CHART_WIDTH;
  const height = CHART_HEIGHT;
  const p = CHART_PADDING;

  const maxR = Math.max(...ratings, 100);
  const minR = Math.min(...ratings, 0);
  const range = maxR - minR || 1;

  const toX = (i: number) => p + (i / Math.max(ratings.length - 1, 1)) * (width - p * 2);
  const toY = (v: number) => p + (1 - (v - minR) / range) * (height - p * 2);

  const points = ratings.map((r, i) => `${toX(i)},${toY(r)}`).join(' ');
  const last = ratings.length - 1;
  const lastTier = getRatingTier(ratings[last]);

  // Trend
  const trend = ratings.length >= 2 ? ratings[last] - ratings[last - 1] : 0;

  return (
    <View style={styles.miniChartContainer}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {[0.25, 0.5, 0.75].map(pct => (
          <Line
            key={pct}
            x1={p}
            y1={p + pct * (height - p * 2)}
            x2={width - p}
            y2={p + pct * (height - p * 2)}
            stroke="rgba(255,255,255,0.04)"
            strokeWidth={1}
          />
        ))}
        {/* Glow */}
        <Polyline
          points={points}
          fill="none"
          stroke={lastTier.color}
          strokeWidth={5}
          strokeOpacity={0.12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Line */}
        <Polyline
          points={points}
          fill="none"
          stroke={lastTier.color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Last dot */}
        <Circle cx={toX(last)} cy={toY(ratings[last])} r={4} fill={lastTier.color} fillOpacity={0.25} />
        <Circle cx={toX(last)} cy={toY(ratings[last])} r={2.5} fill={lastTier.color} />
      </Svg>
      <View style={styles.miniChartMeta}>
        <Text style={[styles.miniChartLatest, { color: lastTier.color }]}>{ratings[last]}</Text>
        {trend !== 0 && (
          <Text style={[styles.miniChartTrend, { color: trend > 0 ? Colors.success : Colors.error }]}>
            {trend > 0 ? '+' : ''}{trend}
          </Text>
        )}
        <Text style={styles.miniChartCount}>{ratings.length} rounds</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  trendsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trendsLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accent,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Glass.bg,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  filterPillActive: {
    backgroundColor: Colors.accent + '18',
    borderColor: Colors.accent + '30',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  filterPillTextActive: {
    color: Colors.accent,
  },
  chartCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 12,
    marginBottom: Spacing.md,
  },
  miniChartContainer: {
    alignItems: 'center',
  },
  miniChartMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  miniChartLatest: {
    fontSize: 16,
    fontWeight: '900',
  },
  miniChartTrend: {
    fontSize: 12,
    fontWeight: '700',
  },
  miniChartCount: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  roundList: {
    gap: 0,
  },
  moreText: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  emptyFilter: {
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 24,
    alignItems: 'center',
  },
  emptyFilterText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
});
