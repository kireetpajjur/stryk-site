import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Line, Text as SvgText } from 'react-native-svg';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { Card } from '@/components/ui/card';
import { StatRow } from '@/components/ui/stat-row';
import { FatigueData } from '@/lib/types';

interface FatigueGraphProps {
  fatigueCurve: number[];
  fatigueDropPct: number;
}

export function FatigueGraph({ fatigueCurve, fatigueDropPct }: FatigueGraphProps) {
  const width = 300;
  const height = 120;
  const padding = { top: 10, right: 10, bottom: 25, left: 35 };
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  const maxPPM = Math.max(...fatigueCurve, 1);
  const minPPM = Math.min(...fatigueCurve, 0);

  const points = fatigueCurve
    .map((ppm, i) => {
      const x = padding.left + (i / Math.max(fatigueCurve.length - 1, 1)) * graphWidth;
      const y = padding.top + (1 - (ppm - minPPM) / Math.max(maxPPM - minPPM, 1)) * graphHeight;
      return `${x},${y}`;
    })
    .join(' ');

  const midpoint = Math.floor(fatigueCurve.length / 2);
  const firstHalfAvg = fatigueCurve.slice(0, midpoint).reduce((a, b) => a + b, 0) / midpoint || 0;
  const secondHalfAvg = fatigueCurve.slice(midpoint).reduce((a, b) => a + b, 0) / (fatigueCurve.length - midpoint) || 0;

  const dropColor = fatigueDropPct <= 15 ? Colors.success : fatigueDropPct <= 30 ? Colors.warning : Colors.error;

  return (
    <Card style={styles.container}>
      <Text style={styles.title}>Conditioning</Text>

      <View style={styles.graphContainer}>
        <Svg width={width} height={height}>
          {/* Y-axis labels */}
          <SvgText x={padding.left - 5} y={padding.top + 4} fontSize={10} fill={Colors.textMuted} textAnchor="end">
            {Math.round(maxPPM)}
          </SvgText>
          <SvgText x={padding.left - 5} y={height - padding.bottom + 4} fontSize={10} fill={Colors.textMuted} textAnchor="end">
            {Math.round(minPPM)}
          </SvgText>

          {/* Baseline */}
          <Line
            x1={padding.left} y1={height - padding.bottom}
            x2={width - padding.right} y2={height - padding.bottom}
            stroke={Colors.border} strokeWidth={1}
          />

          {/* Fatigue curve */}
          <Polyline
            points={points}
            fill="none"
            stroke={dropColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* X-axis labels */}
          {fatigueCurve.map((_, i) => (
            <SvgText
              key={i}
              x={padding.left + (i / Math.max(fatigueCurve.length - 1, 1)) * graphWidth}
              y={height - 5}
              fontSize={9}
              fill={Colors.textMuted}
              textAnchor="middle"
            >
              {(i + 1) * 15}s
            </SvgText>
          ))}
        </Svg>
      </View>

      <StatRow label="First Half PPM" value={firstHalfAvg.toFixed(1)} />
      <StatRow label="Second Half PPM" value={secondHalfAvg.toFixed(1)} />
      <StatRow label="Fatigue Drop" value={`${fatigueDropPct}%`} color={dropColor} />
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  graphContainer: {
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
});
