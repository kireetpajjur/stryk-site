import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { NutritionTargets } from '@/lib/nutrition';

interface DailySummaryProps {
  consumed: NutritionTargets;
  targets: NutritionTargets;
}

function MacroBar({ label, consumed, target, color }: {
  label: string;
  consumed: number;
  target: number;
  color: string;
}) {
  const pct = target > 0 ? Math.min((consumed / target) * 100, 100) : 0;

  return (
    <View style={styles.macroRow}>
      <View style={styles.macroHeader}>
        <View style={styles.macroLabelRow}>
          <View style={[styles.macroDot, { backgroundColor: color }]} />
          <Text style={styles.macroLabel}>{label}</Text>
        </View>
        <Text style={styles.macroValues}>
          <Text style={{ color: Colors.text, fontWeight: '700' }}>{Math.round(consumed)}</Text>
          <Text style={{ color: Colors.textMuted }}> / {Math.round(target)}g</Text>
        </Text>
      </View>
      <View style={styles.macroTrack}>
        <View style={[styles.macroFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export function DailySummary({ consumed, targets }: DailySummaryProps) {
  const calPct = targets.calories > 0
    ? Math.min(consumed.calories / targets.calories, 1)
    : 0;

  const ringSize = 140;
  const strokeWidth = 8;
  const center = ringSize / 2;
  const radius = (ringSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - calPct);

  return (
    <View style={styles.container}>
      {/* Calorie ring */}
      <View style={styles.ringSection}>
        <View style={{ width: ringSize, height: ringSize, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={ringSize} height={ringSize} style={StyleSheet.absoluteFill}>
            <Circle
              cx={center} cy={center} r={radius}
              stroke="rgba(255,255,255,0.05)"
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={center} cy={center} r={radius}
              stroke="#FF9500"
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform={`rotate(-90 ${center} ${center})`}
            />
          </Svg>
          <View style={styles.ringCenter}>
            <Text style={styles.calValue}>{consumed.calories}</Text>
            <Text style={styles.calLabel}>/ {targets.calories} cal</Text>
          </View>
        </View>
      </View>

      {/* Macro bars */}
      <View style={styles.macros}>
        <MacroBar label="Protein" consumed={consumed.protein_g} target={targets.protein_g} color="#FF3B30" />
        <MacroBar label="Carbs" consumed={consumed.carbs_g} target={targets.carbs_g} color="#007AFF" />
        <MacroBar label="Fat" consumed={consumed.fat_g} target={targets.fat_g} color="#FFD700" />
      </View>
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
    gap: Spacing.md,
  },
  ringSection: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  ringCenter: {
    alignItems: 'center',
  },
  calValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FF9500',
  },
  calLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  macros: {
    gap: Spacing.sm,
  },
  macroRow: {
    gap: 6,
  },
  macroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  macroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  macroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  macroLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  macroValues: {
    fontSize: 13,
  },
  macroTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  macroFill: {
    height: '100%',
    borderRadius: 3,
  },
});
