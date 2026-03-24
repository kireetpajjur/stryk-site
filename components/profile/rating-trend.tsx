import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Circle, Line } from 'react-native-svg';
import { Colors, Spacing, Glass } from '@/constants/theme';

interface RatingTrendProps {
  ratings: number[];
}

const CHART_WIDTH = Dimensions.get('window').width - 80;

export function RatingTrend({ ratings }: RatingTrendProps) {
  const width = CHART_WIDTH;
  const height = 90;
  const padding = 16;

  const maxRating = Math.max(...ratings, 100);
  const minRating = Math.min(...ratings, 0);
  const range = maxRating - minRating || 1;

  const points = ratings
    .map((r, i) => {
      const x = padding + (i / Math.max(ratings.length - 1, 1)) * (width - padding * 2);
      const y = padding + (1 - (r - minRating) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const lastPoint = ratings.length > 0 ? {
    x: padding + ((ratings.length - 1) / Math.max(ratings.length - 1, 1)) * (width - padding * 2),
    y: padding + (1 - (ratings[ratings.length - 1] - minRating) / range) * (height - padding * 2),
  } : null;

  const trend = ratings.length >= 2
    ? ratings[ratings.length - 1] - ratings[ratings.length - 2]
    : 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.sectionLabel}>ROUND HISTORY</Text>
        {trend !== 0 && (
          <View style={[styles.trendBadge, {
            backgroundColor: trend > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
          }]}>
            <Text style={[styles.trend, { color: trend > 0 ? Colors.success : Colors.error }]}>
              {trend > 0 ? '+' : ''}{trend}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.graphContainer}>
        <Svg width={width} height={height}>
          {/* Subtle grid lines */}
          {[0.25, 0.5, 0.75].map((pct) => (
            <Line
              key={pct}
              x1={padding}
              y1={padding + pct * (height - padding * 2)}
              x2={width - padding}
              y2={padding + pct * (height - padding * 2)}
              stroke="rgba(255,255,255,0.04)"
              strokeWidth={1}
            />
          ))}
          <Polyline
            points={points}
            fill="none"
            stroke={Colors.gold}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {lastPoint && (
            <>
              <Circle cx={lastPoint.x} cy={lastPoint.y} r={5} fill={Colors.gold} fillOpacity={0.2} />
              <Circle cx={lastPoint.x} cy={lastPoint.y} r={3} fill={Colors.gold} />
            </>
          )}
        </Svg>
      </View>
      <Text style={styles.label}>Last {ratings.length} rounds</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  trendBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  trend: {
    fontSize: 13,
    fontWeight: '800',
  },
  graphContainer: {
    alignItems: 'center',
  },
  label: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
});
