import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Circle, Line, Text as SvgText } from 'react-native-svg';
import { Colors, Glass } from '@/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface DataPoint {
  value: number;
  date: string;
}

interface MetricTrendChartProps {
  data: DataPoint[];
  label: string;
  unit: string;
  color: string;
  height?: number;
}

export function MetricTrendChart({ data, label, unit, color, height = 200 }: MetricTrendChartProps) {
  const width = SCREEN_WIDTH - 64;
  const padding = { top: 20, right: 16, bottom: 28, left: 42 };

  if (data.length < 2) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.emptyText}>Need at least 2 rounds to show trends</Text>
      </View>
    );
  }

  const values = data.map(d => d.value);
  const maxV = Math.max(...values);
  const minV = Math.min(...values);
  const range = maxV - minV || 1;
  // Add 10% padding to y-axis
  const yMin = Math.max(0, minV - range * 0.1);
  const yMax = maxV + range * 0.1;
  const yRange = yMax - yMin || 1;

  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const toX = (i: number) => padding.left + (i / Math.max(data.length - 1, 1)) * plotW;
  const toY = (v: number) => padding.top + (1 - (v - yMin) / yRange) * plotH;

  const points = data.map((d, i) => `${toX(i)},${toY(d.value)}`).join(' ');
  const last = data.length - 1;

  // Y-axis labels
  const ySteps = 4;
  const yLabels = Array.from({ length: ySteps + 1 }, (_, i) => {
    const v = yMin + (i / ySteps) * yRange;
    return Math.round(v);
  });

  return (
    <View style={styles.container}>
      <Svg width={width} height={height}>
        {/* Horizontal grid lines */}
        {yLabels.map((v, i) => {
          const y = toY(v);
          return (
            <Line
              key={i}
              x1={padding.left}
              y1={y}
              x2={padding.left + plotW}
              y2={y}
              stroke="rgba(255,255,255,0.05)"
              strokeWidth={1}
            />
          );
        })}

        {/* Y-axis labels */}
        {yLabels.map((v, i) => (
          <SvgText
            key={`label-${i}`}
            x={padding.left - 6}
            y={toY(v) + 4}
            fontSize={9}
            fontWeight="600"
            fill={Colors.textMuted}
            textAnchor="end"
          >
            {v}{unit}
          </SvgText>
        ))}

        {/* Glow line */}
        <Polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth={6}
          strokeOpacity={0.12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Main line */}
        <Polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data dots */}
        {data.map((d, i) => (
          <Circle
            key={i}
            cx={toX(i)}
            cy={toY(d.value)}
            r={i === last ? 4 : 2.5}
            fill={color}
            fillOpacity={i === last ? 1 : 0.6}
          />
        ))}

        {/* Last point glow */}
        <Circle
          cx={toX(last)}
          cy={toY(data[last].value)}
          r={7}
          fill={color}
          fillOpacity={0.15}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 40,
  },
});
